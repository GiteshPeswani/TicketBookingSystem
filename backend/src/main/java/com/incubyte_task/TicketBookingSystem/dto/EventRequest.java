package com.incubyte_task.TicketBookingSystem.dto;

import com.incubyte_task.TicketBookingSystem.entity.Category;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record EventRequest(
		@NotBlank(message = "Event code is required")
		@Size(max = 50, message = "Event code must be at most 50 characters")
		String eventCode,

		@NotBlank(message = "Name is required")
		String name,

		@NotBlank(message = "Venue is required")
		String venue,

		@NotNull(message = "Category is required")
		Category category,

		@NotNull(message = "Date and time is required")
		LocalDateTime dateTime,

		@NotNull(message = "Ticket price is required")
		@DecimalMin(value = "0.00", message = "Ticket price must be >= 0")
		@Digits(integer = 8, fraction = 2, message = "Ticket price must have at most 2 decimal places")
		BigDecimal ticketPrice,

		@NotNull(message = "Seats available is required")
		@Min(value = 0, message = "Seats available must be >= 0")
		Integer seatsAvailable
) {
}
