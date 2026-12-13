package com.incubyte_task.TicketBookingSystem.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record AddSeatsRequest(
		@NotNull(message = "Seats count is required")
		@Min(value = 1, message = "Seats must be at least 1")
		Integer seats
) {
}
