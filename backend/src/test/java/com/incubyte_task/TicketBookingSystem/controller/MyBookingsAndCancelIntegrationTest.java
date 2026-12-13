package com.incubyte_task.TicketBookingSystem.controller;

import com.incubyte_task.TicketBookingSystem.entity.Booking;
import com.incubyte_task.TicketBookingSystem.entity.BookingStatus;
import com.incubyte_task.TicketBookingSystem.entity.Category;
import com.incubyte_task.TicketBookingSystem.entity.Event;
import com.incubyte_task.TicketBookingSystem.entity.Role;
import com.incubyte_task.TicketBookingSystem.entity.User;
import com.incubyte_task.TicketBookingSystem.repository.BookingRepository;
import com.incubyte_task.TicketBookingSystem.repository.EventRepository;
import com.incubyte_task.TicketBookingSystem.repository.UserRepository;
import com.incubyte_task.TicketBookingSystem.security.JwtService;
import jakarta.persistence.EntityManagerFactory;
import org.hibernate.SessionFactory;
import org.hibernate.stat.Statistics;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDateTime;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.notNullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = "spring.jpa.properties.hibernate.generate_statistics=true")
@AutoConfigureMockMvc
@ActiveProfiles("test")
class MyBookingsAndCancelIntegrationTest {

	@Autowired
	private MockMvc mockMvc;

	@Autowired
	private BookingRepository bookingRepository;

	@Autowired
	private EventRepository eventRepository;

	@Autowired
	private com.incubyte_task.TicketBookingSystem.repository.PaymentRepository paymentRepository;

	@Autowired
	private UserRepository userRepository;

	@Autowired
	private PasswordEncoder passwordEncoder;

	@Autowired
	private JwtService jwtService;

	@Autowired
	private Clock clock;

	@Autowired
	private EntityManagerFactory entityManagerFactory;

	private User alice;
	private User bob;
	private String aliceToken;
	private String bobToken;

	@BeforeEach
	void setUp() {
		paymentRepository.deleteAll();
		bookingRepository.deleteAll();
		eventRepository.deleteAll();
		userRepository.deleteAll();

		alice = userRepository.save(User.builder()
				.name("Alice").email("alice@example.com")
				.passwordHash(passwordEncoder.encode("Password123")).role(Role.USER).build());
		bob = userRepository.save(User.builder()
				.name("Bob").email("bob@example.com")
				.passwordHash(passwordEncoder.encode("Password123")).role(Role.USER).build());

		aliceToken = jwtService.generateToken(alice);
		bobToken = jwtService.generateToken(bob);
	}

