package com.incubyte_task.TicketBookingSystem.service;

import com.incubyte_task.TicketBookingSystem.dto.BookEventRequest;
import com.incubyte_task.TicketBookingSystem.dto.BookingResponse;
import com.incubyte_task.TicketBookingSystem.entity.Booking;
import com.incubyte_task.TicketBookingSystem.entity.BookingStatus;
import com.incubyte_task.TicketBookingSystem.entity.Event;
import com.incubyte_task.TicketBookingSystem.entity.User;
import com.incubyte_task.TicketBookingSystem.exception.EventAlreadyStartedException;
import com.incubyte_task.TicketBookingSystem.exception.EventNotFoundException;
import com.incubyte_task.TicketBookingSystem.exception.EventSoldOutException;
import com.incubyte_task.TicketBookingSystem.exception.InsufficientSeatsException;
import com.incubyte_task.TicketBookingSystem.exception.InvalidCredentialsException;
import com.incubyte_task.TicketBookingSystem.repository.BookingRepository;
import com.incubyte_task.TicketBookingSystem.repository.EventRepository;
import com.incubyte_task.TicketBookingSystem.repository.UserRepository;
import lombok.RequiredArgsConstructor;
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

	private final EventRepository eventRepository;
	private final BookingRepository bookingRepository;
	private final UserRepository userRepository;
	private final BookingMapper bookingMapper;
	private final Clock clock;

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
		return bookingMapper.toResponse(saved);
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
