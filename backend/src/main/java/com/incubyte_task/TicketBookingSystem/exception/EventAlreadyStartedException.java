package com.incubyte_task.TicketBookingSystem.exception;

public class EventAlreadyStartedException extends RuntimeException {

	public EventAlreadyStartedException(String message) {
		super(message);
	}
}
