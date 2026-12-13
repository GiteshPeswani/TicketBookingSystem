package com.incubyte_task.TicketBookingSystem.service;

import com.incubyte_task.TicketBookingSystem.dto.EventSearchCriteria;
import com.incubyte_task.TicketBookingSystem.dto.PageResponse;
import com.incubyte_task.TicketBookingSystem.dto.EventResponse;
import com.incubyte_task.TicketBookingSystem.entity.Event;
import com.incubyte_task.TicketBookingSystem.exception.InvalidSearchCriteriaException;
import com.incubyte_task.TicketBookingSystem.repository.EventRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class EventSearchServiceTest {

	@Mock
	private EventRepository eventRepository;

	private EventSearchService eventSearchService;

	@BeforeEach
	void setUp() {
		Clock fixedClock = Clock.fixed(Instant.parse("2027-06-01T12:00:00Z"), ZoneOffset.UTC);
		eventSearchService = new EventSearchService(eventRepository, new EventMapper(), fixedClock);
	}

	@Test
	void searchUpcoming_dateToBeforeDateFrom_throwsInvalidSearchCriteriaException() {
		EventSearchCriteria criteria = new EventSearchCriteria(
				null, null, null,
				LocalDate.of(2027, 6, 10),
				LocalDate.of(2027, 6, 5),
				null, null, 0, 10);

		assertThatThrownBy(() -> eventSearchService.searchUpcoming(criteria))
				.isInstanceOf(InvalidSearchCriteriaException.class);
	}

	@Test
	void searchUpcoming_minPriceGreaterThanMaxPrice_throwsInvalidSearchCriteriaException() {
		EventSearchCriteria criteria = new EventSearchCriteria(
				null, null, null, null, null,
				new BigDecimal("200.00"),
				new BigDecimal("100.00"),
				0, 10);

		assertThatThrownBy(() -> eventSearchService.searchUpcoming(criteria))
				.isInstanceOf(InvalidSearchCriteriaException.class);
	}

	@Test
	void searchUpcoming_blankParamsIgnored_andReturnsPageResponse() {
		EventSearchCriteria criteria = new EventSearchCriteria(
				"   ", "  ", "   ", null, null, null, null, null, null);

		when(eventRepository.findAll(any(Specification.class), any(Pageable.class)))
				.thenReturn(new PageImpl<>(List.of()));

		PageResponse<EventResponse> response = eventSearchService.searchUpcoming(criteria);

		assertThat(response.content()).isEmpty();
		assertThat(response.page()).isZero();
		assertThat(response.size()).isEqualTo(10);
		verify(eventRepository).findAll(any(Specification.class), any(Pageable.class));
	}
}
