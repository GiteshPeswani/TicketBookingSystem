package com.incubyte_task.TicketBookingSystem.dto;

import com.incubyte_task.TicketBookingSystem.entity.BookingStatus;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record MyBookingResponse(
		Long id,
		Integer tickets,
		BigDecimal totalPrice,
		LocalDateTime bookedAt,
		BookingStatus status,
		LocalDateTime cancelledAt,
		boolean canCancel,
		EventSummaryResponse event
) {
}
