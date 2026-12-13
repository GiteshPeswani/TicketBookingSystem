package com.incubyte_task.TicketBookingSystem.controller;

import com.incubyte_task.TicketBookingSystem.dto.BookEventRequest;
import com.incubyte_task.TicketBookingSystem.entity.Booking;
import com.incubyte_task.TicketBookingSystem.entity.BookingStatus;
import com.incubyte_task.TicketBookingSystem.entity.Category;
import com.incubyte_task.TicketBookingSystem.entity.Event;
import com.incubyte_task.TicketBookingSystem.entity.Role;
import com.incubyte_task.TicketBookingSystem.entity.User;
import com.incubyte_task.TicketBookingSystem.repository.BookingRepository;
import com.incubyte_task.TicketBookingSystem.repository.EventRepository;
import com.incubyte_task.TicketBookingSystem.repository.UserRepository;
import com.incubyte_task.TicketBookingSystem.service.BookingService;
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
class BookingCancelConcurrencyTest {

	@Autowired
	private BookingService bookingService;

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
	private Clock clock;

	private User user;

	@BeforeEach
	void setUp() {
		cleanTables();
		user = userRepository.save(User.builder()
				.name("User")
				.email("cancel-conc@example.com")
				.passwordHash(passwordEncoder.encode("Password123"))
				.role(Role.USER)
				.build());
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
	void concurrentCancelSameBooking_restoresSeatsOnce() throws Exception {
		Event event = saveEvent("CANC-1", 7);
		Booking booking = bookingRepository.save(Booking.builder()
				.user(user).event(event).tickets(3)
				.totalPrice(new BigDecimal("75.00")).bookedAt(LocalDateTime.now(clock))
				.status(BookingStatus.CONFIRMED).build());

		int threads = 20;
		AtomicInteger successes = new AtomicInteger();
		AtomicInteger failures = new AtomicInteger();

		runConcurrently(threads, i -> {
			try {
				bookingService.cancelBooking(booking.getId(), user.getEmail());
				successes.incrementAndGet();
			} catch (Exception ex) {
				failures.incrementAndGet();
			}
		});

		assertThat(successes.get()).isEqualTo(1);
		assertThat(failures.get()).isEqualTo(19);
		assertThat(eventRepository.findById(event.getId()).orElseThrow().getSeatsAvailable()).isEqualTo(10);
	}

	@Test
	void concurrentCancelAndNewBookings_keepTotalCapacityConsistent() throws Exception {
		int totalCapacity = 10;
		Event event = saveEvent("CANC-2", 4);
		List<Booking> initialBookings = new ArrayList<>();
		for (int i = 0; i < 3; i++) {
			initialBookings.add(bookingRepository.save(Booking.builder()
					.user(user).event(event).tickets(2)
					.totalPrice(new BigDecimal("50.00")).bookedAt(LocalDateTime.now(clock))
					.status(BookingStatus.CONFIRMED).build()));
		}

		int threads = 10;
		runConcurrently(threads, i -> {
			if (i < 3) {
				try {
					bookingService.cancelBooking(initialBookings.get(i).getId(), user.getEmail());
				} catch (Exception ignored) {
				}
			} else {
				try {
					bookingService.bookEvent(event.getId(), new BookEventRequest(1), user.getEmail());
				} catch (Exception ignored) {
				}
			}
		});

		int seatsLeft = eventRepository.findById(event.getId()).orElseThrow().getSeatsAvailable();
		int confirmedTickets = bookingRepository.findAll().stream()
				.filter(b -> b.getStatus() == BookingStatus.CONFIRMED)
				.mapToInt(Booking::getTickets)
				.sum();

		assertThat(seatsLeft).isGreaterThanOrEqualTo(0);
		assertThat(seatsLeft + confirmedTickets).isEqualTo(totalCapacity);
	}

	private Event saveEvent(String code, int seats) {
		return eventRepository.save(Event.builder()
				.eventCode(code).name("Event " + code).venue("Arena")
				.category(Category.CONCERT).eventDateTime(LocalDateTime.now(clock).plusDays(5))
				.ticketPrice(new BigDecimal("25.00")).seatsAvailable(seats).build());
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
