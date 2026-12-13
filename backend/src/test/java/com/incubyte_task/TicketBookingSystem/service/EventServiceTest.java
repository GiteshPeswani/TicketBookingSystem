package com.incubyte_task.TicketBookingSystem.service;

import com.incubyte_task.TicketBookingSystem.dto.EventRequest;
import com.incubyte_task.TicketBookingSystem.dto.EventResponse;
import com.incubyte_task.TicketBookingSystem.entity.Category;
import com.incubyte_task.TicketBookingSystem.entity.Event;
import com.incubyte_task.TicketBookingSystem.exception.DuplicateEventCodeException;
import com.incubyte_task.TicketBookingSystem.exception.EventHasBookingsException;
import com.incubyte_task.TicketBookingSystem.exception.EventNotFoundException;
import com.incubyte_task.TicketBookingSystem.repository.BookingRepository;
import com.incubyte_task.TicketBookingSystem.repository.EventRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class EventServiceTest {

	@Mock
	private EventRepository eventRepository;

	@Mock
	private BookingRepository bookingRepository;

	@Spy
	private EventMapper eventMapper = new EventMapper();

	@InjectMocks
	private EventService eventService;

	private static final LocalDateTime EVENT_TIME = LocalDateTime.of(2027, 5, 10, 18, 0);

	@Test
	void createEvent_savesEventWithUppercaseTrimmedCode() {
		EventRequest request = new EventRequest(
				"  con-001  ", "Rock Night", "Main Arena",
				Category.CONCERT, EVENT_TIME, new BigDecimal("75.50"), 200);

		when(eventRepository.existsByEventCode("CON-001")).thenReturn(false);
		when(eventRepository.save(any(Event.class))).thenAnswer(inv -> {
			Event e = inv.getArgument(0);
			e.setId(1L);
			return e;
		});

		EventResponse response = eventService.createEvent(request);

		ArgumentCaptor<Event> captor = ArgumentCaptor.forClass(Event.class);
		verify(eventRepository).save(captor.capture());
		assertThat(captor.getValue().getEventCode()).isEqualTo("CON-001");
		assertThat(response.id()).isEqualTo(1L);
		assertThat(response.eventCode()).isEqualTo("CON-001");
	}

	@Test
	void createEvent_withExistingCode_throwsDuplicateEventCodeExceptionAndDoesNotSave() {
		EventRequest request = new EventRequest(
				"con-001", "Rock Night", "Main Arena",
				Category.CONCERT, EVENT_TIME, new BigDecimal("75.50"), 200);

		when(eventRepository.existsByEventCode("CON-001")).thenReturn(true);

		assertThatThrownBy(() -> eventService.createEvent(request))
				.isInstanceOf(DuplicateEventCodeException.class)
				.hasMessage("Event code CON-001 already exists");

		verify(eventRepository, never()).save(any());
	}

	@Test
	void updateEvent_changesFieldsAndKeepsOwnCode() {
		Event existing = Event.builder()
				.id(5L)
				.eventCode("CON-001")
				.name("Old Name")
				.venue("Old Venue")
				.category(Category.CONCERT)
				.eventDateTime(EVENT_TIME)
				.ticketPrice(new BigDecimal("50.00"))
				.seatsAvailable(100)
				.createdAt(LocalDateTime.now(ZoneOffset.UTC))
				.updatedAt(LocalDateTime.now(ZoneOffset.UTC))
				.build();

		EventRequest request = new EventRequest(
				" con-001 ", "New Name", "New Venue",
				Category.CONFERENCE, EVENT_TIME.plusDays(1), new BigDecimal("99.99"), 150);

		when(eventRepository.findById(5L)).thenReturn(Optional.of(existing));
		when(eventRepository.existsByEventCodeAndIdNot("CON-001", 5L)).thenReturn(false);
		when(eventRepository.save(any(Event.class))).thenAnswer(inv -> inv.getArgument(0));

		EventResponse response = eventService.updateEvent(5L, request);

		assertThat(response.eventCode()).isEqualTo("CON-001");
		assertThat(response.name()).isEqualTo("New Name");
		assertThat(response.venue()).isEqualTo("New Venue");
		assertThat(response.category()).isEqualTo(Category.CONFERENCE);
		assertThat(response.ticketPrice()).isEqualByComparingTo("99.99");
		assertThat(response.seatsAvailable()).isEqualTo(150);
	}

	@Test
	void updateEvent_toAnotherEventsCode_throwsDuplicateEventCodeException() {
		Event existing = Event.builder()
				.id(5L)
				.eventCode("CON-001")
				.name("Old Name")
				.venue("Old Venue")
				.category(Category.CONCERT)
				.eventDateTime(EVENT_TIME)
				.ticketPrice(new BigDecimal("50.00"))
				.seatsAvailable(100)
				.build();

		EventRequest request = new EventRequest(
				"con-002", "New Name", "New Venue",
				Category.CONCERT, EVENT_TIME, new BigDecimal("50.00"), 100);

		when(eventRepository.findById(5L)).thenReturn(Optional.of(existing));
		when(eventRepository.existsByEventCodeAndIdNot("CON-002", 5L)).thenReturn(true);

		assertThatThrownBy(() -> eventService.updateEvent(5L, request))
				.isInstanceOf(DuplicateEventCodeException.class)
				.hasMessage("Event code CON-002 already exists");

		verify(eventRepository, never()).save(any());
	}

	@Test
	void updateEvent_unknownId_throwsEventNotFoundException() {
		EventRequest request = new EventRequest(
				"CON-001", "Name", "Venue",
				Category.CONCERT, EVENT_TIME, new BigDecimal("50.00"), 100);

		when(eventRepository.findById(999L)).thenReturn(Optional.empty());

		assertThatThrownBy(() -> eventService.updateEvent(999L, request))
				.isInstanceOf(EventNotFoundException.class);
	}

	@Test
	void deleteEvent_unknownId_throwsEventNotFoundException() {
		when(eventRepository.findById(999L)).thenReturn(Optional.empty());

		assertThatThrownBy(() -> eventService.deleteEvent(999L))
				.isInstanceOf(EventNotFoundException.class);

		verify(eventRepository, never()).delete(any(Event.class));
	}

	@Test
	void deleteEvent_withBookings_throwsEventHasBookingsException() {
		Event existing = Event.builder().id(5L).eventCode("CON-001").build();
		when(eventRepository.findById(5L)).thenReturn(Optional.of(existing));
		when(bookingRepository.existsByEventId(5L)).thenReturn(true);

		assertThatThrownBy(() -> eventService.deleteEvent(5L))
				.isInstanceOf(EventHasBookingsException.class)
				.hasMessage("Event has bookings and cannot be deleted");

		verify(eventRepository, never()).delete(any(Event.class));
	}
}
