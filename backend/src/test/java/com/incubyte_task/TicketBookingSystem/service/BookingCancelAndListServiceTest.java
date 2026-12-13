package com.incubyte_task.TicketBookingSystem.service;

import com.incubyte_task.TicketBookingSystem.dto.MyBookingResponse;
import com.incubyte_task.TicketBookingSystem.dto.PageResponse;
import com.incubyte_task.TicketBookingSystem.entity.Booking;
import com.incubyte_task.TicketBookingSystem.entity.BookingStatus;
import com.incubyte_task.TicketBookingSystem.entity.Category;
import com.incubyte_task.TicketBookingSystem.entity.Event;
import com.incubyte_task.TicketBookingSystem.entity.Role;
import com.incubyte_task.TicketBookingSystem.entity.User;
import com.incubyte_task.TicketBookingSystem.exception.BookingAccessDeniedException;
import com.incubyte_task.TicketBookingSystem.exception.BookingAlreadyCancelledException;
import com.incubyte_task.TicketBookingSystem.exception.BookingNotFoundException;
import com.incubyte_task.TicketBookingSystem.exception.EventAlreadyStartedException;
import com.incubyte_task.TicketBookingSystem.repository.BookingRepository;
import com.incubyte_task.TicketBookingSystem.repository.EventRepository;
import com.incubyte_task.TicketBookingSystem.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class BookingCancelAndListServiceTest {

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
	private User owner;
	private User otherUser;
	private Event futureEvent;

	@BeforeEach
	void setUp() {
		Clock fixedClock = Clock.fixed(Instant.parse("2027-06-01T12:00:00Z"), ZoneOffset.UTC);
		fixedNow = LocalDateTime.now(fixedClock);
		bookingService = new BookingService(
				eventRepository, bookingRepository, userRepository, new BookingMapper(), fixedClock, emailService);

		owner = User.builder().id(1L).email("owner@example.com").role(Role.USER).build();
		otherUser = User.builder().id(2L).email("other@example.com").role(Role.USER).build();
		futureEvent = Event.builder()
				.id(10L)
				.eventCode("CON-1")
				.name("Concert")
				.venue("Arena")
				.category(Category.CONCERT)
				.eventDateTime(fixedNow.plusDays(3))
				.ticketPrice(new BigDecimal("50.00"))
				.seatsAvailable(20)
				.build();
	}

	@Test
	void cancelBooking_ownerCancels_marksCancelledAndRestoresSeats() {
		Booking confirmed = Booking.builder()
				.id(100L).user(owner).event(futureEvent).tickets(3)
				.totalPrice(new BigDecimal("150.00")).bookedAt(fixedNow.minusHours(2))
				.status(BookingStatus.CONFIRMED).build();
		Booking cancelled = Booking.builder()
				.id(100L).user(owner).event(futureEvent).tickets(3)
				.totalPrice(new BigDecimal("150.00")).bookedAt(fixedNow.minusHours(2))
				.status(BookingStatus.CANCELLED).cancelledAt(fixedNow).build();

		when(bookingRepository.findByIdWithEventAndUser(100L))
				.thenReturn(Optional.of(confirmed))
				.thenReturn(Optional.of(cancelled));
		when(bookingRepository.markCancelled(100L, fixedNow)).thenReturn(1);

		MyBookingResponse response = bookingService.cancelBooking(100L, "owner@example.com");

		verify(bookingRepository).markCancelled(100L, fixedNow);
		verify(eventRepository).addSeats(10L, 3);
		assertThat(response.status()).isEqualTo(BookingStatus.CANCELLED);
		assertThat(response.cancelledAt()).isEqualTo(fixedNow);
		assertThat(response.canCancel()).isFalse();
	}

	@Test
	void cancelBooking_otherUser_throwsBookingAccessDeniedAndDoesNotUpdate() {
		Booking confirmed = Booking.builder()
				.id(100L).user(owner).event(futureEvent).tickets(2)
				.status(BookingStatus.CONFIRMED).build();

		when(bookingRepository.findByIdWithEventAndUser(100L)).thenReturn(Optional.of(confirmed));

		assertThatThrownBy(() -> bookingService.cancelBooking(100L, "other@example.com"))
				.isInstanceOf(BookingAccessDeniedException.class)
				.hasMessage("You can only cancel your own bookings");

		verify(bookingRepository, never()).markCancelled(anyLong(), any());
		verify(eventRepository, never()).addSeats(anyLong(), anyInt());
	}

	@Test
	void cancelBooking_unknownId_throwsBookingNotFoundException() {
		when(bookingRepository.findByIdWithEventAndUser(999L)).thenReturn(Optional.empty());

		assertThatThrownBy(() -> bookingService.cancelBooking(999L, "owner@example.com"))
				.isInstanceOf(BookingNotFoundException.class);
	}

	@Test
	void cancelBooking_alreadyCancelled_throwsBookingAlreadyCancelledAndDoesNotRestoreSeats() {
		Booking cancelled = Booking.builder()
				.id(100L).user(owner).event(futureEvent).tickets(2)
				.status(BookingStatus.CANCELLED).build();

		when(bookingRepository.findByIdWithEventAndUser(100L)).thenReturn(Optional.of(cancelled));

		assertThatThrownBy(() -> bookingService.cancelBooking(100L, "owner@example.com"))
				.isInstanceOf(BookingAlreadyCancelledException.class)
				.hasMessage("Booking is already cancelled");

		verify(bookingRepository, never()).markCancelled(anyLong(), any());
		verify(eventRepository, never()).addSeats(anyLong(), anyInt());
	}

	@Test
	void cancelBooking_markCancelledReturnsZero_throwsBookingAlreadyCancelledAndDoesNotRestoreSeats() {
		Booking confirmed = Booking.builder()
				.id(100L).user(owner).event(futureEvent).tickets(2)
				.status(BookingStatus.CONFIRMED).build();

		when(bookingRepository.findByIdWithEventAndUser(100L)).thenReturn(Optional.of(confirmed));
		when(bookingRepository.markCancelled(100L, fixedNow)).thenReturn(0);

		assertThatThrownBy(() -> bookingService.cancelBooking(100L, "owner@example.com"))
				.isInstanceOf(BookingAlreadyCancelledException.class);

		verify(eventRepository, never()).addSeats(anyLong(), anyInt());
	}

	@Test
	void cancelBooking_eventAlreadyStarted_throwsEventAlreadyStartedAndDoesNotUpdate() {
		Event pastEvent = Event.builder()
				.id(11L).eventCode("PAST-1").name("Past").venue("V")
				.category(Category.CONCERT).eventDateTime(fixedNow)
				.ticketPrice(new BigDecimal("50.00")).seatsAvailable(10).build();
		Booking confirmed = Booking.builder()
				.id(100L).user(owner).event(pastEvent).tickets(2)
				.status(BookingStatus.CONFIRMED).build();

		when(bookingRepository.findByIdWithEventAndUser(100L)).thenReturn(Optional.of(confirmed));

		assertThatThrownBy(() -> bookingService.cancelBooking(100L, "owner@example.com"))
				.isInstanceOf(EventAlreadyStartedException.class)
				.hasMessage("Event has already started");

		verify(bookingRepository, never()).markCancelled(anyLong(), any());
		verify(eventRepository, never()).addSeats(anyLong(), anyInt());
	}

	@Test
	void cancelBooking_otherUsersAlreadyCancelledBooking_throws403Before409() {
		Booking cancelled = Booking.builder()
				.id(100L).user(owner).event(futureEvent).tickets(2)
				.status(BookingStatus.CANCELLED).build();

		when(bookingRepository.findByIdWithEventAndUser(100L)).thenReturn(Optional.of(cancelled));

		assertThatThrownBy(() -> bookingService.cancelBooking(100L, otherUser.getEmail()))
				.isInstanceOf(BookingAccessDeniedException.class);
	}

	@Test
	void getMyBookings_computesCanCancelCorrectly() {
		Event startedEvent = Event.builder()
				.id(12L).eventCode("OLD-1").name("Started").venue("V")
				.category(Category.SPORTS).eventDateTime(fixedNow.minusHours(1))
				.ticketPrice(new BigDecimal("30.00")).seatsAvailable(5).build();

		Booking futureConfirmed = Booking.builder()
				.id(1L).user(owner).event(futureEvent).tickets(1)
				.totalPrice(new BigDecimal("50.00")).bookedAt(fixedNow.minusDays(1))
				.status(BookingStatus.CONFIRMED).build();
		Booking cancelledBooking = Booking.builder()
				.id(2L).user(owner).event(futureEvent).tickets(1)
				.totalPrice(new BigDecimal("50.00")).bookedAt(fixedNow.minusDays(2))
				.status(BookingStatus.CANCELLED).cancelledAt(fixedNow.minusDays(1)).build();
		Booking startedConfirmed = Booking.builder()
				.id(3L).user(owner).event(startedEvent).tickets(1)
				.totalPrice(new BigDecimal("30.00")).bookedAt(fixedNow.minusDays(3))
				.status(BookingStatus.CONFIRMED).build();

		when(bookingRepository.findByUserEmailWithEvent(eq("owner@example.com"), any(Pageable.class)))
				.thenReturn(new PageImpl<>(List.of(futureConfirmed, cancelledBooking, startedConfirmed)));

		PageResponse<MyBookingResponse> result = bookingService.getMyBookings("owner@example.com", 0, 10);

		assertThat(result.content()).hasSize(3);
		assertThat(result.content().get(0).canCancel()).isTrue();
		assertThat(result.content().get(1).canCancel()).isFalse();
		assertThat(result.content().get(2).canCancel()).isFalse();
	}
}
