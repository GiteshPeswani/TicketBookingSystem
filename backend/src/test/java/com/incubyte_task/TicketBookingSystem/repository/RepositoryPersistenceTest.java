package com.incubyte_task.TicketBookingSystem.repository;

import com.incubyte_task.TicketBookingSystem.entity.Booking;
import com.incubyte_task.TicketBookingSystem.entity.BookingStatus;
import com.incubyte_task.TicketBookingSystem.entity.Category;
import com.incubyte_task.TicketBookingSystem.entity.Event;
import com.incubyte_task.TicketBookingSystem.entity.Role;
import com.incubyte_task.TicketBookingSystem.entity.User;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.ZoneOffset;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@ActiveProfiles("test")
class RepositoryPersistenceTest {

	@Autowired
	private UserRepository userRepository;

	@Autowired
	private EventRepository eventRepository;

	@Autowired
	private BookingRepository bookingRepository;

	@Autowired
	private PaymentRepository paymentRepository;

	@BeforeEach
	void setUp() {
		paymentRepository.deleteAll();
		bookingRepository.deleteAll();
		eventRepository.deleteAll();
		userRepository.deleteAll();
	}

	@Test
	void shouldSaveAndReadBackUserEventAndBooking() {
		LocalDateTime now = LocalDateTime.now(ZoneOffset.UTC).withNano(0);

		User user = User.builder()
				.name("Alice")
				.email("alice@example.com")
				.passwordHash("hashed-password")
				.role(Role.USER)
				.createdAt(now)
				.build();
		User savedUser = userRepository.save(user);

		Event event = Event.builder()
				.eventCode("EVT-001")
				.name("Rock Concert")
				.venue("City Arena")
				.category(Category.CONCERT)
				.eventDateTime(now.plusDays(10))
				.ticketPrice(new BigDecimal("49.99"))
				.seatsAvailable(100)
				.createdAt(now)
				.updatedAt(now)
				.build();
		Event savedEvent = eventRepository.save(event);

		Booking booking = Booking.builder()
				.user(savedUser)
				.event(savedEvent)
				.tickets(2)
				.totalPrice(new BigDecimal("99.98"))
				.bookedAt(now)
				.status(BookingStatus.CONFIRMED)
				.cancelledAt(null)
				.build();
		Booking savedBooking = bookingRepository.save(booking);

		assertThat(userRepository.findById(savedUser.getId())).isPresent()
				.get()
				.satisfies(u -> {
					assertThat(u.getEmail()).isEqualTo("alice@example.com");
					assertThat(u.getRole()).isEqualTo(Role.USER);
				});

		assertThat(eventRepository.findById(savedEvent.getId())).isPresent()
				.get()
				.satisfies(e -> {
					assertThat(e.getEventCode()).isEqualTo("EVT-001");
					assertThat(e.getCategory()).isEqualTo(Category.CONCERT);
					assertThat(e.getTicketPrice()).isEqualByComparingTo("49.99");
				});

		assertThat(bookingRepository.findById(savedBooking.getId())).isPresent()
				.get()
				.satisfies(b -> {
					assertThat(b.getUser().getId()).isEqualTo(savedUser.getId());
					assertThat(b.getEvent().getId()).isEqualTo(savedEvent.getId());
					assertThat(b.getTickets()).isEqualTo(2);
					assertThat(b.getTotalPrice()).isEqualByComparingTo("99.98");
					assertThat(b.getStatus()).isEqualTo(BookingStatus.CONFIRMED);
					assertThat(b.getCancelledAt()).isNull();
				});
	}
}
