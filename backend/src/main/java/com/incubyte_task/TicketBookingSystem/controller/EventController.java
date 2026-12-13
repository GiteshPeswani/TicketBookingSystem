package com.incubyte_task.TicketBookingSystem.controller;

import com.incubyte_task.TicketBookingSystem.dto.AddSeatsRequest;
import com.incubyte_task.TicketBookingSystem.dto.EventRequest;
import com.incubyte_task.TicketBookingSystem.dto.EventResponse;
import com.incubyte_task.TicketBookingSystem.dto.EventSearchCriteria;
import com.incubyte_task.TicketBookingSystem.dto.PageResponse;
import com.incubyte_task.TicketBookingSystem.service.EventSearchService;
import com.incubyte_task.TicketBookingSystem.service.EventService;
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
public class EventController {

	private final EventService eventService;
	private final EventSearchService eventSearchService;

	@GetMapping
	public ResponseEntity<PageResponse<EventResponse>> listUpcomingEvents(
			@RequestParam(defaultValue = "0") int page,
			@RequestParam(defaultValue = "10") int size) {
		return ResponseEntity.ok(eventSearchService.listUpcoming(page, size));
	}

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

	@PostMapping
	@PreAuthorize("hasRole('ADMIN')")
	@ResponseStatus(HttpStatus.CREATED)
	public EventResponse createEvent(@Valid @RequestBody EventRequest request) {
		return eventService.createEvent(request);
	}

	@PutMapping("/{id}")
	@PreAuthorize("hasRole('ADMIN')")
	public ResponseEntity<EventResponse> updateEvent(
			@PathVariable Long id,
			@Valid @RequestBody EventRequest request) {
		return ResponseEntity.ok(eventService.updateEvent(id, request));
	}

	@DeleteMapping("/{id}")
	@PreAuthorize("hasRole('ADMIN')")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void deleteEvent(@PathVariable Long id) {
		eventService.deleteEvent(id);
	}

	@PostMapping("/{id}/add-seats")
	@PreAuthorize("hasRole('ADMIN')")
	public ResponseEntity<EventResponse> addSeats(
			@PathVariable Long id,
			@Valid @RequestBody AddSeatsRequest request) {
		return ResponseEntity.ok(eventService.addSeats(id, request));
	}
}
