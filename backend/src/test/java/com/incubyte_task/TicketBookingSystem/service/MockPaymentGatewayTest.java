package com.incubyte_task.TicketBookingSystem.service;

import com.incubyte_task.TicketBookingSystem.entity.PaymentMethod;
import com.incubyte_task.TicketBookingSystem.exception.InvalidPaymentException;
import com.incubyte_task.TicketBookingSystem.exception.PaymentDeclinedException;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class MockPaymentGatewayTest {

	private final MockPaymentGateway gateway = new MockPaymentGateway();

	@Test
	void chargeWithSuccessTokenReturnsValidUniqueTransactionRef() {
		PaymentResult first = gateway.charge(new BigDecimal("500.00"), "INR", PaymentMethod.CARD, "tok_success");
		PaymentResult second = gateway.charge(new BigDecimal("500.00"), "INR", PaymentMethod.UPI, "tok_success");

		assertThat(first.success()).isTrue();
		assertThat(first.transactionRef()).matches("^TXN-[A-Z0-9]{12}$");
		assertThat(second.success()).isTrue();
		assertThat(second.transactionRef()).matches("^TXN-[A-Z0-9]{12}$");
		assertThat(first.transactionRef()).isNotEqualTo(second.transactionRef());
	}

	@Test
	void chargeWithDeclinedTokenThrowsPaymentDeclinedException() {
		assertThatThrownBy(() -> gateway.charge(new BigDecimal("500.00"), "INR", PaymentMethod.CARD, "tok_declined"))
				.isInstanceOf(PaymentDeclinedException.class)
				.hasMessage("Your card was declined");
	}

	@Test
	void chargeWithUnknownOrBlankTokenThrowsInvalidPaymentException() {
		assertThatThrownBy(() -> gateway.charge(new BigDecimal("500.00"), "INR", PaymentMethod.CARD, "tok_other"))
				.isInstanceOf(InvalidPaymentException.class);
		assertThatThrownBy(() -> gateway.charge(new BigDecimal("500.00"), "INR", PaymentMethod.CARD, "   "))
				.isInstanceOf(InvalidPaymentException.class);
		assertThatThrownBy(() -> gateway.charge(new BigDecimal("500.00"), "INR", PaymentMethod.CARD, null))
				.isInstanceOf(InvalidPaymentException.class);
	}

	@Test
	void refundReturnsSuccessResult() {
		PaymentResult result = gateway.refund("TXN-ABCDEF123456", new BigDecimal("500.00"));
		assertThat(result.success()).isTrue();
		assertThat(result.transactionRef()).isNotBlank();
	}
}
