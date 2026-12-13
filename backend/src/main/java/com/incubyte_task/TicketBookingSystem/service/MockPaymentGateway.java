package com.incubyte_task.TicketBookingSystem.service;

import com.incubyte_task.TicketBookingSystem.entity.PaymentMethod;
import com.incubyte_task.TicketBookingSystem.exception.InvalidPaymentException;
import com.incubyte_task.TicketBookingSystem.exception.PaymentDeclinedException;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.security.SecureRandom;

@Component
public class MockPaymentGateway implements PaymentGateway {

	private static final String ALPHANUM = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
	private static final int REF_LENGTH = 12;
	private final SecureRandom random = new SecureRandom();

	@Override
	public PaymentResult charge(BigDecimal amount, String currency, PaymentMethod method, String paymentToken) {
		if (paymentToken == null || paymentToken.isBlank()) {
			throw new InvalidPaymentException("Payment token is required");
		}
		if ("tok_success".equals(paymentToken)) {
			return new PaymentResult(generateTransactionRef(), true);
		}
		if ("tok_declined".equals(paymentToken)) {
			throw new PaymentDeclinedException("Your card was declined");
		}
		throw new InvalidPaymentException("Invalid payment token");
	}

	@Override
	public PaymentResult refund(String transactionRef, BigDecimal amount) {
		return new PaymentResult(transactionRef, true);
	}

	private String generateTransactionRef() {
		StringBuilder sb = new StringBuilder(4 + REF_LENGTH);
		sb.append("TXN-");
		for (int i = 0; i < REF_LENGTH; i++) {
			sb.append(ALPHANUM.charAt(random.nextInt(ALPHANUM.length())));
		}
		return sb.toString();
	}
}
