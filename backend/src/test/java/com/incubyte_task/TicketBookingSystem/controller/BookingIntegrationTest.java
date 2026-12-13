package com.incubyte_task.TicketBookingSystem.controller;

import com.incubyte_task.TicketBookingSystem.entity.BookingStatus;
import com.incubyte_task.TicketBookingSystem.entity.Category;
import com.incubyte_task.TicketBookingSystem.entity.Event;
import com.incubyte_task.TicketBookingSystem.entity.Role;
import com.incubyte_task.TicketBookingSystem.entity.User;
import com.incubyte_task.TicketBookingSystem.repository.BookingRepository;
import com.incubyte_task.TicketBookingSystem.repository.EventRepository;
import com.incubyte_task.TicketBookingSystem.repository.UserRepository;
import com.incubyte_task.TicketBookingSystem.security.JwtService;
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
import static org.hamcrest.Matchers.notNullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class BookingIntegrationTest {

	@Autowired
	private MockMvc mockMvc;

	@Autowired
	private EventRepository eventRepository;

	@Autowired
	private BookingRepository bookingRepository;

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

	private String userToken;
	private String adminToken;

	@BeforeEach
	void setUp() {
		paymentRepository.deleteAll();
		bookingRepository.deleteAll();
		eventRepository.deleteAll();
		userRepository.deleteAll();

		User user = userRepository.save(User.builder()
				.name("User")
				.email("user@example.com")
				.passwordHash(passwordEncoder.encode("Password123"))
				.role(Role.USER)
				.build());
		User admin = userRepository.save(User.builder()
				.name("Admin")
				.email("admin@example.com")
				.passwordHash(passwordEncoder.encode("Password123"))
				.role(Role.ADMIN)
				.build());

		userToken = jwtService.generateToken(user);
		adminToken = jwtService.generateToken(admin);
	}

	@Test
	void bookEvent_happyPath_returns201DecreasesSeatsAndCreatesBooking() throws Exception {
		Event event = saveEvent("EVT-1", LocalDateTime.now(clock).plusDays(3), "45.00", 10);

		mockMvc.perform(post("/api/events/" + event.getId() + "/book")
						.header("Authorization", "Bearer " + userToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content("{\"tickets\":2}"))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.id").value(notNullValue()))
				.andExpect(jsonPath("$.eventId").value(event.getId()))
				.andExpect(jsonPath("$.eventName").value("Event EVT-1"))
				.andExpect(jsonPath("$.tickets").value(2))
				.andExpect(jsonPath("$.totalPrice").value(90.00))
				.andExpect(jsonPath("$.bookedAt").value(notNullValue()))
				.andExpect(jsonPath("$.status").value(BookingStatus.CONFIRMED.name()));

		assertThat(eventRepository.findById(event.getId()).orElseThrow().getSeatsAvailable()).isEqualTo(8);
		assertThat(bookingRepository.findAll()).hasSize(1);
	}

	@Test
	void bookEvent_invalidTickets_returns400AndSeatsUnchanged() throws Exception {
		Event event = saveEvent("EVT-2", LocalDateTime.now(clock).plusDays(3), "45.00", 10);

		for (String payload : new String[]{
				"{\"tickets\":0}",
				"{\"tickets\":-1}",
				"{}",
				"{\"tickets\":1.5}",
				"{\"tickets\":\"abc\"}"
		}) {
			mockMvc.perform(post("/api/events/" + event.getId() + "/book")
							.header("Authorization", "Bearer " + userToken)
							.contentType(MediaType.APPLICATION_JSON)
							.content(payload))
					.andExpect(status().isBadRequest());
		}

		assertThat(eventRepository.findById(event.getId()).orElseThrow().getSeatsAvailable()).isEqualTo(10);
		assertThat(bookingRepository.findAll()).isEmpty();
	}

	@Test
	void bookEvent_insufficientAndSoldOut_return409AndSeatsUnchanged() throws Exception {
		Event event = saveEvent("EVT-3", LocalDateTime.now(clock).plusDays(3), "45.00", 3);

		mockMvc.perform(post("/api/events/" + event.getId() + "/book")
						.header("Authorization", "Bearer " + userToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content("{\"tickets\":4}"))
				.andExpect(status().isConflict());
		assertThat(eventRepository.findById(event.getId()).orElseThrow().getSeatsAvailable()).isEqualTo(3);

		mockMvc.perform(post("/api/events/" + event.getId() + "/book")
						.header("Authorization", "Bearer " + userToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content("{\"tickets\":3}"))
				.andExpect(status().isCreated());

		mockMvc.perform(post("/api/events/" + event.getId() + "/book")
						.header("Authorization", "Bearer " + userToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content("{\"tickets\":1}"))
				.andExpect(status().isConflict())
				.andExpect(jsonPath("$.message").value("Event is sold out"));
	}

	@Test
	void bookEvent_pastEventUnknownAndNoToken() throws Exception {
		Event past = saveEvent("PAST-1", LocalDateTime.now(clock).minusHours(1), "45.00", 10);

		mockMvc.perform(post("/api/events/" + past.getId() + "/book")
						.header("Authorization", "Bearer " + userToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content("{\"tickets\":1}"))
				.andExpect(status().isConflict());

		mockMvc.perform(post("/api/events/99999/book")
						.header("Authorization", "Bearer " + userToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content("{\"tickets\":1}"))
				.andExpect(status().isNotFound());

		mockMvc.perform(post("/api/events/" + past.getId() + "/book")
						.contentType(MediaType.APPLICATION_JSON)
						.content("{\"tickets\":1}"))
				.andExpect(status().isUnauthorized());
	}

	@Test
	void addSeats_adminUserValidationAndNotFound() throws Exception {
		Event event = saveEvent("EVT-4", LocalDateTime.now(clock).plusDays(3), "45.00", 10);

		mockMvc.perform(post("/api/events/" + event.getId() + "/add-seats")
						.header("Authorization", "Bearer " + adminToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content("{\"seats\":5}"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.seatsAvailable").value(15));

		mockMvc.perform(post("/api/events/" + event.getId() + "/add-seats")
						.header("Authorization", "Bearer " + userToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content("{\"seats\":5}"))
				.andExpect(status().isForbidden());

		for (String payload : new String[]{"{\"seats\":0}", "{\"seats\":-5}", "{\"seats\":1.5}"}) {
			mockMvc.perform(post("/api/events/" + event.getId() + "/add-seats")
							.header("Authorization", "Bearer " + adminToken)
							.contentType(MediaType.APPLICATION_JSON)
							.content(payload))
					.andExpect(status().isBadRequest());
		}

		mockMvc.perform(post("/api/events/99999/add-seats")
						.header("Authorization", "Bearer " + adminToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content("{\"seats\":5}"))
				.andExpect(status().isNotFound());
	}

	private Event saveEvent(String code, LocalDateTime dateTime, String price, int seats) {
		return eventRepository.save(Event.builder()
				.eventCode(code)
				.name("Event " + code)
				.venue("Arena")
				.category(Category.CONCERT)
				.eventDateTime(dateTime)
				.ticketPrice(new BigDecimal(price))
				.seatsAvailable(seats)
				.build());
	}
}
