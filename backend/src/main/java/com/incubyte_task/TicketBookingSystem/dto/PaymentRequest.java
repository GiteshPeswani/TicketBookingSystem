package com.incubyte_task.TicketBookingSystem.dto;

import com.fasterxml.jackson.annotation.JsonAnySetter;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.incubyte_task.TicketBookingSystem.entity.PaymentMethod;
import com.incubyte_task.TicketBookingSystem.exception.InvalidPaymentException;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

@JsonIgnoreProperties(ignoreUnknown = false)
public record PaymentRequest(
		@NotNull(message = "Payment method is required")
		PaymentMethod method,

		@NotBlank(message = "Payment token is required")
		String token
) {
	@JsonAnySetter
	public void rejectUnknownProperty(String name, Object value) {
		throw new InvalidPaymentException("Unknown payment field: " + name);
	}
}
