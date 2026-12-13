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
		EventSummaryResponse event,
		BookingPaymentStatus paymentStatus,
		String transactionRef
) {
	public MyBookingResponse(
			Long id,
			Integer tickets,
			BigDecimal totalPrice,
			LocalDateTime bookedAt,
			BookingStatus status,
			LocalDateTime cancelledAt,
			boolean canCancel,
			EventSummaryResponse event) {
		this(id, tickets, totalPrice, bookedAt, status, cancelledAt, canCancel, event, BookingPaymentStatus.NONE, null);
	}
}
