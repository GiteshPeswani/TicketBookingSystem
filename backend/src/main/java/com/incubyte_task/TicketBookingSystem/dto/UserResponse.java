package com.incubyte_task.TicketBookingSystem.dto;

import com.incubyte_task.TicketBookingSystem.entity.Role;

public record UserResponse(
		Long id,
		String name,
		String email,
		Role role
) {
}
