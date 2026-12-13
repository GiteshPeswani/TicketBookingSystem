package com.incubyte_task.TicketBookingSystem.controller;

import com.incubyte_task.TicketBookingSystem.dto.BookEventRequest;
import com.incubyte_task.TicketBookingSystem.dto.BookingResponse;
import com.incubyte_task.TicketBookingSystem.dto.MyBookingResponse;
import com.incubyte_task.TicketBookingSystem.dto.PageResponse;
import com.incubyte_task.TicketBookingSystem.service.BookingService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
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
@Tag(name = "Bookings", description = "Ticket booking and cancellation")
public class BookingController {

	private final BookingService bookingService;

	@Operation(summary = "Book tickets for an upcoming event")
	@ApiResponses({
			@ApiResponse(responseCode = "201", description = "Booking confirmed"),
			@ApiResponse(responseCode = "400", description = "Invalid ticket count or payment payload"),
			@ApiResponse(responseCode = "402", description = "Payment declined"),
			@ApiResponse(responseCode = "404", description = "Event not found"),
			@ApiResponse(responseCode = "409", description = "Sold out, insufficient seats, or started")
	})
	@PostMapping("/api/events/{id}/book")
	@ResponseStatus(HttpStatus.CREATED)
	public BookingResponse bookEvent(
			@PathVariable Long id,
			@Valid @RequestBody BookEventRequest request,
			Authentication authentication) {
		return bookingService.bookEvent(id, request, authentication.getName());
	}

	@Operation(summary = "List authenticated user's bookings")
	@ApiResponses({
			@ApiResponse(responseCode = "200", description = "Bookings retrieved"),
			@ApiResponse(responseCode = "400", description = "Invalid pagination parameters")
	})
	@GetMapping("/api/bookings/me")
	public ResponseEntity<PageResponse<MyBookingResponse>> getMyBookings(
			@RequestParam(defaultValue = "0") int page,
			@RequestParam(defaultValue = "10") int size,
			Authentication authentication) {
		return ResponseEntity.ok(bookingService.getMyBookings(authentication.getName(), page, size));
	}

	@Operation(summary = "Cancel a confirmed booking owned by the authenticated user")
	@ApiResponses({
			@ApiResponse(responseCode = "200", description = "Booking cancelled"),
			@ApiResponse(responseCode = "403", description = "Not booking owner"),
			@ApiResponse(responseCode = "404", description = "Booking not found"),
			@ApiResponse(responseCode = "409", description = "Already cancelled or event started")
	})
	@PostMapping("/api/bookings/{id}/cancel")
	public ResponseEntity<MyBookingResponse> cancelBooking(
			@PathVariable Long id,
			Authentication authentication) {
		return ResponseEntity.ok(bookingService.cancelBooking(id, authentication.getName()));
	}
}
