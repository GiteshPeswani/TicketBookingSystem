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
import java.time.LocalDateTime;
import java.time.ZoneOffset;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.notNullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class EventIntegrationTest {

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

	private String adminToken;
	private String userToken;
	private User regularUser;

	@BeforeEach
	void setUp() {
		paymentRepository.deleteAll();
		bookingRepository.deleteAll();
		eventRepository.deleteAll();
		userRepository.deleteAll();

		User admin = userRepository.save(User.builder()
				.name("Admin")
				.email("admin@example.com")
				.passwordHash(passwordEncoder.encode("Password123"))
				.role(Role.ADMIN)
				.build());
		regularUser = userRepository.save(User.builder()
				.name("User")
				.email("user@example.com")
				.passwordHash(passwordEncoder.encode("Password123"))
				.role(Role.USER)
				.build());

		adminToken = jwtService.generateToken(admin);
		userToken = jwtService.generateToken(regularUser);
	}

	@Test
	void createEvent_asAdmin_returns201AndPersistsInDb() throws Exception {
		String body = """
				{
				  "eventCode": " con-001 ",
				  "name": "Spring Conf",
				  "venue": "Expo Center",
				  "category": "CONFERENCE",
				  "dateTime": "2027-06-15T10:00:00",
				  "ticketPrice": 120.00,
				  "seatsAvailable": 300
				}
				""";

		mockMvc.perform(post("/api/events")
						.header("Authorization", "Bearer " + adminToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content(body))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.id").value(notNullValue()))
				.andExpect(jsonPath("$.eventCode").value("CON-001"))
				.andExpect(jsonPath("$.name").value("Spring Conf"))
				.andExpect(jsonPath("$.venue").value("Expo Center"))
				.andExpect(jsonPath("$.category").value("CONFERENCE"))
				.andExpect(jsonPath("$.ticketPrice").value(120.00))
				.andExpect(jsonPath("$.seatsAvailable").value(300));

		assertThat(eventRepository.findAll()).hasSize(1);
	}

	@Test
	void createUpdateDelete_asUser_returns403() throws Exception {
		String body = validEventJson("CON-010");

		mockMvc.perform(post("/api/events")
						.header("Authorization", "Bearer " + userToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content(body))
				.andExpect(status().isForbidden());

		mockMvc.perform(put("/api/events/1")
						.header("Authorization", "Bearer " + userToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content(body))
				.andExpect(status().isForbidden());

		mockMvc.perform(delete("/api/events/1")
						.header("Authorization", "Bearer " + userToken))
				.andExpect(status().isForbidden());
	}

	@Test
	void createUpdateDelete_withoutToken_returns401() throws Exception {
		String body = validEventJson("CON-011");

		mockMvc.perform(post("/api/events")
						.contentType(MediaType.APPLICATION_JSON)
						.content(body))
				.andExpect(status().isUnauthorized());

		mockMvc.perform(put("/api/events/1")
						.contentType(MediaType.APPLICATION_JSON)
						.content(body))
				.andExpect(status().isUnauthorized());

		mockMvc.perform(delete("/api/events/1"))
				.andExpect(status().isUnauthorized());
	}

	@Test
	void createEvent_duplicateCode_returns409ErrorJson() throws Exception {
		saveEvent("CON-001");

		mockMvc.perform(post("/api/events")
						.header("Authorization", "Bearer " + adminToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content(validEventJson("con-001")))
				.andExpect(status().isConflict())
				.andExpect(jsonPath("$.timestamp").value(notNullValue()))
				.andExpect(jsonPath("$.status").value(409))
				.andExpect(jsonPath("$.error").value(notNullValue()))
				.andExpect(jsonPath("$.message").value("Event code CON-001 already exists"))
				.andExpect(jsonPath("$.path").value("/api/events"));
	}

	@Test
	void updateEvent_duplicateCode_returns409ErrorJson() throws Exception {
		Event first = saveEvent("CON-001");
		saveEvent("CON-002");

		mockMvc.perform(put("/api/events/" + first.getId())
						.header("Authorization", "Bearer " + adminToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content(validEventJson("con-002")))
				.andExpect(status().isConflict())
				.andExpect(jsonPath("$.timestamp").value(notNullValue()))
				.andExpect(jsonPath("$.status").value(409))
				.andExpect(jsonPath("$.error").value(notNullValue()))
				.andExpect(jsonPath("$.message").value("Event code CON-002 already exists"))
				.andExpect(jsonPath("$.path").value("/api/events/" + first.getId()));
	}

	@Test
	void createEvent_invalidPayloads_returns400() throws Exception {
		String blankName = """
				{"eventCode":"E-1","name":"  ","venue":"Arena","category":"CONCERT","dateTime":"2027-06-15T10:00:00","ticketPrice":10.00,"seatsAvailable":10}
				""";
		mockMvc.perform(post("/api/events")
						.header("Authorization", "Bearer " + adminToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content(blankName))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.fieldErrors.name").value(notNullValue()));

		String negativePrice = """
				{"eventCode":"E-2","name":"Show","venue":"Arena","category":"CONCERT","dateTime":"2027-06-15T10:00:00","ticketPrice":-5.00,"seatsAvailable":10}
				""";
		mockMvc.perform(post("/api/events")
						.header("Authorization", "Bearer " + adminToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content(negativePrice))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.fieldErrors.ticketPrice").value(notNullValue()));

		String negativeSeats = """
				{"eventCode":"E-3","name":"Show","venue":"Arena","category":"CONCERT","dateTime":"2027-06-15T10:00:00","ticketPrice":10.00,"seatsAvailable":-1}
				""";
		mockMvc.perform(post("/api/events")
						.header("Authorization", "Bearer " + adminToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content(negativeSeats))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.fieldErrors.seatsAvailable").value(notNullValue()));

		String missingDateTime = """
				{"eventCode":"E-4","name":"Show","venue":"Arena","category":"CONCERT","ticketPrice":10.00,"seatsAvailable":10}
				""";
		mockMvc.perform(post("/api/events")
						.header("Authorization", "Bearer " + adminToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content(missingDateTime))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.fieldErrors.dateTime").value(notNullValue()));

		String invalidCategory = """
				{"eventCode":"E-5","name":"Show","venue":"Arena","category":"INVALID_CAT","dateTime":"2027-06-15T10:00:00","ticketPrice":10.00,"seatsAvailable":10}
				""";
		mockMvc.perform(post("/api/events")
						.header("Authorization", "Bearer " + adminToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content(invalidCategory))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.status").value(400));

		mockMvc.perform(post("/api/events")
						.header("Authorization", "Bearer " + adminToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content("{malformed json"))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.status").value(400));
	}

	@Test
	void updateEvent_unknownId_returns404() throws Exception {
		mockMvc.perform(put("/api/events/99999")
						.header("Authorization", "Bearer " + adminToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content(validEventJson("CON-999")))
				.andExpect(status().isNotFound())
				.andExpect(jsonPath("$.status").value(404));
	}

	@Test
	void deleteEvent_unknownId_returns404() throws Exception {
		mockMvc.perform(delete("/api/events/99999")
						.header("Authorization", "Bearer " + adminToken))
				.andExpect(status().isNotFound())
				.andExpect(jsonPath("$.status").value(404));
	}

	@Test
	void deleteEvent_withExistingBooking_returns409() throws Exception {
		Event event = saveEvent("CON-100");
		bookingRepository.save(Booking.builder()
				.user(regularUser)
				.event(event)
				.tickets(1)
				.totalPrice(new BigDecimal("50.00"))
				.bookedAt(LocalDateTime.now(ZoneOffset.UTC))
				.status(BookingStatus.CONFIRMED)
				.build());

		mockMvc.perform(delete("/api/events/" + event.getId())
						.header("Authorization", "Bearer " + adminToken))
				.andExpect(status().isConflict())
				.andExpect(jsonPath("$.message").value("Event has bookings and cannot be deleted"));
	}

	@Test
	void deleteEvent_withoutBookings_returns204AndDeletesRow() throws Exception {
		Event event = saveEvent("CON-200");

		mockMvc.perform(delete("/api/events/" + event.getId())
						.header("Authorization", "Bearer " + adminToken))
				.andExpect(status().isNoContent());

		assertThat(eventRepository.findById(event.getId())).isEmpty();
	}

	private Event saveEvent(String code) {
		return eventRepository.save(Event.builder()
				.eventCode(code)
				.name("Event " + code)
				.venue("Arena")
				.category(Category.CONCERT)
				.eventDateTime(LocalDateTime.of(2027, 6, 15, 10, 0))
				.ticketPrice(new BigDecimal("50.00"))
				.seatsAvailable(100)
				.build());
	}

	private String validEventJson(String code) {
		return """
				{
				  "eventCode": "%s",
				  "name": "Event Name",
				  "venue": "Main Venue",
				  "category": "CONCERT",
				  "dateTime": "2027-06-15T10:00:00",
				  "ticketPrice": 50.00,
				  "seatsAvailable": 100
				}
				""".formatted(code);
	}
}
