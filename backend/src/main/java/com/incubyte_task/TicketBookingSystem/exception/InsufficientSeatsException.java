package com.incubyte_task.TicketBookingSystem.exception;

public class InsufficientSeatsException extends RuntimeException {

	public InsufficientSeatsException(String message) {
		super(message);
	}
}
