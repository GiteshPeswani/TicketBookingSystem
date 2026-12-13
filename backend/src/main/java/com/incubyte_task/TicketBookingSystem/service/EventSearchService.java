package com.incubyte_task.TicketBookingSystem.service;

import com.incubyte_task.TicketBookingSystem.dto.EventResponse;
import com.incubyte_task.TicketBookingSystem.dto.EventSearchCriteria;
import com.incubyte_task.TicketBookingSystem.dto.PageResponse;
import com.incubyte_task.TicketBookingSystem.entity.Category;
import com.incubyte_task.TicketBookingSystem.entity.Event;
import com.incubyte_task.TicketBookingSystem.exception.InvalidSearchCriteriaException;
import com.incubyte_task.TicketBookingSystem.repository.EventRepository;
import com.incubyte_task.TicketBookingSystem.repository.EventSpecifications;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.Arrays;
import java.util.Locale;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class EventSearchService {

	private static final int DEFAULT_PAGE = 0;
	private static final int DEFAULT_SIZE = 10;
	private static final int MAX_SIZE = 50;
	private static final Sort DEFAULT_SORT = Sort.by(Sort.Order.asc("eventDateTime"), Sort.Order.asc("id"));

	private final EventRepository eventRepository;
	private final EventMapper eventMapper;
	private final Clock clock;

	public PageResponse<EventResponse> listUpcoming(int page, int size) {
		Pageable pageable = buildPageable(page, size);
		LocalDateTime nowUtc = LocalDateTime.now(clock.withZone(ZoneOffset.UTC));
		Page<Event> results = eventRepository.findAll(EventSpecifications.upcoming(nowUtc), pageable);
		return toPageResponse(results, pageable);
	}

	public PageResponse<EventResponse> searchUpcoming(EventSearchCriteria criteria) {
		validateCriteria(criteria);
		Category category = parseCategory(criteria.category());
		Pageable pageable = buildPageable(criteria.page(), criteria.size());
		LocalDateTime nowUtc = LocalDateTime.now(clock.withZone(ZoneOffset.UTC));

		Specification<Event> spec = EventSpecifications.upcoming(nowUtc);
		if (hasText(criteria.name())) {
			spec = spec.and(EventSpecifications.nameContains(criteria.name()));
		}
		if (hasText(criteria.venue())) {
			spec = spec.and(EventSpecifications.venueContains(criteria.venue()));
		}
		if (category != null) {
			spec = spec.and(EventSpecifications.hasCategory(category));
		}
		if (criteria.dateFrom() != null) {
			spec = spec.and(EventSpecifications.dateFrom(criteria.dateFrom()));
		}
		if (criteria.dateTo() != null) {
			spec = spec.and(EventSpecifications.dateTo(criteria.dateTo()));
		}
		if (criteria.minPrice() != null) {
			spec = spec.and(EventSpecifications.minPrice(criteria.minPrice()));
		}
		if (criteria.maxPrice() != null) {
			spec = spec.and(EventSpecifications.maxPrice(criteria.maxPrice()));
		}

		Page<Event> results = eventRepository.findAll(spec, pageable);
		return toPageResponse(results, pageable);
	}

	private PageResponse<EventResponse> toPageResponse(Page<Event> results, Pageable pageable) {
		int pageNumber = results.getPageable().isPaged() ? results.getNumber() : pageable.getPageNumber();
		int pageSize = results.getPageable().isPaged() ? results.getSize() : pageable.getPageSize();
		return new PageResponse<>(
				results.getContent().stream().map(eventMapper::toResponse).toList(),
				pageNumber,
				pageSize,
				results.getTotalElements(),
				results.getTotalPages()
		);
	}

	private void validateCriteria(EventSearchCriteria criteria) {
		if (criteria.dateFrom() != null && criteria.dateTo() != null
				&& criteria.dateTo().isBefore(criteria.dateFrom())) {
			throw new InvalidSearchCriteriaException("dateTo must not be before dateFrom");
		}
		if (criteria.minPrice() != null && criteria.minPrice().compareTo(BigDecimal.ZERO) < 0) {
			throw new InvalidSearchCriteriaException("minPrice must be >= 0");
		}
		if (criteria.maxPrice() != null && criteria.maxPrice().compareTo(BigDecimal.ZERO) < 0) {
			throw new InvalidSearchCriteriaException("maxPrice must be >= 0");
		}
		if (criteria.minPrice() != null && criteria.maxPrice() != null
				&& criteria.minPrice().compareTo(criteria.maxPrice()) > 0) {
			throw new InvalidSearchCriteriaException("minPrice must not be greater than maxPrice");
		}
	}

	private Category parseCategory(String rawCategory) {
		if (!hasText(rawCategory)) {
			return null;
		}
		try {
			return Category.valueOf(rawCategory.trim().toUpperCase(Locale.ROOT));
		} catch (IllegalArgumentException ex) {
			String validValues = Arrays.stream(Category.values())
					.map(Enum::name)
					.collect(Collectors.joining(", "));
			throw new InvalidSearchCriteriaException(
					"Invalid category '" + rawCategory + "'. Valid values: " + validValues);
		}
	}

	private Pageable buildPageable(Integer page, Integer size) {
		int resolvedPage = page != null ? page : DEFAULT_PAGE;
		int resolvedSize = size != null ? size : DEFAULT_SIZE;
		if (resolvedPage < 0) {
			throw new InvalidSearchCriteriaException("page must be >= 0");
		}
		if (resolvedSize < 1) {
			throw new InvalidSearchCriteriaException("size must be >= 1");
		}
		int clampedSize = Math.min(resolvedSize, MAX_SIZE);
		return PageRequest.of(resolvedPage, clampedSize, DEFAULT_SORT);
	}

	private boolean hasText(String value) {
		return value != null && !value.isBlank();
	}
}
