package com.incubyte_task.TicketBookingSystem.dto;

public record AuthResponse(
		String token,
		String tokenType,
		long expiresIn,
		UserResponse user
) {
}
