package com.incubyte_task.TicketBookingSystem.controller;

import com.incubyte_task.TicketBookingSystem.dto.AddSeatsRequest;
import com.incubyte_task.TicketBookingSystem.dto.EventRequest;
import com.incubyte_task.TicketBookingSystem.dto.EventResponse;
import com.incubyte_task.TicketBookingSystem.dto.EventSearchCriteria;
import com.incubyte_task.TicketBookingSystem.dto.PageResponse;
import com.incubyte_task.TicketBookingSystem.service.EventSearchService;
import com.incubyte_task.TicketBookingSystem.service.EventService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.time.LocalDate;

@RestController
@RequestMapping("/api/events")
@RequiredArgsConstructor
@Tag(name = "Events", description = "Event listing, search, and admin management")
public class EventController {

	private final EventService eventService;
	private final EventSearchService eventSearchService;

	@Operation(summary = "List upcoming events")
	@ApiResponse(responseCode = "200", description = "Upcoming events retrieved")
	@GetMapping
	public ResponseEntity<PageResponse<EventResponse>> listUpcomingEvents(
			@RequestParam(defaultValue = "0") int page,
			@RequestParam(defaultValue = "10") int size) {
		return ResponseEntity.ok(eventSearchService.listUpcoming(page, size));
	}

	@Operation(summary = "Search upcoming events with optional filters")
	@ApiResponses({
			@ApiResponse(responseCode = "200", description = "Matching events retrieved"),
			@ApiResponse(responseCode = "400", description = "Invalid search criteria")
	})
	@GetMapping("/search")
	public ResponseEntity<PageResponse<EventResponse>> searchUpcomingEvents(
			@RequestParam(required = false) String name,
			@RequestParam(required = false) String venue,
			@RequestParam(required = false) String category,
			@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dateFrom,
			@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dateTo,
			@RequestParam(required = false) BigDecimal minPrice,
			@RequestParam(required = false) BigDecimal maxPrice,
			@RequestParam(required = false) Integer page,
			@RequestParam(required = false) Integer size) {
		EventSearchCriteria criteria = new EventSearchCriteria(
				name, venue, category, dateFrom, dateTo, minPrice, maxPrice, page, size);
		return ResponseEntity.ok(eventSearchService.searchUpcoming(criteria));
	}

	@Operation(summary = "Create a new event (ADMIN)")
	@ApiResponses({
			@ApiResponse(responseCode = "201", description = "Event created"),
			@ApiResponse(responseCode = "400", description = "Validation error"),
			@ApiResponse(responseCode = "403", description = "Admin role required"),
			@ApiResponse(responseCode = "409", description = "Duplicate event code")
	})
	@PostMapping
	@PreAuthorize("hasRole('ADMIN')")
	@ResponseStatus(HttpStatus.CREATED)
	public EventResponse createEvent(@Valid @RequestBody EventRequest request) {
		return eventService.createEvent(request);
	}

	@Operation(summary = "Update an existing event (ADMIN)")
	@ApiResponses({
			@ApiResponse(responseCode = "200", description = "Event updated"),
			@ApiResponse(responseCode = "400", description = "Validation error"),
			@ApiResponse(responseCode = "403", description = "Admin role required"),
			@ApiResponse(responseCode = "404", description = "Event not found"),
			@ApiResponse(responseCode = "409", description = "Duplicate event code")
	})
	@PutMapping("/{id}")
	@PreAuthorize("hasRole('ADMIN')")
	public ResponseEntity<EventResponse> updateEvent(
			@PathVariable Long id,
			@Valid @RequestBody EventRequest request) {
		return ResponseEntity.ok(eventService.updateEvent(id, request));
	}

	@Operation(summary = "Delete an event with no bookings (ADMIN)")
	@ApiResponses({
			@ApiResponse(responseCode = "204", description = "Event deleted"),
			@ApiResponse(responseCode = "403", description = "Admin role required"),
			@ApiResponse(responseCode = "404", description = "Event not found"),
			@ApiResponse(responseCode = "409", description = "Event has bookings")
	})
	@DeleteMapping("/{id}")
	@PreAuthorize("hasRole('ADMIN')")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void deleteEvent(@PathVariable Long id) {
		eventService.deleteEvent(id);
	}

	@Operation(summary = "Add seats to an event (ADMIN)")
	@ApiResponses({
			@ApiResponse(responseCode = "200", description = "Seats added"),
			@ApiResponse(responseCode = "400", description = "Invalid seat count"),
			@ApiResponse(responseCode = "403", description = "Admin role required"),
			@ApiResponse(responseCode = "404", description = "Event not found")
	})
	@PostMapping("/{id}/add-seats")
	@PreAuthorize("hasRole('ADMIN')")
	public ResponseEntity<EventResponse> addSeats(
			@PathVariable Long id,
			@Valid @RequestBody AddSeatsRequest request) {
		return ResponseEntity.ok(eventService.addSeats(id, request));
	}
}
