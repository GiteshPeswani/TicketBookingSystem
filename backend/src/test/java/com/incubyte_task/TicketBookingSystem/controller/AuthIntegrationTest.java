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

import static org.hamcrest.Matchers.notNullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AuthIntegrationTest {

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

	@BeforeEach
	void setUp() {
		paymentRepository.deleteAll();
		bookingRepository.deleteAll();
		eventRepository.deleteAll();
		userRepository.deleteAll();
	}

	@Test
	void register_happyPath_returns201WithoutPassword() throws Exception {
		String body = """
				{"name":"Alice","email":"Alice@Example.com","password":"Password123"}
				""";

		mockMvc.perform(post("/api/auth/register")
						.contentType(MediaType.APPLICATION_JSON)
						.content(body))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.id").value(notNullValue()))
				.andExpect(jsonPath("$.name").value("Alice"))
				.andExpect(jsonPath("$.email").value("alice@example.com"))
				.andExpect(jsonPath("$.role").value("USER"))
				.andExpect(jsonPath("$.password").doesNotExist())
				.andExpect(jsonPath("$.passwordHash").doesNotExist());
	}

	@Test
	void register_blankName_returns400() throws Exception {
		String body = """
				{"name":"  ","email":"alice@example.com","password":"Password123"}
				""";

		mockMvc.perform(post("/api/auth/register")
						.contentType(MediaType.APPLICATION_JSON)
						.content(body))
				.andExpect(status().isBadRequest());
	}

	@Test
	void register_badEmail_returns400() throws Exception {
		String body = """
				{"name":"Alice","email":"not-an-email","password":"Password123"}
				""";

		mockMvc.perform(post("/api/auth/register")
						.contentType(MediaType.APPLICATION_JSON)
						.content(body))
				.andExpect(status().isBadRequest());
	}

	@Test
	void register_shortPassword_returns400() throws Exception {
		String body = """
				{"name":"Alice","email":"alice@example.com","password":"short"}
				""";

		mockMvc.perform(post("/api/auth/register")
						.contentType(MediaType.APPLICATION_JSON)
						.content(body))
				.andExpect(status().isBadRequest());
	}

	@Test
	void register_duplicateEmail_returns409() throws Exception {
		userRepository.save(User.builder()
				.name("Alice")
				.email("alice@example.com")
				.passwordHash(passwordEncoder.encode("Password123"))
				.role(Role.USER)
				.build());

		String body = """
				{"name":"Alice2","email":"ALICE@example.com","password":"Password123"}
				""";

		mockMvc.perform(post("/api/auth/register")
						.contentType(MediaType.APPLICATION_JSON)
						.content(body))
				.andExpect(status().isConflict())
				.andExpect(jsonPath("$.message").value(notNullValue()));
	}

	@Test
	void login_happyPath_returns200WithToken() throws Exception {
		userRepository.save(User.builder()
				.name("Alice")
				.email("alice@example.com")
				.passwordHash(passwordEncoder.encode("Password123"))
				.role(Role.USER)
				.build());

		String body = """
				{"email":"Alice@Example.com","password":"Password123"}
				""";

		mockMvc.perform(post("/api/auth/login")
						.contentType(MediaType.APPLICATION_JSON)
						.content(body))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.token").value(notNullValue()))
				.andExpect(jsonPath("$.tokenType").value("Bearer"))
				.andExpect(jsonPath("$.expiresIn").value(notNullValue()))
				.andExpect(jsonPath("$.user.email").value("alice@example.com"))
				.andExpect(jsonPath("$.user.role").value("USER"));
	}

	@Test
	void login_wrongPassword_returns401() throws Exception {
		userRepository.save(User.builder()
				.name("Alice")
				.email("alice@example.com")
				.passwordHash(passwordEncoder.encode("Password123"))
				.role(Role.USER)
				.build());

		String body = """
				{"email":"alice@example.com","password":"WrongPassword"}
				""";

		mockMvc.perform(post("/api/auth/login")
						.contentType(MediaType.APPLICATION_JSON)
						.content(body))
				.andExpect(status().isUnauthorized())
				.andExpect(jsonPath("$.message").value("Invalid email or password"));
	}

	@Test
	void login_unknownEmail_returns401() throws Exception {
		String body = """
				{"email":"unknown@example.com","password":"Password123"}
				""";

		mockMvc.perform(post("/api/auth/login")
						.contentType(MediaType.APPLICATION_JSON)
						.content(body))
				.andExpect(status().isUnauthorized())
				.andExpect(jsonPath("$.message").value("Invalid email or password"));
	}

	@Test
	void protectedEndpoint_withoutToken_returns401Json() throws Exception {
		mockMvc.perform(get("/api/test/protected"))
				.andExpect(status().isUnauthorized())
				.andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
				.andExpect(jsonPath("$.timestamp").value(notNullValue()))
				.andExpect(jsonPath("$.status").value(401))
				.andExpect(jsonPath("$.error").value(notNullValue()))
				.andExpect(jsonPath("$.message").value(notNullValue()))
				.andExpect(jsonPath("$.path").value("/api/test/protected"));
	}

	@Test
	void protectedEndpoint_withGarbageToken_returns401Json() throws Exception {
		mockMvc.perform(get("/api/test/protected")
						.header("Authorization", "Bearer garbage.token.value"))
				.andExpect(status().isUnauthorized())
				.andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
				.andExpect(jsonPath("$.timestamp").value(notNullValue()))
				.andExpect(jsonPath("$.status").value(401))
				.andExpect(jsonPath("$.error").value(notNullValue()))
				.andExpect(jsonPath("$.message").value(notNullValue()))
				.andExpect(jsonPath("$.path").value("/api/test/protected"));
	}

	@Test
	void adminEndpoint_withUserToken_returns403Json() throws Exception {
		User user = userRepository.save(User.builder()
				.name("User")
				.email("user@example.com")
				.passwordHash(passwordEncoder.encode("Password123"))
				.role(Role.USER)
				.build());
		String token = jwtService.generateToken(user);

		mockMvc.perform(get("/api/test/admin")
						.header("Authorization", "Bearer " + token))
				.andExpect(status().isForbidden())
				.andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
				.andExpect(jsonPath("$.timestamp").value(notNullValue()))
				.andExpect(jsonPath("$.status").value(403))
				.andExpect(jsonPath("$.error").value(notNullValue()))
				.andExpect(jsonPath("$.message").value(notNullValue()))
				.andExpect(jsonPath("$.path").value("/api/test/admin"));
	}

	@Test
	void adminEndpoint_withAdminToken_returns200() throws Exception {
		User admin = userRepository.save(User.builder()
				.name("Admin")
				.email("admin@example.com")
				.passwordHash(passwordEncoder.encode("Password123"))
				.role(Role.ADMIN)
				.build());
		String token = jwtService.generateToken(admin);

		mockMvc.perform(get("/api/test/admin")
						.header("Authorization", "Bearer " + token))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.status").value("admin-ok"));
	}
}
