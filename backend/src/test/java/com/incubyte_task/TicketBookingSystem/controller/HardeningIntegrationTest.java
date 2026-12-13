package com.incubyte_task.TicketBookingSystem.controller;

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

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.hamcrest.Matchers.notNullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class HardeningIntegrationTest {

	@Autowired
	private MockMvc mockMvc;

	@Autowired
	private UserRepository userRepository;

	@Autowired
	private EventRepository eventRepository;

	@Autowired
	private BookingRepository bookingRepository;

	@Autowired
	private com.incubyte_task.TicketBookingSystem.repository.PaymentRepository paymentRepository;

	@Autowired
	private PasswordEncoder passwordEncoder;

	@Autowired
	private JwtService jwtService;

	private String userToken;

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
		userToken = jwtService.generateToken(user);
	}

	@Test
	void corsPreflight_allowedOrigin_returns200WithAllowOriginHeader() throws Exception {
		mockMvc.perform(options("/api/events/1/book")
						.header("Origin", "http://localhost:4200")
						.header("Access-Control-Request-Method", "POST")
						.header("Access-Control-Request-Headers", "Authorization, Content-Type"))
				.andExpect(status().isOk())
				.andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:4200"));
	}

	@Test
	void cors_disallowedOrigin_hasNoAllowOriginHeader() throws Exception {
		mockMvc.perform(get("/api/events")
						.header("Origin", "http://evil.com")
						.header("Authorization", "Bearer " + userToken))
				.andExpect(header().doesNotExist("Access-Control-Allow-Origin"));
	}

	@Test
	void errorPaths_returnConsistentJsonFormat() throws Exception {
		mockMvc.perform(get("/api/events?page=abc")
						.header("Authorization", "Bearer " + userToken))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.timestamp").value(notNullValue()))
				.andExpect(jsonPath("$.status").value(400))
				.andExpect(jsonPath("$.path").value("/api/events"));

		mockMvc.perform(post("/api/auth/login")
						.contentType(MediaType.APPLICATION_JSON)
						.content(""))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.status").value(400));

		mockMvc.perform(delete("/api/auth/login"))
				.andExpect(status().isMethodNotAllowed())
				.andExpect(jsonPath("$.timestamp").value(notNullValue()))
				.andExpect(jsonPath("$.status").value(405))
				.andExpect(jsonPath("$.path").value("/api/auth/login"));

		mockMvc.perform(post("/api/auth/login")
						.contentType(MediaType.TEXT_PLAIN)
						.content("plain"))
				.andExpect(status().isUnsupportedMediaType())
				.andExpect(jsonPath("$.timestamp").value(notNullValue()))
				.andExpect(jsonPath("$.status").value(415))
				.andExpect(jsonPath("$.path").value("/api/auth/login"));

		mockMvc.perform(get("/api/nonexistent-route")
						.header("Authorization", "Bearer " + userToken))
				.andExpect(status().isNotFound())
				.andExpect(jsonPath("$.timestamp").value(notNullValue()))
				.andExpect(jsonPath("$.status").value(404))
				.andExpect(jsonPath("$.path").value("/api/nonexistent-route"));
	}

	@Test
	void unhandledException_returns500WithGenericMessageAndNoStackTrace() throws Exception {
		mockMvc.perform(get("/api/test/boom")
						.header("Authorization", "Bearer " + userToken))
				.andExpect(status().isInternalServerError())
				.andExpect(jsonPath("$.timestamp").value(notNullValue()))
				.andExpect(jsonPath("$.status").value(500))
				.andExpect(jsonPath("$.error").value(notNullValue()))
				.andExpect(jsonPath("$.message").value(not(containsString("sensitive internal db error"))))
				.andExpect(jsonPath("$.path").value("/api/test/boom"))
				.andExpect(content().string(not(containsString("RuntimeException"))));
	}

	@Test
	void openApiSpec_isPublicAndContainsBearerAuth() throws Exception {
		mockMvc.perform(get("/v3/api-docs"))
				.andExpect(status().isOk())
				.andExpect(content().string(containsString("bearerAuth")));
	}
}
