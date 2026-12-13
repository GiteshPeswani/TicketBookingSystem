package com.incubyte_task.TicketBookingSystem.controller;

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
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDateTime;

import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.notNullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class EventSearchIntegrationTest {

	@Autowired
	private MockMvc mockMvc;

	@Autowired
	private EventRepository eventRepository;

	@Autowired
	private UserRepository userRepository;

	@Autowired
	private BookingRepository bookingRepository;

	@Autowired
	private com.incubyte_task.TicketBookingSystem.repository.PaymentRepository paymentRepository;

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
	void listAndSearch_withoutToken_returns401() throws Exception {
		mockMvc.perform(get("/api/events")).andExpect(status().isUnauthorized());
		mockMvc.perform(get("/api/events/search")).andExpect(status().isUnauthorized());
	}

	@Test
	void listEvents_withUserAndAdminTokens_returnsUpcomingIncludingSoldOut_excludesPast() throws Exception {
		LocalDateTime now = LocalDateTime.now(clock);
		saveEvent("PAST-1", "Past Concert", "Arena", Category.CONCERT, now.minusDays(1), "50.00", 10);
		saveEvent("SOLDOUT-1", "Sold Out Concert", "Arena", Category.CONCERT, now.plusDays(1), "50.00", 0);
		saveEvent("UPCOMING-1", "Upcoming Conf", "Hall", Category.CONFERENCE, now.plusDays(2), "100.00", 25);

		mockMvc.perform(get("/api/events")
						.header("Authorization", "Bearer " + userToken))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content", hasSize(2)))
				.andExpect(jsonPath("$.content[0].eventCode").value("SOLDOUT-1"))
				.andExpect(jsonPath("$.content[0].seatsAvailable").value(0))
				.andExpect(jsonPath("$.content[1].eventCode").value("UPCOMING-1"))
				.andExpect(jsonPath("$.page").value(0))
				.andExpect(jsonPath("$.size").value(10))
				.andExpect(jsonPath("$.totalElements").value(2))
				.andExpect(jsonPath("$.totalPages").value(1));

		mockMvc.perform(get("/api/events")
						.header("Authorization", "Bearer " + adminToken))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content", hasSize(2)));
	}

	@Test
	void searchEvents_caseInsensitiveCategory_andClampsSizeAbove50() throws Exception {
		LocalDateTime now = LocalDateTime.now(clock);
		saveEvent("CON-1", "Jazz Night", "Club", Category.CONCERT, now.plusDays(2), "40.00", 15);

		mockMvc.perform(get("/api/events/search")
						.param("category", "concert")
						.param("size", "100")
						.header("Authorization", "Bearer " + userToken))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content", hasSize(1)))
				.andExpect(jsonPath("$.size").value(50));
	}

	@Test
	void searchEvents_invalidParams_return400() throws Exception {
		mockMvc.perform(get("/api/events/search")
						.param("category", "INVALID")
						.header("Authorization", "Bearer " + userToken))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.message").value(notNullValue()));

		mockMvc.perform(get("/api/events/search")
						.param("minPrice", "-10")
						.header("Authorization", "Bearer " + userToken))
				.andExpect(status().isBadRequest());

		mockMvc.perform(get("/api/events/search")
						.param("dateFrom", "not-a-date")
						.header("Authorization", "Bearer " + userToken))
				.andExpect(status().isBadRequest());
	}

	private Event saveEvent(
			String code, String name, String venue, Category category,
			LocalDateTime dateTime, String price, int seats) {
		return eventRepository.save(Event.builder()
				.eventCode(code)
				.name(name)
				.venue(venue)
				.category(category)
				.eventDateTime(dateTime)
				.ticketPrice(new BigDecimal(price))
				.seatsAvailable(seats)
				.build());
	}
}
