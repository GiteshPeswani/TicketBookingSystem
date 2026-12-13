package com.incubyte_task.TicketBookingSystem.repository;

import com.incubyte_task.TicketBookingSystem.entity.Category;
import com.incubyte_task.TicketBookingSystem.entity.Event;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.test.context.ActiveProfiles;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@ActiveProfiles("test")
class EventRepositorySpecTest {

	@Autowired
	private EventRepository eventRepository;

	@Autowired
	private BookingRepository bookingRepository;

	@Autowired
	private PaymentRepository paymentRepository;

	private static final LocalDateTime NOW = LocalDateTime.of(2027, 6, 1, 12, 0, 0);
	private static final Sort DEFAULT_SORT = Sort.by(Sort.Order.asc("eventDateTime"), Sort.Order.asc("id"));

	@BeforeEach
	void setUp() {
		paymentRepository.deleteAll();
		bookingRepository.deleteAll();
		eventRepository.deleteAll();
	}

	@Test
	void upcoming_excludesPastAndExactNow_includesFuture() {
		saveEvent("PAST-1", "Past Show", "Arena", Category.CONCERT, NOW.minusMinutes(1), "50.00", 10);
		saveEvent("NOW-1", "Exact Now", "Arena", Category.CONCERT, NOW, "50.00", 10);
		saveEvent("FUT-1", "Future Show", "Arena", Category.CONCERT, NOW.plusMinutes(1), "50.00", 10);

		List<Event> results = eventRepository.findAll(EventSpecifications.upcoming(NOW), DEFAULT_SORT);

		assertThat(results).extracting(Event::getEventCode).containsExactly("FUT-1");
	}

	@Test
	void individualFilters_matchExpectedEvents() {
		saveEvent("E-1", "Rock Night", "Madison Garden", Category.CONCERT, NOW.plusDays(2), "50.00", 10);
		saveEvent("E-2", "Java Conf", "Expo Hall", Category.CONFERENCE, NOW.plusDays(5), "150.00", 10);
		saveEvent("E-3", "Derby Match", "City Stadium", Category.SPORTS, NOW.plusDays(10), "250.00", 10);

		assertThat(eventRepository.findAll(
				EventSpecifications.upcoming(NOW).and(EventSpecifications.nameContains("rock"))))
				.extracting(Event::getEventCode).containsExactly("E-1");

		assertThat(eventRepository.findAll(
				EventSpecifications.upcoming(NOW).and(EventSpecifications.venueContains("expo"))))
				.extracting(Event::getEventCode).containsExactly("E-2");

		assertThat(eventRepository.findAll(
				EventSpecifications.upcoming(NOW).and(EventSpecifications.hasCategory(Category.SPORTS))))
				.extracting(Event::getEventCode).containsExactly("E-3");

		assertThat(eventRepository.findAll(
				EventSpecifications.upcoming(NOW).and(EventSpecifications.dateFrom(LocalDate.of(2027, 6, 6)))))
				.extracting(Event::getEventCode).containsExactly("E-2", "E-3");

		assertThat(eventRepository.findAll(
				EventSpecifications.upcoming(NOW).and(EventSpecifications.dateTo(LocalDate.of(2027, 6, 6)))))
				.extracting(Event::getEventCode).containsExactly("E-1", "E-2");

		assertThat(eventRepository.findAll(
				EventSpecifications.upcoming(NOW).and(EventSpecifications.minPrice(new BigDecimal("150.00")))))
				.extracting(Event::getEventCode).containsExactly("E-2", "E-3");

		assertThat(eventRepository.findAll(
				EventSpecifications.upcoming(NOW).and(EventSpecifications.maxPrice(new BigDecimal("150.00")))))
				.extracting(Event::getEventCode).containsExactly("E-1", "E-2");
	}

	@Test
	void combinedFilters_andEmptyResult() {
		saveEvent("E-1", "Rock Live", "City Arena", Category.CONCERT, NOW.plusDays(3), "100.00", 10);
		saveEvent("E-2", "Rock Acoustic", "Town Hall", Category.CONCERT, NOW.plusDays(3), "200.00", 10);

		Specification<Event> spec = EventSpecifications.upcoming(NOW)
				.and(EventSpecifications.nameContains("rock"))
				.and(EventSpecifications.venueContains("arena"))
				.and(EventSpecifications.hasCategory(Category.CONCERT))
				.and(EventSpecifications.dateFrom(LocalDate.of(2027, 6, 4)))
				.and(EventSpecifications.dateTo(LocalDate.of(2027, 6, 4)))
				.and(EventSpecifications.minPrice(new BigDecimal("100.00")))
				.and(EventSpecifications.maxPrice(new BigDecimal("100.00")));

		assertThat(eventRepository.findAll(spec)).extracting(Event::getEventCode).containsExactly("E-1");

		Specification<Event> emptySpec = spec.and(EventSpecifications.venueContains("nonexistent"));
		assertThat(eventRepository.findAll(emptySpec)).isEmpty();
	}

	@Test
	void likeWildcards_areEscapedLiterally() {
		saveEvent("E-PCT", "100% Pure Rock", "Arena_1", Category.CONCERT, NOW.plusDays(1), "50.00", 10);
		saveEvent("E-OTHER", "1000 Pure Rock", "ArenaX1", Category.CONCERT, NOW.plusDays(1), "50.00", 10);

		assertThat(eventRepository.findAll(
				EventSpecifications.upcoming(NOW).and(EventSpecifications.nameContains("100%"))))
				.extracting(Event::getEventCode).containsExactly("E-PCT");

		assertThat(eventRepository.findAll(
				EventSpecifications.upcoming(NOW).and(EventSpecifications.venueContains("Arena_1"))))
				.extracting(Event::getEventCode).containsExactly("E-PCT");
	}

	@Test
	void sortOrder_andPagination() {
		Event e2 = saveEvent("E-2", "Second Same Date", "V", Category.THEATRE, NOW.plusDays(2), "20.00", 5);
		Event e3 = saveEvent("E-3", "Third Later Date", "V", Category.THEATRE, NOW.plusDays(3), "20.00", 5);
		Event e1 = saveEvent("E-1", "First Earlier Date", "V", Category.THEATRE, NOW.plusDays(1), "20.00", 5);
		Event e2b = saveEvent("E-2B", "Second Same Date B", "V", Category.THEATRE, NOW.plusDays(2), "20.00", 5);

		Page<Event> page0 = eventRepository.findAll(
				EventSpecifications.upcoming(NOW), PageRequest.of(0, 2, DEFAULT_SORT));
		Page<Event> page1 = eventRepository.findAll(
				EventSpecifications.upcoming(NOW), PageRequest.of(1, 2, DEFAULT_SORT));

		assertThat(page0.getTotalElements()).isEqualTo(4);
		assertThat(page0.getTotalPages()).isEqualTo(2);
		assertThat(page0.getContent()).extracting(Event::getId).containsExactly(e1.getId(), e2.getId());
		assertThat(page1.getContent()).extracting(Event::getId).containsExactly(e2b.getId(), e3.getId());
	}

	private Event saveEvent(
			String code, String name, String venue, Category category,
			LocalDateTime dateTime, String price, int seats) {
		return eventRepository.save(Event.builder()
				.eventCode(code)
				.name(name)
				.venue(venue)
				.category(category)
				.eventDateTime(dateTime)
				.ticketPrice(new BigDecimal(price))
				.seatsAvailable(seats)
				.build());
	}
}
