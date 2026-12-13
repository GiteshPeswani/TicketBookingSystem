package com.incubyte_task.TicketBookingSystem.service;

import com.incubyte_task.TicketBookingSystem.dto.BookEventRequest;
import com.incubyte_task.TicketBookingSystem.dto.BookingResponse;
import com.incubyte_task.TicketBookingSystem.dto.MyBookingResponse;
import com.incubyte_task.TicketBookingSystem.dto.PageResponse;
import com.incubyte_task.TicketBookingSystem.entity.Booking;
import com.incubyte_task.TicketBookingSystem.entity.BookingStatus;
import com.incubyte_task.TicketBookingSystem.entity.Event;
import com.incubyte_task.TicketBookingSystem.entity.Payment;
import com.incubyte_task.TicketBookingSystem.entity.PaymentStatus;
import com.incubyte_task.TicketBookingSystem.entity.User;
import com.incubyte_task.TicketBookingSystem.exception.BookingAccessDeniedException;
import com.incubyte_task.TicketBookingSystem.exception.BookingAlreadyCancelledException;
import com.incubyte_task.TicketBookingSystem.exception.BookingNotFoundException;
import com.incubyte_task.TicketBookingSystem.exception.EventAlreadyStartedException;
import com.incubyte_task.TicketBookingSystem.exception.EventNotFoundException;
import com.incubyte_task.TicketBookingSystem.exception.EventSoldOutException;
import com.incubyte_task.TicketBookingSystem.exception.InsufficientSeatsException;
import com.incubyte_task.TicketBookingSystem.exception.InvalidCredentialsException;
import com.incubyte_task.TicketBookingSystem.exception.InvalidSearchCriteriaException;
import com.incubyte_task.TicketBookingSystem.repository.BookingRepository;
import com.incubyte_task.TicketBookingSystem.repository.EventRepository;
import com.incubyte_task.TicketBookingSystem.repository.PaymentRepository;
import com.incubyte_task.TicketBookingSystem.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class BookingService {

	private static final int MAX_PAGE_SIZE = 50;

	private final EventRepository eventRepository;
	private final BookingRepository bookingRepository;
	private final UserRepository userRepository;
	private final BookingMapper bookingMapper;
	private final Clock clock;
	private final EmailService emailService;
	private final PaymentRepository paymentRepository;
	private final PaymentGateway paymentGateway;

	public BookingService(
			EventRepository eventRepository,
			BookingRepository bookingRepository,
			UserRepository userRepository,
			BookingMapper bookingMapper,
			Clock clock,
			EmailService emailService) {
		this(eventRepository, bookingRepository, userRepository, bookingMapper, clock, emailService, null, null);
	}

	@Autowired
	public BookingService(
			EventRepository eventRepository,
			BookingRepository bookingRepository,
			UserRepository userRepository,
			BookingMapper bookingMapper,
			Clock clock,
			EmailService emailService,
			PaymentRepository paymentRepository,
			PaymentGateway paymentGateway) {
		this.eventRepository = eventRepository;
		this.bookingRepository = bookingRepository;
		this.userRepository = userRepository;
		this.bookingMapper = bookingMapper;
		this.clock = clock;
		this.emailService = emailService;
		this.paymentRepository = paymentRepository;
		this.paymentGateway = paymentGateway;
	}

	@Transactional
	public BookingResponse bookEvent(Long eventId, BookEventRequest request, String userEmail) {
		User user = userRepository.findByEmail(userEmail)
				.orElseThrow(() -> new InvalidCredentialsException("Authenticated user not found"));

		LocalDateTime now = LocalDateTime.now(clock.withZone(ZoneOffset.UTC));
		Event event = eventRepository.findById(eventId)
				.orElseThrow(() -> new EventNotFoundException("Event not found with id: " + eventId));

		BigDecimal unitPrice = event.getTicketPrice();
		int updated = eventRepository.reserveSeats(eventId, request.tickets(), now);
		if (updated == 0) {
			throw resolveReservationFailure(eventId, now);
		}

		BigDecimal totalPrice = unitPrice
				.multiply(BigDecimal.valueOf(request.tickets()))
				.setScale(2, RoundingMode.HALF_UP);

		Booking booking = Booking.builder()
				.user(user)
				.event(event)
				.tickets(request.tickets())
				.totalPrice(totalPrice)
				.bookedAt(now)
				.status(BookingStatus.CONFIRMED)
				.build();

		Booking saved = bookingRepository.save(booking);
		Payment savedPayment = null;
		if (request.payment() != null) {
			PaymentResult result = paymentGateway.charge(
					totalPrice,
					"INR",
					request.payment().method(),
					request.payment().token()
			);
			savedPayment = paymentRepository.save(Payment.builder()
					.booking(saved)
					.amount(totalPrice)
					.currency("INR")
					.method(request.payment().method())
					.status(PaymentStatus.SUCCESS)
					.transactionRef(result.transactionRef())
					.createdAt(now)
					.build());
		}
		if (savedPayment != null) {
			emailService.sendBookingConfirmationEmail(user.getEmail(), saved, savedPayment);
		} else {
			emailService.sendBookingConfirmationEmail(user.getEmail(), saved);
		}
		return bookingMapper.toResponse(saved, savedPayment);
	}

	@Transactional(readOnly = true)
	public PageResponse<MyBookingResponse> getMyBookings(String userEmail, int page, int size) {
		if (page < 0) {
			throw new InvalidSearchCriteriaException("page must be >= 0");
		}
		if (size < 1) {
			throw new InvalidSearchCriteriaException("size must be >= 1");
		}
		int clampedSize = Math.min(size, MAX_PAGE_SIZE);
		LocalDateTime now = LocalDateTime.now(clock.withZone(ZoneOffset.UTC));
		Page<Booking> results = bookingRepository.findByUserEmailWithEvent(
				userEmail, PageRequest.of(page, clampedSize));

		Map<Long, Payment> paymentsByBookingId = Map.of();
		if (paymentRepository != null && !results.isEmpty()) {
			List<Long> bookingIds = results.getContent().stream().map(Booking::getId).toList();
			paymentsByBookingId = paymentRepository.findByBookingIdIn(bookingIds).stream()
					.collect(Collectors.toMap(p -> p.getBooking().getId(), Function.identity()));
		}
		final Map<Long, Payment> paymentLookup = paymentsByBookingId;
		return PageResponse.from(results, b -> bookingMapper.toMyBookingResponse(b, now, paymentLookup.get(b.getId())));
	}

	@Transactional
	public MyBookingResponse cancelBooking(Long bookingId, String userEmail) {
		LocalDateTime now = LocalDateTime.now(clock.withZone(ZoneOffset.UTC));
		Booking booking = bookingRepository.findByIdWithEventAndUser(bookingId)
				.orElseThrow(() -> new BookingNotFoundException("Booking not found with id: " + bookingId));

		if (!booking.getUser().getEmail().equalsIgnoreCase(userEmail)) {
			throw new BookingAccessDeniedException("You can only cancel your own bookings");
		}
		if (booking.getStatus() == BookingStatus.CANCELLED) {
			throw new BookingAlreadyCancelledException("Booking is already cancelled");
		}
		if (!booking.getEvent().getEventDateTime().isAfter(now)) {
			throw new EventAlreadyStartedException("Event has already started");
		}

		int updated = bookingRepository.markCancelled(bookingId, now);
		if (updated == 0) {
			throw new BookingAlreadyCancelledException("Booking is already cancelled");
		}
		eventRepository.addSeats(booking.getEvent().getId(), booking.getTickets());

		Payment updatedPayment = null;
		if (paymentRepository != null) {
			Optional<Payment> paymentOpt = paymentRepository.findByBookingId(bookingId);
			if (paymentOpt.isPresent()) {
				Payment payment = paymentOpt.get();
				if (payment.getStatus() == PaymentStatus.SUCCESS) {
					paymentGateway.refund(payment.getTransactionRef(), payment.getAmount());
					payment.setStatus(PaymentStatus.REFUNDED);
					payment.setRefundedAt(now);
					paymentRepository.save(payment);
				}
				updatedPayment = payment;
			}
		}

		Booking cancelled = bookingRepository.findByIdWithEventAndUser(bookingId)
				.orElseThrow(() -> new BookingNotFoundException("Booking not found with id: " + bookingId));
		return bookingMapper.toMyBookingResponse(cancelled, now, updatedPayment);
	}

	private RuntimeException resolveReservationFailure(Long eventId, LocalDateTime now) {
		Event latest = eventRepository.findById(eventId)
				.orElseThrow(() -> new EventNotFoundException("Event not found with id: " + eventId));
		if (!latest.getEventDateTime().isAfter(now)) {
			return new EventAlreadyStartedException("Event has already started");
		}
		if (latest.getSeatsAvailable() == 0) {
			return new EventSoldOutException("Event is sold out");
		}
		return new InsufficientSeatsException(
				"Only " + latest.getSeatsAvailable() + " seats available");
	}
}
