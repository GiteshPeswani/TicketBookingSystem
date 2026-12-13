package com.incubyte_task.TicketBookingSystem.repository;

import com.incubyte_task.TicketBookingSystem.entity.Booking;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.Optional;

public interface BookingRepository extends JpaRepository<Booking, Long> {

	boolean existsByEventId(Long eventId);

	@Query(
			value = "SELECT b FROM Booking b JOIN FETCH b.event WHERE b.user.email = :email ORDER BY b.bookedAt DESC, b.id DESC",
			countQuery = "SELECT COUNT(b) FROM Booking b WHERE b.user.email = :email"
	)
	Page<Booking> findByUserEmailWithEvent(@Param("email") String email, Pageable pageable);

	@Query("SELECT b FROM Booking b JOIN FETCH b.event JOIN FETCH b.user WHERE b.id = :id")
	Optional<Booking> findByIdWithEventAndUser(@Param("id") Long id);

	@Modifying(clearAutomatically = true, flushAutomatically = true)
	@Query("UPDATE Booking b SET b.status = com.incubyte_task.TicketBookingSystem.entity.BookingStatus.CANCELLED, " +
			"b.cancelledAt = :now WHERE b.id = :id AND b.status = com.incubyte_task.TicketBookingSystem.entity.BookingStatus.CONFIRMED")
	int markCancelled(@Param("id") Long id, @Param("now") LocalDateTime now);
}
