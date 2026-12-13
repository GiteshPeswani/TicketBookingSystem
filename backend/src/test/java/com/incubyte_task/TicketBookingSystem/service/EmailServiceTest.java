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
import jakarta.mail.Multipart;
import jakarta.mail.Session;
import jakarta.mail.internet.MimeMessage;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mail.javamail.JavaMailSender;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Properties;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class EmailServiceTest {

	@Mock
	private JavaMailSender mailSender;

	private EmailService emailService;

	@BeforeEach
	void setUp() {
		emailService = new EmailService(mailSender, new TicketPdfService());
	}

	@Test
	void sendBookingConfirmationEmailWithPaymentAttachesTicketAndReceiptPdfs() throws Exception {
		MimeMessage mimeMessage = new MimeMessage(Session.getInstance(new Properties()));
		when(mailSender.createMimeMessage()).thenReturn(mimeMessage);

		User user = User.builder().id(1L).name("Priya").email("priya@example.com").passwordHash("h").role(Role.USER).build();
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
		Booking booking = Booking.builder()
				.id(12L)
				.user(user)
				.event(event)
				.tickets(2)
				.totalPrice(new BigDecimal("998.00"))
				.bookedAt(LocalDateTime.of(2026, 12, 1, 10, 0))
				.status(BookingStatus.CONFIRMED)
				.build();
		Payment payment = Payment.builder()
				.id(99L)
				.booking(booking)
				.amount(new BigDecimal("998.00"))
				.currency("INR")
				.method(PaymentMethod.UPI)
				.status(PaymentStatus.SUCCESS)
				.transactionRef("TXN-ABC123DEF456")
				.createdAt(LocalDateTime.of(2026, 12, 1, 10, 0))
				.build();

		emailService.sendBookingConfirmationEmail("priya@example.com", booking, payment);

		verify(mailSender).send(mimeMessage);
		Multipart root = (Multipart) mimeMessage.getContent();
		// Part 0 = text/multipart body, Part 1 = ticket-BKG-0012.pdf, Part 2 = receipt-BKG-0012.pdf
		assertThat(root.getCount()).isEqualTo(3);
		assertThat(root.getBodyPart(1).getFileName()).isEqualTo("ticket-BKG-0012.pdf");
		assertThat(root.getBodyPart(2).getFileName()).isEqualTo("receipt-BKG-0012.pdf");
	}
}
