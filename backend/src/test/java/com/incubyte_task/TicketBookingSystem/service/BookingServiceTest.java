package com.incubyte_task.TicketBookingSystem.service;

import com.incubyte_task.TicketBookingSystem.dto.BookEventRequest;
import com.incubyte_task.TicketBookingSystem.dto.BookingResponse;
import com.incubyte_task.TicketBookingSystem.entity.Booking;
import com.incubyte_task.TicketBookingSystem.entity.BookingStatus;
import com.incubyte_task.TicketBookingSystem.entity.Category;
import com.incubyte_task.TicketBookingSystem.entity.Event;
import com.incubyte_task.TicketBookingSystem.entity.Role;
import com.incubyte_task.TicketBookingSystem.entity.User;
import com.incubyte_task.TicketBookingSystem.exception.EventAlreadyStartedException;
import com.incubyte_task.TicketBookingSystem.exception.EventNotFoundException;
import com.incubyte_task.TicketBookingSystem.exception.EventSoldOutException;
import com.incubyte_task.TicketBookingSystem.exception.InsufficientSeatsException;
import com.incubyte_task.TicketBookingSystem.repository.BookingRepository;
import com.incubyte_task.TicketBookingSystem.repository.EventRepository;
import com.incubyte_task.TicketBookingSystem.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class BookingServiceTest {

	@Mock
	private EventRepository eventRepository;

	@Mock
	private BookingRepository bookingRepository;

	@Mock
	private UserRepository userRepository;

	@Mock
	private EmailService emailService;

	private BookingService bookingService;
	private LocalDateTime fixedNow;

	@BeforeEach
	void setUp() {
		Clock fixedClock = Clock.fixed(Instant.parse("2027-06-01T12:00:00Z"), ZoneOffset.UTC);
		fixedNow = LocalDateTime.now(fixedClock);
		bookingService = new BookingService(
				eventRepository, bookingRepository, userRepository, new BookingMapper(), fixedClock, emailService);
	}

	@Test
	void bookEvent_success_reservesSeatsSavesConfirmedBookingAndSnapshotsPrice() {
		User user = User.builder().id(10L).email("user@example.com").role(Role.USER).build();
		Event event = Event.builder()
				.id(1L)
				.name("Rock Show")
				.category(Category.CONCERT)
				.eventDateTime(fixedNow.plusDays(2))
				.ticketPrice(new BigDecimal("49.50"))
				.seatsAvailable(10)
				.build();

		when(userRepository.findByEmail("user@example.com")).thenReturn(Optional.of(user));
		when(eventRepository.findById(1L)).thenReturn(Optional.of(event));
		when(eventRepository.reserveSeats(1L, 3, fixedNow)).thenReturn(1);
		when(bookingRepository.save(any(Booking.class))).thenAnswer(inv -> {
			Booking b = inv.getArgument(0);
			b.setId(99L);
			return b;
		});

		BookingResponse response = bookingService.bookEvent(1L, new BookEventRequest(3), "user@example.com");

		verify(eventRepository).reserveSeats(1L, 3, fixedNow);
		verify(emailService).sendBookingConfirmationEmail(eq("user@example.com"), any(Booking.class));
		ArgumentCaptor<Booking> captor = ArgumentCaptor.forClass(Booking.class);
		verify(bookingRepository).save(captor.capture());

		Booking saved = captor.getValue();
		assertThat(saved.getStatus()).isEqualTo(BookingStatus.CONFIRMED);
		assertThat(saved.getTotalPrice()).isEqualByComparingTo("148.50");
		assertThat(saved.getBookedAt()).isEqualTo(fixedNow);
		assertThat(response.id()).isEqualTo(99L);
		assertThat(response.totalPrice()).isEqualByComparingTo("148.50");
		assertThat(response.status()).isEqualTo(BookingStatus.CONFIRMED);
	}

	@Test
	void bookEvent_reserveReturnsZero_throwsEventNotFoundException() {
		User user = User.builder().id(10L).email("user@example.com").role(Role.USER).build();
		when(userRepository.findByEmail("user@example.com")).thenReturn(Optional.of(user));
		when(eventRepository.findById(999L)).thenReturn(Optional.empty());

		assertThatThrownBy(() -> bookingService.bookEvent(999L, new BookEventRequest(1), "user@example.com"))
				.isInstanceOf(EventNotFoundException.class);

		verify(bookingRepository, never()).save(any());
	}

	@Test
	void bookEvent_reserveReturnsZero_throwsEventAlreadyStartedException() {
		User user = User.builder().id(10L).email("user@example.com").role(Role.USER).build();
		Event startedEvent = Event.builder()
				.id(1L)
				.name("Past Show")
				.eventDateTime(fixedNow)
				.ticketPrice(new BigDecimal("25.00"))
				.seatsAvailable(10)
				.build();

		when(userRepository.findByEmail("user@example.com")).thenReturn(Optional.of(user));
		when(eventRepository.findById(1L)).thenReturn(Optional.of(startedEvent));
		when(eventRepository.reserveSeats(1L, 1, fixedNow)).thenReturn(0);

		assertThatThrownBy(() -> bookingService.bookEvent(1L, new BookEventRequest(1), "user@example.com"))
				.isInstanceOf(EventAlreadyStartedException.class)
				.hasMessage("Event has already started");

		verify(bookingRepository, never()).save(any());
	}

	@Test
	void bookEvent_reserveReturnsZero_throwsEventSoldOutException() {
		User user = User.builder().id(10L).email("user@example.com").role(Role.USER).build();
		Event soldOut = Event.builder()
				.id(1L)
				.name("Sold Out")
				.eventDateTime(fixedNow.plusDays(1))
				.ticketPrice(new BigDecimal("25.00"))
				.seatsAvailable(0)
				.build();

		when(userRepository.findByEmail("user@example.com")).thenReturn(Optional.of(user));
		when(eventRepository.findById(1L)).thenReturn(Optional.of(soldOut));
		when(eventRepository.reserveSeats(1L, 1, fixedNow)).thenReturn(0);

		assertThatThrownBy(() -> bookingService.bookEvent(1L, new BookEventRequest(1), "user@example.com"))
				.isInstanceOf(EventSoldOutException.class)
				.hasMessage("Event is sold out");

		verify(bookingRepository, never()).save(any());
	}

	@Test
	void bookEvent_reserveReturnsZero_throwsInsufficientSeatsException() {
		User user = User.builder().id(10L).email("user@example.com").role(Role.USER).build();
		Event limited = Event.builder()
				.id(1L)
				.name("Limited")
				.eventDateTime(fixedNow.plusDays(1))
				.ticketPrice(new BigDecimal("25.00"))
				.seatsAvailable(2)
				.build();

		when(userRepository.findByEmail("user@example.com")).thenReturn(Optional.of(user));
		when(eventRepository.findById(1L)).thenReturn(Optional.of(limited));
		when(eventRepository.reserveSeats(1L, 5, fixedNow)).thenReturn(0);

		assertThatThrownBy(() -> bookingService.bookEvent(1L, new BookEventRequest(5), "user@example.com"))
				.isInstanceOf(InsufficientSeatsException.class)
				.hasMessageContaining("2");

		verify(bookingRepository, never()).save(any());
	}
}
