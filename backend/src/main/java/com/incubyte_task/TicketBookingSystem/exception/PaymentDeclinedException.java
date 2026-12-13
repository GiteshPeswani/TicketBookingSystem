package com.incubyte_task.TicketBookingSystem.exception;

public class PaymentDeclinedException extends RuntimeException {
	public PaymentDeclinedException(String message) {
		super(message);
	}
}
