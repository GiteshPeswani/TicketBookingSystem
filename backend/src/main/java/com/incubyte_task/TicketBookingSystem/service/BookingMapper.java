package com.incubyte_task.TicketBookingSystem.service;

import com.incubyte_task.TicketBookingSystem.dto.BookingResponse;
import com.incubyte_task.TicketBookingSystem.dto.EventSummaryResponse;
import com.incubyte_task.TicketBookingSystem.dto.MyBookingResponse;
import com.incubyte_task.TicketBookingSystem.entity.Booking;
import com.incubyte_task.TicketBookingSystem.entity.BookingStatus;
import com.incubyte_task.TicketBookingSystem.entity.Event;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;

@Component
public class BookingMapper {

	public BookingResponse toResponse(Booking booking) {
		return new BookingResponse(
				booking.getId(),
				booking.getEvent().getId(),
				booking.getEvent().getName(),
				booking.getTickets(),
				booking.getTotalPrice(),
				booking.getBookedAt(),
				booking.getStatus()
		);
	}

	public MyBookingResponse toMyBookingResponse(Booking booking, LocalDateTime nowUtc) {
		Event event = booking.getEvent();
		boolean canCancel = booking.getStatus() == BookingStatus.CONFIRMED
				&& event.getEventDateTime().isAfter(nowUtc);
		EventSummaryResponse eventSummary = new EventSummaryResponse(
				event.getId(),
				event.getEventCode(),
				event.getName(),
				event.getVenue(),
				event.getCategory(),
				event.getEventDateTime()
		);
		return new MyBookingResponse(
				booking.getId(),
				booking.getTickets(),
				booking.getTotalPrice(),
				booking.getBookedAt(),
				booking.getStatus(),
				booking.getCancelledAt(),
				canCancel,
				eventSummary
		);
	}
}
