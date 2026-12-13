package com.incubyte_task.TicketBookingSystem.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record BookEventRequest(
		@NotNull(message = "Tickets count is required")
		@Min(value = 1, message = "Tickets must be at least 1")
		Integer tickets
) {
}