	@Test
	void bookThenCancel_restoresSeatsAndAllowsAnotherUserToBook() throws Exception {
		Event event = saveEvent("EVT-1", LocalDateTime.now(clock).plusDays(5), 5);

		mockMvc.perform(post("/api/events/" + event.getId() + "/book")
						.header("Authorization", "Bearer " + aliceToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content("{\"tickets\":5}"))
				.andExpect(status().isCreated());

		Long bookingId = bookingRepository.findAll().get(0).getId();

		mockMvc.perform(post("/api/bookings/" + bookingId + "/cancel")
						.header("Authorization", "Bearer " + aliceToken))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.status").value("CANCELLED"))
				.andExpect(jsonPath("$.cancelledAt").value(notNullValue()))
				.andExpect(jsonPath("$.canCancel").value(false));

		assertThat(eventRepository.findById(event.getId()).orElseThrow().getSeatsAvailable()).isEqualTo(5);

		// Second cancel -> 409 and seats not doubled
		mockMvc.perform(post("/api/bookings/" + bookingId + "/cancel")
						.header("Authorization", "Bearer " + aliceToken))
				.andExpect(status().isConflict());
		assertThat(eventRepository.findById(event.getId()).orElseThrow().getSeatsAvailable()).isEqualTo(5);

		// Bob can now book the freed seats
		mockMvc.perform(post("/api/events/" + event.getId() + "/book")
						.header("Authorization", "Bearer " + bobToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content("{\"tickets\":5}"))
				.andExpect(status().isCreated());
	}

	@Test
	void cancelBooking_otherUserUnknownAndStartedEvent() throws Exception {
		Event futureEvent = saveEvent("EVT-F", LocalDateTime.now(clock).plusDays(5), 10);
		Event pastEvent = saveEvent("EVT-P", LocalDateTime.now(clock).minusHours(1), 10);

		Booking aliceBooking = bookingRepository.save(Booking.builder()
				.user(alice).event(futureEvent).tickets(2)
				.totalPrice(new BigDecimal("100.00")).bookedAt(LocalDateTime.now(clock))
				.status(BookingStatus.CONFIRMED).build());

		Booking pastBooking = bookingRepository.save(Booking.builder()
				.user(alice).event(pastEvent).tickets(1)
				.totalPrice(new BigDecimal("50.00")).bookedAt(LocalDateTime.now(clock).minusDays(1))
				.status(BookingStatus.CONFIRMED).build());

		mockMvc.perform(post("/api/bookings/" + aliceBooking.getId() + "/cancel")
						.header("Authorization", "Bearer " + bobToken))
				.andExpect(status().isForbidden())
				.andExpect(jsonPath("$.status").value(403))
				.andExpect(jsonPath("$.message").value("You can only cancel your own bookings"));
		assertThat(bookingRepository.findById(aliceBooking.getId()).orElseThrow().getStatus())
				.isEqualTo(BookingStatus.CONFIRMED);

		mockMvc.perform(post("/api/bookings/" + pastBooking.getId() + "/cancel")
						.header("Authorization", "Bearer " + aliceToken))
				.andExpect(status().isConflict());

		mockMvc.perform(post("/api/bookings/99999/cancel")
						.header("Authorization", "Bearer " + aliceToken))
				.andExpect(status().isNotFound());

		mockMvc.perform(post("/api/bookings/" + aliceBooking.getId() + "/cancel"))
				.andExpect(status().isUnauthorized());
	}

	@Test
	void getMyBookings_newestFirstIncludesCancelledPaginatedAndNoNPlusOne() throws Exception {
		Event e1 = saveEvent("EVT-A", LocalDateTime.now(clock).plusDays(5), 10);
		Event e2 = saveEvent("EVT-B", LocalDateTime.now(clock).plusDays(6), 10);

		LocalDateTime t1 = LocalDateTime.now(clock).minusHours(3);
		LocalDateTime t2 = LocalDateTime.now(clock).minusHours(1);

		bookingRepository.save(Booking.builder()
				.user(alice).event(e1).tickets(1).totalPrice(new BigDecimal("50.00"))
				.bookedAt(t1).status(BookingStatus.CANCELLED).cancelledAt(t1.plusMinutes(10)).build());
		bookingRepository.save(Booking.builder()
				.user(alice).event(e2).tickets(2).totalPrice(new BigDecimal("100.00"))
				.bookedAt(t2).status(BookingStatus.CONFIRMED).build());
		bookingRepository.save(Booking.builder()
				.user(bob).event(e1).tickets(1).totalPrice(new BigDecimal("50.00"))
				.bookedAt(t2).status(BookingStatus.CONFIRMED).build());

		Statistics stats = entityManagerFactory.unwrap(SessionFactory.class).getStatistics();
		stats.clear();

		mockMvc.perform(get("/api/bookings/me?page=0&size=10")
						.header("Authorization", "Bearer " + aliceToken))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content", hasSize(2)))
				.andExpect(jsonPath("$.content[0].event.eventCode").value("EVT-B"))
				.andExpect(jsonPath("$.content[0].canCancel").value(true))
				.andExpect(jsonPath("$.content[1].event.eventCode").value("EVT-A"))
				.andExpect(jsonPath("$.content[1].status").value("CANCELLED"))
				.andExpect(jsonPath("$.content[1].canCancel").value(false))
				.andExpect(jsonPath("$.totalElements").value(2));

		// Verify no N+1 queries (1 select for bookings+events + 1 count query = 2 max)
		assertThat(stats.getPrepareStatementCount()).isLessThanOrEqualTo(3);

		User charlie = userRepository.save(User.builder()
				.name("Charlie").email("charlie@example.com")
				.passwordHash(passwordEncoder.encode("Password123")).role(Role.USER).build());
		String charlieToken = jwtService.generateToken(charlie);

		mockMvc.perform(get("/api/bookings/me")
						.header("Authorization", "Bearer " + charlieToken))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content", hasSize(0)))
				.andExpect(jsonPath("$.totalElements").value(0));
	}

	private Event saveEvent(String code, LocalDateTime dateTime, int seats) {
		return eventRepository.save(Event.builder()
				.eventCode(code)
				.name("Event " + code)
				.venue("Arena")
				.category(Category.CONCERT)
				.eventDateTime(dateTime)
				.ticketPrice(new BigDecimal("50.00"))
				.seatsAvailable(seats)
				.build());
	}
}
