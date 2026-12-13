package com.incubyte_task.TicketBookingSystem.repository;

import com.incubyte_task.TicketBookingSystem.entity.Payment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface PaymentRepository extends JpaRepository<Payment, Long> {

	Optional<Payment> findByBookingId(Long bookingId);

	List<Payment> findByBookingIdIn(Collection<Long> bookingIds);
}
