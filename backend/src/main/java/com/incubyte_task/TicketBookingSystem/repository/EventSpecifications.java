package com.incubyte_task.TicketBookingSystem.repository;

import com.incubyte_task.TicketBookingSystem.entity.Category;
import com.incubyte_task.TicketBookingSystem.entity.Event;
import org.springframework.data.jpa.domain.Specification;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Locale;

public final class EventSpecifications {

	private EventSpecifications() {
	}

	public static Specification<Event> upcoming(LocalDateTime nowUtc) {
		return (root, query, cb) -> cb.greaterThan(root.get("eventDateTime"), nowUtc);
	}

	public static Specification<Event> nameContains(String name) {
		return containsIgnoreCase("name", name);
	}

	public static Specification<Event> venueContains(String venue) {
		return containsIgnoreCase("venue", venue);
	}

	public static Specification<Event> hasCategory(Category category) {
		return (root, query, cb) -> cb.equal(root.get("category"), category);
	}

	public static Specification<Event> dateFrom(LocalDate from) {
		return (root, query, cb) -> cb.greaterThanOrEqualTo(root.get("eventDateTime"), from.atStartOfDay());
	}

	public static Specification<Event> dateTo(LocalDate to) {
		return (root, query, cb) -> cb.lessThan(root.get("eventDateTime"), to.plusDays(1).atStartOfDay());
	}

	public static Specification<Event> minPrice(BigDecimal min) {
		return (root, query, cb) -> cb.greaterThanOrEqualTo(root.get("ticketPrice"), min);
	}

	public static Specification<Event> maxPrice(BigDecimal max) {
		return (root, query, cb) -> cb.lessThanOrEqualTo(root.get("ticketPrice"), max);
	}

	private static Specification<Event> containsIgnoreCase(String field, String raw) {
		String escaped = raw.trim()
				.toLowerCase(Locale.ROOT)
				.replace("\\", "\\\\")
				.replace("%", "\\%")
				.replace("_", "\\_");
		String pattern = "%" + escaped + "%";
		return (root, query, cb) -> cb.like(cb.lower(root.get(field)), pattern, '\\');
	}
}
