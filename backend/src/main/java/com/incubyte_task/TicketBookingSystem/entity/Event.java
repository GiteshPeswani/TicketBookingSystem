package com.incubyte_task.TicketBookingSystem.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.ZoneOffset;

@Entity
@Table(name = "events")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Event {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(name = "event_code", nullable = false, unique = true)
	private String eventCode;

	@Column(nullable = false)
	private String name;

	@Column(nullable = false)
	private String venue;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false, columnDefinition = "ENUM('CONCERT','CONFERENCE','SPORTS','THEATRE')")
	private Category category;

	@Column(name = "event_date_time", nullable = false)
	private LocalDateTime eventDateTime;

	@Column(name = "ticket_price", nullable = false, precision = 10, scale = 2)
	private BigDecimal ticketPrice;

	@Column(name = "seats_available", nullable = false)
	private Integer seatsAvailable;

	@Column(name = "created_at", nullable = false, updatable = false)
	private LocalDateTime createdAt;

	@Column(name = "updated_at", nullable = false)
	private LocalDateTime updatedAt;

	@PrePersist
	void onCreate() {
		LocalDateTime now = LocalDateTime.now(ZoneOffset.UTC);
		if (createdAt == null) {
			createdAt = now;
		}
		if (updatedAt == null) {
			updatedAt = now;
		}
	}

	@PreUpdate
	void onUpdate() {
		updatedAt = LocalDateTime.now(ZoneOffset.UTC);
	}
}
