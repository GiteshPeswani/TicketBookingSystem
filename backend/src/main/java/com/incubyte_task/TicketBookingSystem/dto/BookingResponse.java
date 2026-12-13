package com.incubyte_task.TicketBookingSystem.dto;

import com.incubyte_task.TicketBookingSystem.entity.BookingStatus;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record BookingResponse(
		Long id,
		Long eventId,
		String eventName,
		Integer tickets,
		BigDecimal totalPrice,
		LocalDateTime bookedAt,
		BookingStatus status
) {
}
