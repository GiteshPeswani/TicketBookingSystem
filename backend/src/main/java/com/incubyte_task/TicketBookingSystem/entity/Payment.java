package com.incubyte_task.TicketBookingSystem.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "payments")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Payment {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@OneToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "booking_id", nullable = false, unique = true)
	private Booking booking;

	@Column(nullable = false, precision = 10, scale = 2)
	private BigDecimal amount;

	@Column(nullable = false, length = 3, columnDefinition = "CHAR(3)")
	@Builder.Default
	private String currency = "INR";

	@Enumerated(EnumType.STRING)
	@Column(nullable = false, columnDefinition = "ENUM('CARD','UPI')")
	private PaymentMethod method;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false, columnDefinition = "ENUM('SUCCESS','REFUNDED')")
	private PaymentStatus status;

	@Column(name = "transaction_ref", nullable = false, unique = true, length = 40)
	private String transactionRef;

	@Column(name = "created_at", nullable = false)
	private LocalDateTime createdAt;

	@Column(name = "refunded_at")
	private LocalDateTime refundedAt;
}
