package com.incubyte_task.TicketBookingSystem.controller;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/test")
class TestProtectedController {

	@GetMapping("/protected")
	Map<String, String> protectedEndpoint() {
		return Map.of("status", "ok");
	}

	@PreAuthorize("hasRole('ADMIN')")
	@GetMapping("/admin")
	Map<String, String> adminEndpoint() {
		return Map.of("status", "admin-ok");
	}

	@GetMapping("/boom")
	Map<String, String> boomEndpoint() {
		throw new RuntimeException("sensitive internal db error");
	}
}
