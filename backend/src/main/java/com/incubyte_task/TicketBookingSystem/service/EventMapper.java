package com.incubyte_task.TicketBookingSystem.service;

import com.incubyte_task.TicketBookingSystem.dto.EventRequest;
import com.incubyte_task.TicketBookingSystem.dto.EventResponse;
import com.incubyte_task.TicketBookingSystem.entity.Event;
import org.springframework.stereotype.Component;

@Component
public class EventMapper {

	public Event toEntity(EventRequest request, String normalizedCode) {
		return Event.builder()
				.eventCode(normalizedCode)
				.name(request.name().trim())
				.venue(request.venue().trim())
				.category(request.category())
				.eventDateTime(request.dateTime())
				.ticketPrice(request.ticketPrice())
				.seatsAvailable(request.seatsAvailable())
				.build();
	}

	public void updateEntity(Event event, EventRequest request, String normalizedCode) {
		event.setEventCode(normalizedCode);
		event.setName(request.name().trim());
		event.setVenue(request.venue().trim());
		event.setCategory(request.category());
		event.setEventDateTime(request.dateTime());
		event.setTicketPrice(request.ticketPrice());
		event.setSeatsAvailable(request.seatsAvailable());
	}

	public EventResponse toResponse(Event event) {
		return new EventResponse(
				event.getId(),
				event.getEventCode(),
				event.getName(),
				event.getVenue(),
				event.getCategory(),
				event.getEventDateTime(),
				event.getTicketPrice(),
				event.getSeatsAvailable()
		);
	}
}
