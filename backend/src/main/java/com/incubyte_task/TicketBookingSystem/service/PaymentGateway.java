package com.incubyte_task.TicketBookingSystem.service;

import com.incubyte_task.TicketBookingSystem.entity.PaymentMethod;

import java.math.BigDecimal;

public interface PaymentGateway {

	PaymentResult charge(BigDecimal amount, String currency, PaymentMethod method, String paymentToken);

	PaymentResult refund(String transactionRef, BigDecimal amount);
}
