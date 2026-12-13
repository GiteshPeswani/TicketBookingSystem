package com.incubyte_task.TicketBookingSystem.service;

import com.incubyte_task.TicketBookingSystem.entity.Booking;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Slf4j
@Service
@RequiredArgsConstructor
public class EmailService {

	private final JavaMailSender mailSender;

	@Value("${app.mail.from:no-reply@boxoffice.local}")
	private String fromAddress;

	public void sendPasswordResetEmail(String toEmail, String resetLink) {
		SimpleMailMessage message = new SimpleMailMessage();
		message.setFrom(fromAddress);
		message.setTo(toEmail);
		message.setSubject("Reset your BoxOffice password");
		message.setText(
				"We received a request to reset your BoxOffice password.\n\n"
						+ "Open the link below to set a new password (valid for 15 minutes):\n"
						+ resetLink + "\n\n"
						+ "If you did not request this, you can safely ignore this email."
		);
		mailSender.send(message);
		log.info("Password reset email dispatched to {}", toEmail);
	}

	public void sendBookingConfirmationEmail(String toEmail, Booking booking) {
		try {
			SimpleMailMessage message = new SimpleMailMessage();
			message.setFrom(fromAddress);
			message.setTo(toEmail);
			message.setSubject("Booking confirmed: " + booking.getEvent().getName());
			message.setText(
					"Your tickets are confirmed at BoxOffice!\n\n"
							+ "Booking ID: #" + booking.getId() + "\n"
							+ "Event: " + booking.getEvent().getName()
							+ " (" + booking.getEvent().getEventCode() + ")\n"
							+ "Venue: " + booking.getEvent().getVenue() + "\n"
							+ "Date (UTC): " + booking.getEvent().getEventDateTime() + "\n"
							+ "Tickets: " + booking.getTickets() + "\n"
							+ "Total Paid: INR " + booking.getTotalPrice() + "\n\n"
							+ "Enjoy the show!"
			);
			mailSender.send(message);
			log.info("Booking confirmation email dispatched to {} for booking #{}", toEmail, booking.getId());
		} catch (MailException ex) {
			log.warn("Failed to send booking confirmation email to {} for booking #{}: {}",
					toEmail, booking.getId(), ex.getMessage());
		}
	}
}
