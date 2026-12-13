package com.incubyte_task.TicketBookingSystem.exception;

public class BookingAlreadyCancelledException extends RuntimeException {

	public BookingAlreadyCancelledException(String message) {
		super(message);
	}
}
