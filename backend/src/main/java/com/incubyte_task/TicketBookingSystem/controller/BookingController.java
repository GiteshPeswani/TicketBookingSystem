package com.incubyte_task.TicketBookingSystem.controller;

import com.incubyte_task.TicketBookingSystem.dto.BookEventRequest;
import com.incubyte_task.TicketBookingSystem.dto.BookingResponse;
import com.incubyte_task.TicketBookingSystem.service.BookingService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/events")
@RequiredArgsConstructor
public class BookingController {

	private final BookingService bookingService;

	@PostMapping("/{id}/book")
	@ResponseStatus(HttpStatus.CREATED)
	public BookingResponse bookEvent(
			@PathVariable Long id,
			@Valid @RequestBody BookEventRequest request,
			Authentication authentication) {
		return bookingService.bookEvent(id, request, authentication.getName());
	}
}
