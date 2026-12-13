package com.incubyte_task.TicketBookingSystem.dto;

import com.incubyte_task.TicketBookingSystem.entity.Category;

import java.time.LocalDateTime;

public record EventSummaryResponse(
		Long id,
		String eventCode,
		String name,
		String venue,
		Category category,
		LocalDateTime dateTime
) {
}
