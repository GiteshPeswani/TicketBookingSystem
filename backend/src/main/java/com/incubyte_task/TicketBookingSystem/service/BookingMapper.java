package com.incubyte_task.TicketBookingSystem.service;

import com.incubyte_task.TicketBookingSystem.dto.BookingResponse;
import com.incubyte_task.TicketBookingSystem.entity.Booking;
import org.springframework.stereotype.Component;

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
}
