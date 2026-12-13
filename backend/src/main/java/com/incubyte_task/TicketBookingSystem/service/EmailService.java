package com.incubyte_task.TicketBookingSystem.service;

import com.incubyte_task.TicketBookingSystem.entity.Booking;
import com.incubyte_task.TicketBookingSystem.entity.Payment;
import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

@Slf4j
@Service
@RequiredArgsConstructor
public class EmailService {

	private final JavaMailSender mailSender;
	private final TicketPdfService ticketPdfService;

	@Value("${app.mail.from:no-reply@boxoffice.local}")
	private String fromAddress = "no-reply@boxoffice.local";

	public void sendPasswordResetEmail(String toEmail, String resetLink) {
		SimpleMailMessage message = new SimpleMailMessage();
		message.setFrom(fromAddress);
		message.setTo(toEmail);
		message.setSubject("Reset your Seatr password");
		message.setText(
				"We received a request to reset your Seatr password.\n\n"
						+ "Open the link below to set a new password (valid for 15 minutes):\n"
						+ resetLink + "\n\n"
						+ "If you did not request this, you can safely ignore this email."
		);
		mailSender.send(message);
		log.info("Password reset email dispatched to {}", toEmail);
	}

	public void sendBookingConfirmationEmail(String toEmail, Booking booking) {
		sendBookingConfirmationEmail(toEmail, booking, null);
	}

	public void sendBookingConfirmationEmail(String toEmail, Booking booking, Payment payment) {
		try {
			MimeMessage mimeMessage = mailSender.createMimeMessage();
			MimeMessageHelper helper = new MimeMessageHelper(mimeMessage, true, "UTF-8");
			helper.setFrom(fromAddress);
			helper.setTo(toEmail);
			helper.setSubject("Your Seatr ticket & receipt: " + booking.getEvent().getName());

			String bookingCode = TicketPdfService.formatBookingCode(booking.getId());
			StringBuilder body = new StringBuilder();
			body.append("Your tickets are confirmed on Seatr!\n\n")
					.append("Booking ID: ").append(bookingCode).append("\n")
					.append("Event: ").append(booking.getEvent().getName())
					.append(" (").append(booking.getEvent().getEventCode()).append(")\n")
					.append("Venue: ").append(booking.getEvent().getVenue()).append("\n")
					.append("Date (UTC): ").append(booking.getEvent().getEventDateTime()).append("\n")
					.append("Tickets: ").append(booking.getTickets()).append("\n")
					.append("Total: INR ").append(booking.getTotalPrice()).append("\n");

			if (payment != null) {
				body.append("Payment Ref: ").append(payment.getTransactionRef())
						.append(" (").append(payment.getMethod()).append(")\n");
			}
			body.append("\nAttached:\n- ").append("ticket-").append(bookingCode).append(".pdf (E-Ticket soft copy)\n");
			if (payment != null) {
				body.append("- ").append("receipt-").append(bookingCode).append(".pdf (Payment receipt)\n");
			}
			body.append("\nEnjoy the show!");

			helper.setText(body.toString(), false);

			byte[] ticketPdf = ticketPdfService.generateTicketPdf(booking);
			helper.addAttachment("ticket-" + bookingCode + ".pdf", new ByteArrayResource(ticketPdf), "application/pdf");

			if (payment != null) {
				byte[] receiptPdf = ticketPdfService.generateReceiptPdf(booking, payment);
				helper.addAttachment("receipt-" + bookingCode + ".pdf", new ByteArrayResource(receiptPdf), "application/pdf");
			}

			mailSender.send(mimeMessage);
			log.info("Booking confirmation email with PDFs dispatched to {} for booking #{}", toEmail, booking.getId());
		} catch (MailException | MessagingException ex) {
			log.warn("Failed to send booking confirmation email to {} for booking #{}: {}",
					toEmail, booking.getId(), ex.getMessage());
		}
	}
}
