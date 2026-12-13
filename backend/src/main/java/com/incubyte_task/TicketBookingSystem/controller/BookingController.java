package com.incubyte_task.TicketBookingSystem.controller;

import com.incubyte_task.TicketBookingSystem.dto.BookEventRequest;
import com.incubyte_task.TicketBookingSystem.dto.BookingResponse;
import com.incubyte_task.TicketBookingSystem.dto.MyBookingResponse;
import com.incubyte_task.TicketBookingSystem.dto.PageResponse;
import com.incubyte_task.TicketBookingSystem.service.BookingService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
public class BookingController {

	private final BookingService bookingService;

	@PostMapping("/api/events/{id}/book")
	@ResponseStatus(HttpStatus.CREATED)
	public BookingResponse bookEvent(
			@PathVariable Long id,
			@Valid @RequestBody BookEventRequest request,
			Authentication authentication) {
		return bookingService.bookEvent(id, request, authentication.getName());
	}

	@GetMapping("/api/bookings/me")
	public ResponseEntity<PageResponse<MyBookingResponse>> getMyBookings(
			@RequestParam(defaultValue = "0") int page,
			@RequestParam(defaultValue = "10") int size,
			Authentication authentication) {
		return ResponseEntity.ok(bookingService.getMyBookings(authentication.getName(), page, size));
	}

	@PostMapping("/api/bookings/{id}/cancel")
	public ResponseEntity<MyBookingResponse> cancelBooking(
			@PathVariable Long id,
			Authentication authentication) {
		return ResponseEntity.ok(bookingService.cancelBooking(id, authentication.getName()));
	}
}
