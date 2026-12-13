package com.incubyte_task.TicketBookingSystem.service;

import com.incubyte_task.TicketBookingSystem.dto.BookEventRequest;
import com.incubyte_task.TicketBookingSystem.dto.BookingPaymentStatus;
import com.incubyte_task.TicketBookingSystem.dto.BookingResponse;
import com.incubyte_task.TicketBookingSystem.dto.MyBookingResponse;
import com.incubyte_task.TicketBookingSystem.dto.PaymentRequest;
import com.incubyte_task.TicketBookingSystem.entity.Booking;
import com.incubyte_task.TicketBookingSystem.entity.BookingStatus;
import com.incubyte_task.TicketBookingSystem.entity.Category;
import com.incubyte_task.TicketBookingSystem.entity.Event;
import com.incubyte_task.TicketBookingSystem.entity.Payment;
import com.incubyte_task.TicketBookingSystem.entity.PaymentMethod;
import com.incubyte_task.TicketBookingSystem.entity.PaymentStatus;
import com.incubyte_task.TicketBookingSystem.entity.Role;
import com.incubyte_task.TicketBookingSystem.entity.User;
import com.incubyte_task.TicketBookingSystem.exception.BookingAlreadyCancelledException;
import com.incubyte_task.TicketBookingSystem.exception.PaymentDeclinedException;
import com.incubyte_task.TicketBookingSystem.repository.BookingRepository;
import com.incubyte_task.TicketBookingSystem.repository.EventRepository;
import com.incubyte_task.TicketBookingSystem.repository.PaymentRepository;
import com.incubyte_task.TicketBookingSystem.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class BookingPaymentServiceTest {

	@Mock
	private EventRepository eventRepository;

	@Mock
	private BookingRepository bookingRepository;

	@Mock
	private UserRepository userRepository;

	@Mock
	private EmailService emailService;

	@Mock
	private PaymentRepository paymentRepository;

	@Mock
	private PaymentGateway paymentGateway;

	private BookingService bookingService;
	private final Clock fixedClock = Clock.fixed(Instant.parse("2026-06-01T10:00:00Z"), ZoneOffset.UTC);

	private User user;
	private Event event;

	@BeforeEach
	void setUp() {
		bookingService = new BookingService(
				eventRepository,
				bookingRepository,
				userRepository,
				new BookingMapper(),
				fixedClock,
				emailService,
				paymentRepository,
				paymentGateway
		);

		user = User.builder()
				.id(10L)
				.name("Alice")
				.email("alice@example.com")
				.passwordHash("hash")
				.role(Role.USER)
				.build();

		event = Event.builder()
				.id(1L)
				.eventCode("CON-101")
				.name("Jazz Night")
				.venue("Hall A")
				.category(Category.CONCERT)
				.eventDateTime(LocalDateTime.of(2026, 7, 1, 19, 0))
				.ticketPrice(new BigDecimal("250.00"))
				.seatsAvailable(20)
				.build();
	}

	@Test
	void bookWithPaymentChargesTotalAndSavesPaymentSuccess() {
		LocalDateTime now = LocalDateTime.now(fixedClock.withZone(ZoneOffset.UTC));
		when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(user));
		when(eventRepository.findById(1L)).thenReturn(Optional.of(event));
		when(eventRepository.reserveSeats(1L, 2, now)).thenReturn(1);
		when(bookingRepository.save(any(Booking.class))).thenAnswer(inv -> {
			Booking b = inv.getArgument(0);
			b.setId(55L);
			return b;
		});
		when(paymentGateway.charge(new BigDecimal("500.00"), "INR", PaymentMethod.CARD, "tok_success"))
				.thenReturn(new PaymentResult("TXN-AAA111BBB222", true));
		when(paymentRepository.save(any(Payment.class))).thenAnswer(inv -> inv.getArgument(0));

		BookEventRequest req = new BookEventRequest(2, new PaymentRequest(PaymentMethod.CARD, "tok_success"));
		BookingResponse res = bookingService.bookEvent(1L, req, "alice@example.com");

		verify(paymentGateway).charge(new BigDecimal("500.00"), "INR", PaymentMethod.CARD, "tok_success");
		ArgumentCaptor<Payment> paymentCaptor = ArgumentCaptor.forClass(Payment.class);
		verify(paymentRepository).save(paymentCaptor.capture());

		Payment savedPayment = paymentCaptor.getValue();
		assertThat(savedPayment.getAmount()).isEqualByComparingTo("500.00");
		assertThat(savedPayment.getCurrency()).isEqualTo("INR");
		assertThat(savedPayment.getMethod()).isEqualTo(PaymentMethod.CARD);
		assertThat(savedPayment.getStatus()).isEqualTo(PaymentStatus.SUCCESS);
		assertThat(savedPayment.getTransactionRef()).isEqualTo("TXN-AAA111BBB222");

		assertThat(res.paymentStatus()).isEqualTo(BookingPaymentStatus.PAID);
		assertThat(res.transactionRef()).isEqualTo("TXN-AAA111BBB222");
	}

	@Test
	void bookWithoutPaymentNeverCallsGatewayOrSavesPayment() {
		LocalDateTime now = LocalDateTime.now(fixedClock.withZone(ZoneOffset.UTC));
		when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(user));
		when(eventRepository.findById(1L)).thenReturn(Optional.of(event));
		when(eventRepository.reserveSeats(1L, 2, now)).thenReturn(1);
		when(bookingRepository.save(any(Booking.class))).thenAnswer(inv -> {
			Booking b = inv.getArgument(0);
			b.setId(56L);
			return b;
		});

		BookingResponse res = bookingService.bookEvent(1L, new BookEventRequest(2), "alice@example.com");

		verifyNoInteractions(paymentGateway);
		verify(paymentRepository, never()).save(any());
		assertThat(res.paymentStatus()).isEqualTo(BookingPaymentStatus.NONE);
		assertThat(res.transactionRef()).isNull();
	}

	@Test
	void bookWhenGatewayDeclinesPropagatesAndDoesNotSavePayment() {
		LocalDateTime now = LocalDateTime.now(fixedClock.withZone(ZoneOffset.UTC));
		when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(user));
		when(eventRepository.findById(1L)).thenReturn(Optional.of(event));
		when(eventRepository.reserveSeats(1L, 2, now)).thenReturn(1);
		when(bookingRepository.save(any(Booking.class))).thenAnswer(inv -> {
			Booking b = inv.getArgument(0);
			b.setId(57L);
			return b;
		});
		when(paymentGateway.charge(new BigDecimal("500.00"), "INR", PaymentMethod.CARD, "tok_declined"))
				.thenThrow(new PaymentDeclinedException("Your card was declined"));

		BookEventRequest req = new BookEventRequest(2, new PaymentRequest(PaymentMethod.CARD, "tok_declined"));
		assertThatThrownBy(() -> bookingService.bookEvent(1L, req, "alice@example.com"))
				.isInstanceOf(PaymentDeclinedException.class);

		verify(paymentRepository, never()).save(any());
	}

	@Test
	void cancelWithSuccessPaymentRefundsOnceAndMarksRefunded() {
		LocalDateTime now = LocalDateTime.now(fixedClock.withZone(ZoneOffset.UTC));
		Booking booking = Booking.builder()
				.id(77L)
				.user(user)
				.event(event)
				.tickets(2)
				.totalPrice(new BigDecimal("500.00"))
				.bookedAt(now.minusDays(1))
				.status(BookingStatus.CONFIRMED)
				.build();
		Payment payment = Payment.builder()
				.id(9L)
				.booking(booking)
				.amount(new BigDecimal("500.00"))
				.currency("INR")
				.method(PaymentMethod.UPI)
				.status(PaymentStatus.SUCCESS)
				.transactionRef("TXN-REFUND123456")
				.createdAt(now.minusDays(1))
				.build();

		when(bookingRepository.findByIdWithEventAndUser(77L)).thenReturn(Optional.of(booking));
		when(bookingRepository.markCancelled(77L, now)).thenReturn(1);
		when(paymentRepository.findByBookingId(77L)).thenReturn(Optional.of(payment));
		when(paymentGateway.refund("TXN-REFUND123456", new BigDecimal("500.00")))
				.thenReturn(new PaymentResult("TXN-REFUND123456", true));

		MyBookingResponse res = bookingService.cancelBooking(77L, "alice@example.com");

		verify(paymentGateway).refund("TXN-REFUND123456", new BigDecimal("500.00"));
		assertThat(payment.getStatus()).isEqualTo(PaymentStatus.REFUNDED);
		assertThat(payment.getRefundedAt()).isEqualTo(now);
		assertThat(res.paymentStatus()).isEqualTo(BookingPaymentStatus.REFUNDED);
		assertThat(res.transactionRef()).isEqualTo("TXN-REFUND123456");
	}

	@Test
	void cancelWithoutPaymentDoesNotCallRefund() {
		LocalDateTime now = LocalDateTime.now(fixedClock.withZone(ZoneOffset.UTC));
		Booking booking = Booking.builder()
				.id(78L)
				.user(user)
				.event(event)
				.tickets(2)
				.totalPrice(new BigDecimal("500.00"))
				.bookedAt(now.minusDays(1))
				.status(BookingStatus.CONFIRMED)
				.build();

		when(bookingRepository.findByIdWithEventAndUser(78L)).thenReturn(Optional.of(booking));
		when(bookingRepository.markCancelled(78L, now)).thenReturn(1);
		when(paymentRepository.findByBookingId(78L)).thenReturn(Optional.empty());

		MyBookingResponse res = bookingService.cancelBooking(78L, "alice@example.com");

		verifyNoInteractions(paymentGateway);
		assertThat(res.paymentStatus()).isEqualTo(BookingPaymentStatus.NONE);
	}

	@Test
	void secondCancelWhenMarkCancelledReturnsZeroDoesNotRefund() {
		LocalDateTime now = LocalDateTime.now(fixedClock.withZone(ZoneOffset.UTC));
		Booking booking = Booking.builder()
				.id(79L)
				.user(user)
				.event(event)
				.tickets(2)
				.totalPrice(new BigDecimal("500.00"))
				.bookedAt(now.minusDays(1))
				.status(BookingStatus.CONFIRMED)
				.build();

		when(bookingRepository.findByIdWithEventAndUser(79L)).thenReturn(Optional.of(booking));
		when(bookingRepository.markCancelled(79L, now)).thenReturn(0);

		assertThatThrownBy(() -> bookingService.cancelBooking(79L, "alice@example.com"))
				.isInstanceOf(BookingAlreadyCancelledException.class);

		verifyNoInteractions(paymentGateway);
		verify(eventRepository, never()).addSeats(any(), any(Integer.class));
	}
}
