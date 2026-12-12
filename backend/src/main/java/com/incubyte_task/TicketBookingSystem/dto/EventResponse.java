package com.incubyte_task.TicketBookingSystem.dto;

import com.incubyte_task.TicketBookingSystem.entity.Category;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record EventResponse(
		Long id,
		String eventCode,
		String name,
		String venue,
		Category category,
		LocalDateTime dateTime,
		BigDecimal ticketPrice,
		Integer seatsAvailable
) {
}
