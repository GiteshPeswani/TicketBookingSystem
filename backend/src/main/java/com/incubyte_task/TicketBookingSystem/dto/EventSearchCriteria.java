package com.incubyte_task.TicketBookingSystem.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

public record EventSearchCriteria(
		String name,
		String venue,
		String category,
		LocalDate dateFrom,
		LocalDate dateTo,
		BigDecimal minPrice,
		BigDecimal maxPrice,
		Integer page,
		Integer size
) {
}
