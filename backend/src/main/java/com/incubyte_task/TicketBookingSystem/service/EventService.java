package com.incubyte_task.TicketBookingSystem.service;

import com.incubyte_task.TicketBookingSystem.dto.AddSeatsRequest;
import com.incubyte_task.TicketBookingSystem.dto.EventRequest;
import com.incubyte_task.TicketBookingSystem.dto.EventResponse;
import com.incubyte_task.TicketBookingSystem.entity.Event;
import com.incubyte_task.TicketBookingSystem.exception.DuplicateEventCodeException;
import com.incubyte_task.TicketBookingSystem.exception.EventHasBookingsException;
import com.incubyte_task.TicketBookingSystem.exception.EventNotFoundException;
import com.incubyte_task.TicketBookingSystem.exception.InvalidTicketCountException;
import com.incubyte_task.TicketBookingSystem.repository.BookingRepository;
import com.incubyte_task.TicketBookingSystem.repository.EventRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;

@Service
@RequiredArgsConstructor
public class EventService {

	private final EventRepository eventRepository;
	private final BookingRepository bookingRepository;
	private final EventMapper eventMapper;

	public EventResponse createEvent(EventRequest request) {
		String code = normalizeCode(request.eventCode());
		if (eventRepository.existsByEventCode(code)) {
			throw new DuplicateEventCodeException(duplicateMessage(code));
		}
		Event event = eventMapper.toEntity(request, code);
		return saveWithDuplicateCheck(event, code);
	}

	public EventResponse updateEvent(Long id, EventRequest request) {
		Event existing = eventRepository.findById(id)
				.orElseThrow(() -> new EventNotFoundException("Event not found with id: " + id));
		String code = normalizeCode(request.eventCode());
		if (eventRepository.existsByEventCodeAndIdNot(code, id)) {
			throw new DuplicateEventCodeException(duplicateMessage(code));
		}
		eventMapper.updateEntity(existing, request, code);
		return saveWithDuplicateCheck(existing, code);
	}

	public void deleteEvent(Long id) {
		Event existing = eventRepository.findById(id)
				.orElseThrow(() -> new EventNotFoundException("Event not found with id: " + id));
		if (bookingRepository.existsByEventId(id)) {
			throw new EventHasBookingsException("Event has bookings and cannot be deleted");
		}
		eventRepository.delete(existing);
	}

	@Transactional
	public EventResponse addSeats(Long id, AddSeatsRequest request) {
		Event existing = eventRepository.findById(id)
				.orElseThrow(() -> new EventNotFoundException("Event not found with id: " + id));
		if ((long) existing.getSeatsAvailable() + request.seats() > Integer.MAX_VALUE) {
			throw new InvalidTicketCountException("Total seats cannot exceed maximum integer limit");
		}
		eventRepository.addSeats(id, request.seats());
		Event updated = eventRepository.findById(id)
				.orElseThrow(() -> new EventNotFoundException("Event not found with id: " + id));
		return eventMapper.toResponse(updated);
	}

	private EventResponse saveWithDuplicateCheck(Event event, String code) {
		try {
			Event saved = eventRepository.save(event);
			return eventMapper.toResponse(saved);
		} catch (DataIntegrityViolationException ex) {
			throw new DuplicateEventCodeException(duplicateMessage(code));
		}
	}

	private String normalizeCode(String eventCode) {
		return eventCode.trim().toUpperCase(Locale.ROOT);
	}

	private String duplicateMessage(String code) {
		return "Event code " + code + " already exists";
	}
}
