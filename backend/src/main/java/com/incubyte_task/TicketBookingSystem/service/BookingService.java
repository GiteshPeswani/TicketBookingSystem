package com.incubyte_task.TicketBookingSystem.service;

import com.incubyte_task.TicketBookingSystem.dto.BookEventRequest;
import com.incubyte_task.TicketBookingSystem.dto.BookingResponse;
import com.incubyte_task.TicketBookingSystem.dto.MyBookingResponse;
import com.incubyte_task.TicketBookingSystem.dto.PageResponse;
import com.incubyte_task.TicketBookingSystem.entity.Booking;
import com.incubyte_task.TicketBookingSystem.entity.BookingStatus;
import com.incubyte_task.TicketBookingSystem.entity.Event;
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
import com.incubyte_task.TicketBookingSystem.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.LocalDateTime;
import java.time.ZoneOffset;

@Service
@RequiredArgsConstructor
public class BookingService {

	private static final int MAX_PAGE_SIZE = 50;

	private final EventRepository eventRepository;
	private final BookingRepository bookingRepository;
	private final UserRepository userRepository;
	private final BookingMapper bookingMapper;
	private final Clock clock;
	private final EmailService emailService;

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
		emailService.sendBookingConfirmationEmail(user.getEmail(), saved);
		return bookingMapper.toResponse(saved);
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
		return PageResponse.from(results, b -> bookingMapper.toMyBookingResponse(b, now));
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

		Booking cancelled = bookingRepository.findByIdWithEventAndUser(bookingId)
				.orElseThrow(() -> new BookingNotFoundException("Booking not found with id: " + bookingId));
		return bookingMapper.toMyBookingResponse(cancelled, now);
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
