package com.incubyte_task.TicketBookingSystem.controller;

import com.incubyte_task.TicketBookingSystem.entity.Category;
import com.incubyte_task.TicketBookingSystem.entity.Event;
import com.incubyte_task.TicketBookingSystem.entity.Payment;
import com.incubyte_task.TicketBookingSystem.entity.PaymentStatus;
import com.incubyte_task.TicketBookingSystem.entity.Role;
import com.incubyte_task.TicketBookingSystem.entity.User;
import com.incubyte_task.TicketBookingSystem.repository.BookingRepository;
import com.incubyte_task.TicketBookingSystem.repository.EventRepository;
import com.incubyte_task.TicketBookingSystem.repository.PaymentRepository;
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
import org.springframework.test.web.servlet.MvcResult;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.matchesPattern;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class PaymentIntegrationTest {

	@Autowired
	private MockMvc mockMvc;

	@Autowired
	private PaymentRepository paymentRepository;

	@Autowired
	private BookingRepository bookingRepository;

	@Autowired
	private EventRepository eventRepository;

	@Autowired
	private UserRepository userRepository;

	@Autowired
	private PasswordEncoder passwordEncoder;

	@Autowired
	private JwtService jwtService;

	@Autowired
	private Clock clock;

	private User user;
	private String userToken;
	private Event event;

	@BeforeEach
	void setUp() {
		paymentRepository.deleteAll();
		bookingRepository.deleteAll();
		eventRepository.deleteAll();
		userRepository.deleteAll();

		user = userRepository.save(User.builder()
				.name("Alice")
				.email("alice@example.com")
				.passwordHash(passwordEncoder.encode("Password123!"))
				.role(Role.USER)
				.build());
		userToken = jwtService.generateToken(user);

		LocalDateTime future = LocalDateTime.now(clock.withZone(ZoneOffset.UTC)).plusDays(5);
		event = eventRepository.save(Event.builder()
				.eventCode("PAY-101")
				.name("Symphony Live")
				.venue("Main Auditorium")
				.category(Category.CONCERT)
				.eventDateTime(future)
				.ticketPrice(new BigDecimal("300.00"))
				.seatsAvailable(10)
				.build());
	}

	@Test
	void bookWithTokSuccessCreatesPaymentAndDecreasesSeats() throws Exception {
		mockMvc.perform(post("/api/events/{id}/book", event.getId())
						.header("Authorization", "Bearer " + userToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"tickets":2,"payment":{"method":"CARD","token":"tok_success"}}
								"""))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.paymentStatus").value("PAID"))
				.andExpect(jsonPath("$.transactionRef").value(matchesPattern("^TXN-[A-Z0-9]{12}$")));

		assertThat(paymentRepository.count()).isEqualTo(1);
		assertThat(bookingRepository.count()).isEqualTo(1);
		Event updated = eventRepository.findById(event.getId()).orElseThrow();
		assertThat(updated.getSeatsAvailable()).isEqualTo(8);
	}

	@Test
	void bookWithTokDeclinedReturns402AndLeavesSeatsAndRowsUntouched() throws Exception {
		mockMvc.perform(post("/api/events/{id}/book", event.getId())
						.header("Authorization", "Bearer " + userToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"tickets":2,"payment":{"method":"CARD","token":"tok_declined"}}
								"""))
				.andExpect(status().isPaymentRequired())
				.andExpect(jsonPath("$.status").value(402))
				.andExpect(jsonPath("$.message").value("Your card was declined"));

		assertThat(paymentRepository.count()).isZero();
		assertThat(bookingRepository.count()).isZero();
		Event updated = eventRepository.findById(event.getId()).orElseThrow();
		assertThat(updated.getSeatsAvailable()).isEqualTo(10);
	}

	@Test
	void bookWithInvalidPaymentPayloadsReturns400() throws Exception {
		// Invalid token
		mockMvc.perform(post("/api/events/{id}/book", event.getId())
						.header("Authorization", "Bearer " + userToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"tickets":1,"payment":{"method":"UPI","token":"tok_bad"}}
								"""))
				.andExpect(status().isBadRequest());

		// Missing method
		mockMvc.perform(post("/api/events/{id}/book", event.getId())
						.header("Authorization", "Bearer " + userToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"tickets":1,"payment":{"token":"tok_success"}}
								"""))
				.andExpect(status().isBadRequest());

		// Unknown field cardNumber must be rejected
		mockMvc.perform(post("/api/events/{id}/book", event.getId())
						.header("Authorization", "Bearer " + userToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"tickets":1,"payment":{"method":"CARD","token":"tok_success","cardNumber":"4242424242424242"}}
								"""))
				.andExpect(status().isBadRequest());

		assertThat(bookingRepository.count()).isZero();
		assertThat(paymentRepository.count()).isZero();
	}

	@Test
	void bookWithoutPaymentStillWorksWithNoneStatus() throws Exception {
		mockMvc.perform(post("/api/events/{id}/book", event.getId())
						.header("Authorization", "Bearer " + userToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"tickets":2}
								"""))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.paymentStatus").value("NONE"))
				.andExpect(jsonPath("$.transactionRef").value(nullValue()));

		assertThat(paymentRepository.count()).isZero();
		assertThat(bookingRepository.count()).isEqualTo(1);
	}

	@Test
	void cancelPaidBookingRefundsPaymentAndMyBookingsReflectsStatuses() throws Exception {
		// 1. Paid booking
		MvcResult paidRes = mockMvc.perform(post("/api/events/{id}/book", event.getId())
						.header("Authorization", "Bearer " + userToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"tickets":2,"payment":{"method":"UPI","token":"tok_success"}}
								"""))
				.andExpect(status().isCreated())
				.andReturn();

		String paidJson = paidRes.getResponse().getContentAsString();
		long paidBookingId = Long.parseLong(paidJson.replaceAll(".*\"id\":(\\d+).*", "$1"));

		// 2. Unpaid booking
		mockMvc.perform(post("/api/events/{id}/book", event.getId())
						.header("Authorization", "Bearer " + userToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"tickets":1}
								"""))
				.andExpect(status().isCreated());

		// 3. Cancel paid booking
		mockMvc.perform(post("/api/bookings/{id}/cancel", paidBookingId)
						.header("Authorization", "Bearer " + userToken))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.status").value("CANCELLED"))
				.andExpect(jsonPath("$.paymentStatus").value("REFUNDED"));

		Payment payment = paymentRepository.findByBookingId(paidBookingId).orElseThrow();
		assertThat(payment.getStatus()).isEqualTo(PaymentStatus.REFUNDED);
		assertThat(payment.getRefundedAt()).isNotNull();

		Event updated = eventRepository.findById(event.getId()).orElseThrow();
		assertThat(updated.getSeatsAvailable()).isEqualTo(9);

		// 4. GET /api/bookings/me reflects NONE and REFUNDED
		mockMvc.perform(get("/api/bookings/me")
						.header("Authorization", "Bearer " + userToken))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content[0].paymentStatus").value("NONE"))
				.andExpect(jsonPath("$.content[1].paymentStatus").value("REFUNDED"))
				.andExpect(jsonPath("$.content[1].transactionRef").value(payment.getTransactionRef()));
	}

	@Test
	void concurrentPaidBookingsNeverOversellAndDeclinedNeverHoldSeats() throws Exception {
		event.setSeatsAvailable(5);
		eventRepository.save(event);

		int totalThreads = 20;
		ExecutorService executor = Executors.newFixedThreadPool(totalThreads);
		CountDownLatch ready = new CountDownLatch(totalThreads);
		CountDownLatch start = new CountDownLatch(1);
		List<Future<Integer>> futures = new ArrayList<>();

		for (int i = 0; i < totalThreads; i++) {
			final boolean shouldDecline = (i % 4 == 0); // 5 declined, 15 success
			Callable<Integer> task = () -> {
				ready.countDown();
				start.await();
				String token = shouldDecline ? "tok_declined" : "tok_success";
				return mockMvc.perform(post("/api/events/{id}/book", event.getId())
								.header("Authorization", "Bearer " + userToken)
								.contentType(MediaType.APPLICATION_JSON)
								.content("""
										{"tickets":1,"payment":{"method":"CARD","token":"%s"}}
										""".formatted(token)))
						.andReturn()
						.getResponse()
						.getStatus();
			};
			futures.add(executor.submit(task));
		}

		ready.await();
		start.countDown();

		int created = 0;
		for (Future<Integer> f : futures) {
			if (f.get() == 201) {
				created++;
			}
		}
		executor.shutdown();

		assertThat(created).isEqualTo(5);
		assertThat(paymentRepository.count()).isEqualTo(5);
		assertThat(bookingRepository.count()).isEqualTo(5);
		assertThat(eventRepository.findById(event.getId()).orElseThrow().getSeatsAvailable()).isZero();
	}
}
