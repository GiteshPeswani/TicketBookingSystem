package com.incubyte_task.TicketBookingSystem.service;

import com.incubyte_task.TicketBookingSystem.entity.Booking;
import com.incubyte_task.TicketBookingSystem.entity.BookingStatus;
import com.incubyte_task.TicketBookingSystem.entity.Category;
import com.incubyte_task.TicketBookingSystem.entity.Event;
import com.incubyte_task.TicketBookingSystem.entity.Payment;
import com.incubyte_task.TicketBookingSystem.entity.PaymentMethod;
import com.incubyte_task.TicketBookingSystem.entity.PaymentStatus;
import com.incubyte_task.TicketBookingSystem.entity.Role;
import com.incubyte_task.TicketBookingSystem.entity.User;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;

import static org.assertj.core.api.Assertions.assertThat;

class TicketPdfServiceTest {

	private final TicketPdfService pdfService = new TicketPdfService();

	private Booking sampleBooking() {
		User user = User.builder()
				.id(1L)
				.name("Priya Nair")
				.email("priya@example.com")
				.passwordHash("hash")
				.role(Role.USER)
				.build();
		Event event = Event.builder()
				.id(2L)
				.eventCode("CON-42")
				.name("Symphony Live")
				.venue("Town Hall")
				.category(Category.CONCERT)
				.eventDateTime(LocalDateTime.of(2027, 7, 1, 19, 30))
				.ticketPrice(new BigDecimal("499.00"))
				.seatsAvailable(50)
				.build();
		return Booking.builder()
				.id(12L)
				.user(user)
				.event(event)
				.tickets(2)
				.totalPrice(new BigDecimal("998.00"))
				.bookedAt(LocalDateTime.of(2026, 12, 1, 10, 0))
				.status(BookingStatus.CONFIRMED)
				.build();
	}

	@Test
	void generateTicketPdfProducesValidPdfBytes() {
		byte[] pdf = pdfService.generateTicketPdf(sampleBooking());
		assertThat(pdf).isNotEmpty();
		String header = new String(pdf, 0, 5, StandardCharsets.US_ASCII);
		assertThat(header).isEqualTo("%PDF-");
	}

	@Test
	void generateReceiptPdfProducesValidPdfBytes() {
		Booking booking = sampleBooking();
		Payment payment = Payment.builder()
				.id(99L)
				.booking(booking)
				.amount(new BigDecimal("998.00"))
				.currency("INR")
				.method(PaymentMethod.CARD)
				.status(PaymentStatus.SUCCESS)
				.transactionRef("TXN-ABC123DEF456")
				.createdAt(LocalDateTime.of(2026, 12, 1, 10, 0))
				.build();

		byte[] pdf = pdfService.generateReceiptPdf(booking, payment);
		assertThat(pdf).isNotEmpty();
		String header = new String(pdf, 0, 5, StandardCharsets.US_ASCII);
		assertThat(header).isEqualTo("%PDF-");
	}
}
