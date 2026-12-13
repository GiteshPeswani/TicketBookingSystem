package com.incubyte_task.TicketBookingSystem.controller;

import com.incubyte_task.TicketBookingSystem.dto.AddSeatsRequest;
import com.incubyte_task.TicketBookingSystem.dto.BookEventRequest;
import com.incubyte_task.TicketBookingSystem.entity.Booking;
import com.incubyte_task.TicketBookingSystem.entity.Category;
import com.incubyte_task.TicketBookingSystem.entity.Event;
import com.incubyte_task.TicketBookingSystem.entity.Role;
import com.incubyte_task.TicketBookingSystem.entity.User;
import com.incubyte_task.TicketBookingSystem.repository.BookingRepository;
import com.incubyte_task.TicketBookingSystem.repository.EventRepository;
import com.incubyte_task.TicketBookingSystem.repository.UserRepository;
import com.incubyte_task.TicketBookingSystem.service.BookingService;
import com.incubyte_task.TicketBookingSystem.service.EventService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.atomic.AtomicInteger;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@ActiveProfiles("test")
class BookingConcurrencyTest {

	@Autowired
	private BookingService bookingService;

	@Autowired
	private EventService eventService;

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
	private Clock clock;

	private String userEmail;

	@BeforeEach
	void setUp() {
		cleanTables();
		User user = userRepository.save(User.builder()
				.name("Concurrent User")
				.email("concurrent@example.com")
				.passwordHash(passwordEncoder.encode("Password123"))
				.role(Role.USER)
				.build());
		userEmail = user.getEmail();
	}

	@AfterEach
	void tearDown() {
		cleanTables();
	}

	private void cleanTables() {
		paymentRepository.deleteAll();
		bookingRepository.deleteAll();
		eventRepository.deleteAll();
		userRepository.deleteAll();
	}

	@Test
	void concurrentSingleTicketBookings_neverOversell() throws Exception {
		Event event = saveEvent("CONC-1", 10);

		int threads = 30;
		AtomicInteger successes = new AtomicInteger();
		AtomicInteger failures = new AtomicInteger();

		runConcurrently(threads, i -> {
			try {
				bookingService.bookEvent(event.getId(), new BookEventRequest(1), userEmail);
				successes.incrementAndGet();
			} catch (Exception ex) {
				failures.incrementAndGet();
			}
		});

		assertThat(successes.get()).isEqualTo(10);
		assertThat(failures.get()).isEqualTo(20);
		assertThat(eventRepository.findById(event.getId()).orElseThrow().getSeatsAvailable()).isZero();
		assertThat(bookingRepository.findAll()).hasSize(10);
	}

	@Test
	void concurrentMultiTicketBookings_keepSeatsConsistent() throws Exception {
		Event event = saveEvent("CONC-2", 10);

		int threads = 10;
		AtomicInteger successes = new AtomicInteger();

		runConcurrently(threads, i -> {
			try {
				bookingService.bookEvent(event.getId(), new BookEventRequest(3), userEmail);
				successes.incrementAndGet();
			} catch (Exception ignored) {
			}
		});

		int seatsLeft = eventRepository.findById(event.getId()).orElseThrow().getSeatsAvailable();
		int bookedTickets = bookingRepository.findAll().stream().mapToInt(Booking::getTickets).sum();

		assertThat(successes.get()).isLessThanOrEqualTo(3);
		assertThat(seatsLeft).isGreaterThanOrEqualTo(0);
		assertThat(bookedTickets + seatsLeft).isEqualTo(10);
	}

	@Test
	void concurrentBookAndAddSeats_keepSeatsConsistent() throws Exception {
		Event event = saveEvent("CONC-3", 10);

		int threads = 20;
		AtomicInteger addedSeats = new AtomicInteger();

		runConcurrently(threads, i -> {
			if (i % 4 == 0) {
				eventService.addSeats(event.getId(), new AddSeatsRequest(2));
				addedSeats.addAndGet(2);
			} else {
				try {
					bookingService.bookEvent(event.getId(), new BookEventRequest(1), userEmail);
				} catch (Exception ignored) {
				}
			}
		});

		int seatsLeft = eventRepository.findById(event.getId()).orElseThrow().getSeatsAvailable();
		int bookedTickets = bookingRepository.findAll().stream().mapToInt(Booking::getTickets).sum();

		assertThat(seatsLeft).isGreaterThanOrEqualTo(0);
		assertThat(bookedTickets + seatsLeft).isEqualTo(10 + addedSeats.get());
	}

	private Event saveEvent(String code, int seats) {
		return eventRepository.save(Event.builder()
				.eventCode(code)
				.name("Event " + code)
				.venue("Arena")
				.category(Category.CONCERT)
				.eventDateTime(LocalDateTime.now(clock).plusDays(5))
				.ticketPrice(new BigDecimal("25.00"))
				.seatsAvailable(seats)
				.build());
	}

	@FunctionalInterface
	private interface IndexedTask {
		void run(int index);
	}

	private void runConcurrently(int threads, IndexedTask task) throws Exception {
		ExecutorService pool = Executors.newFixedThreadPool(threads);
		CountDownLatch ready = new CountDownLatch(threads);
		CountDownLatch start = new CountDownLatch(1);
		List<Future<?>> futures = new ArrayList<>();

		for (int i = 0; i < threads; i++) {
			final int idx = i;
			futures.add(pool.submit(() -> {
				ready.countDown();
				start.await();
				task.run(idx);
				return null;
			}));
		}

		ready.await();
		start.countDown();
		for (Future<?> f : futures) {
			f.get();
		}
		pool.shutdown();
	}
}
