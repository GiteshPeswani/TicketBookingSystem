package com.incubyte_task.TicketBookingSystem.service;

import com.incubyte_task.TicketBookingSystem.dto.AddSeatsRequest;
import com.incubyte_task.TicketBookingSystem.dto.EventResponse;
import com.incubyte_task.TicketBookingSystem.entity.Category;
import com.incubyte_task.TicketBookingSystem.entity.Event;
import com.incubyte_task.TicketBookingSystem.exception.EventNotFoundException;
import com.incubyte_task.TicketBookingSystem.exception.InvalidTicketCountException;
import com.incubyte_task.TicketBookingSystem.repository.BookingRepository;
import com.incubyte_task.TicketBookingSystem.repository.EventRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class EventServiceAddSeatsTest {

	@Mock
	private EventRepository eventRepository;

	@Mock
	private BookingRepository bookingRepository;

	@Spy
	private EventMapper eventMapper = new EventMapper();

	@InjectMocks
	private EventService eventService;

	@Test
	void addSeats_increasesSeatsAndReturnsUpdatedEvent() {
		Event before = Event.builder()
				.id(1L).eventCode("CON-1").name("Show").venue("Arena")
				.category(Category.CONCERT).eventDateTime(LocalDateTime.of(2027, 7, 1, 18, 0))
				.ticketPrice(new BigDecimal("50.00")).seatsAvailable(10).build();
		Event after = Event.builder()
				.id(1L).eventCode("CON-1").name("Show").venue("Arena")
				.category(Category.CONCERT).eventDateTime(LocalDateTime.of(2027, 7, 1, 18, 0))
				.ticketPrice(new BigDecimal("50.00")).seatsAvailable(15).build();

		when(eventRepository.findById(1L)).thenReturn(Optional.of(before), Optional.of(after));
		when(eventRepository.addSeats(1L, 5)).thenReturn(1);

		EventResponse response = eventService.addSeats(1L, new AddSeatsRequest(5));

		verify(eventRepository).addSeats(1L, 5);
		assertThat(response.seatsAvailable()).isEqualTo(15);
	}

	@Test
	void addSeats_unknownId_throwsEventNotFoundException() {
		when(eventRepository.findById(999L)).thenReturn(Optional.empty());

		assertThatThrownBy(() -> eventService.addSeats(999L, new AddSeatsRequest(5)))
				.isInstanceOf(EventNotFoundException.class);

		verify(eventRepository, never()).addSeats(anyLong(), anyInt());
	}

	@Test
	void addSeats_integerOverflow_throwsInvalidTicketCountException() {
		Event nearMax = Event.builder()
				.id(1L).eventCode("CON-1").name("Show").venue("Arena")
				.category(Category.CONCERT).eventDateTime(LocalDateTime.of(2027, 7, 1, 18, 0))
				.ticketPrice(new BigDecimal("50.00")).seatsAvailable(Integer.MAX_VALUE - 2).build();

		when(eventRepository.findById(1L)).thenReturn(Optional.of(nearMax));

		assertThatThrownBy(() -> eventService.addSeats(1L, new AddSeatsRequest(5)))
				.isInstanceOf(InvalidTicketCountException.class);

		verify(eventRepository, never()).addSeats(anyLong(), anyInt());
	}
}
