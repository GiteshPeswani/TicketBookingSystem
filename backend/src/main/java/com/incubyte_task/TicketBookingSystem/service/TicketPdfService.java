package com.incubyte_task.TicketBookingSystem.service;

import com.incubyte_task.TicketBookingSystem.entity.Booking;
import com.incubyte_task.TicketBookingSystem.entity.Payment;
import com.lowagie.text.Document;
import com.lowagie.text.Element;
import com.lowagie.text.Font;
import com.lowagie.text.FontFactory;
import com.lowagie.text.PageSize;
import com.lowagie.text.Paragraph;
import com.lowagie.text.Phrase;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import org.springframework.stereotype.Service;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.time.format.DateTimeFormatter;

@Service
public class TicketPdfService {

	private static final DateTimeFormatter DATE_FMT = DateTimeFormatter.ofPattern("dd MMM yyyy, HH:mm 'UTC'");
	private static final Color INK = new Color(27, 26, 23);
	private static final Color PAPER_DARK = new Color(234, 224, 206);
	private static final Color MUSTARD = new Color(232, 179, 58);

	public byte[] generateTicketPdf(Booking booking) {
		ByteArrayOutputStream out = new ByteArrayOutputStream();
		Document doc = new Document(PageSize.A5.rotate(), 32, 32, 28, 28);
		PdfWriter.getInstance(doc, out);
		doc.open();

		Font brandFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 16, INK);
		Font tagFont = FontFactory.getFont(FontFactory.COURIER_BOLD, 10, INK);
		Font titleFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 18, INK);
		Font labelFont = FontFactory.getFont(FontFactory.COURIER_BOLD, 9, Color.DARK_GRAY);
		Font valueFont = FontFactory.getFont(FontFactory.HELVETICA, 11, INK);

		Paragraph header = new Paragraph("SEATR  //  E-TICKET", brandFont);
		header.setSpacingAfter(4);
		doc.add(header);

		Paragraph code = new Paragraph("Booking " + formatBookingCode(booking.getId())
				+ "   |   " + booking.getEvent().getEventCode()
				+ "   |   " + booking.getStatus(), tagFont);
		code.setSpacingAfter(12);
		doc.add(code);

		Paragraph eventName = new Paragraph(booking.getEvent().getName(), titleFont);
		eventName.setSpacingAfter(10);
		doc.add(eventName);

		PdfPTable table = new PdfPTable(2);
		table.setWidthPercentage(100);
		table.setSpacingBefore(6);
		addRow(table, "CATEGORY", String.valueOf(booking.getEvent().getCategory()), labelFont, valueFont);
		addRow(table, "VENUE", booking.getEvent().getVenue(), labelFont, valueFont);
		addRow(table, "DATE & TIME", booking.getEvent().getEventDateTime().format(DATE_FMT), labelFont, valueFont);
		addRow(table, "ATTENDEE", booking.getUser().getName() + " (" + booking.getUser().getEmail() + ")", labelFont, valueFont);
		addRow(table, "TICKETS", String.valueOf(booking.getTickets()), labelFont, valueFont);
		addRow(table, "TOTAL", "INR " + booking.getTotalPrice(), labelFont, valueFont);
		doc.add(table);

		Paragraph footer = new Paragraph("\nPresent this e-ticket at the venue entrance.", labelFont);
		footer.setAlignment(Element.ALIGN_CENTER);
		doc.add(footer);

		doc.close();
		return out.toByteArray();
	}

	public byte[] generateReceiptPdf(Booking booking, Payment payment) {
		ByteArrayOutputStream out = new ByteArrayOutputStream();
		Document doc = new Document(PageSize.A5, 32, 32, 28, 28);
		PdfWriter.getInstance(doc, out);
		doc.open();

		Font brandFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 16, INK);
		Font tagFont = FontFactory.getFont(FontFactory.COURIER_BOLD, 10, INK);
		Font labelFont = FontFactory.getFont(FontFactory.COURIER_BOLD, 9, Color.DARK_GRAY);
		Font valueFont = FontFactory.getFont(FontFactory.HELVETICA, 11, INK);

		Paragraph header = new Paragraph("SEATR  //  PAYMENT RECEIPT", brandFont);
		header.setSpacingAfter(4);
		doc.add(header);

		Paragraph sub = new Paragraph("Booking " + formatBookingCode(booking.getId()) + "  |  " + booking.getEvent().getName(), tagFont);
		sub.setSpacingAfter(14);
		doc.add(sub);

		PdfPTable table = new PdfPTable(2);
		table.setWidthPercentage(100);
		addRow(table, "TRANSACTION REF", payment.getTransactionRef(), labelFont, valueFont);
		addRow(table, "PAYMENT METHOD", String.valueOf(payment.getMethod()), labelFont, valueFont);
		addRow(table, "STATUS", String.valueOf(payment.getStatus()), labelFont, valueFont);
		addRow(table, "AMOUNT PAID", payment.getCurrency() + " " + payment.getAmount(), labelFont, valueFont);
		addRow(table, "PAID AT", payment.getCreatedAt().format(DATE_FMT), labelFont, valueFont);
		addRow(table, "BILLED TO", booking.getUser().getName() + " (" + booking.getUser().getEmail() + ")", labelFont, valueFont);
		doc.add(table);

		Paragraph note = new Paragraph("\nDemo checkout receipt. Thank you for booking with Seatr.", labelFont);
		note.setAlignment(Element.ALIGN_CENTER);
		doc.add(note);

		doc.close();
		return out.toByteArray();
	}

	private void addRow(PdfPTable table, String label, String value, Font labelFont, Font valueFont) {
		PdfPCell labelCell = new PdfPCell(new Phrase(label, labelFont));
		labelCell.setBackgroundColor(PAPER_DARK);
		labelCell.setBorderColor(MUSTARD);
		labelCell.setPadding(7);
		table.addCell(labelCell);

		PdfPCell valueCell = new PdfPCell(new Phrase(value, valueFont));
		valueCell.setBorderColor(MUSTARD);
		valueCell.setPadding(7);
		table.addCell(valueCell);
	}

	public static String formatBookingCode(Long bookingId) {
		return "BKG-" + String.format("%04d", bookingId);
	}
}
