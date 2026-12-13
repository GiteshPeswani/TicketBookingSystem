package com.incubyte_task.TicketBookingSystem.repository;

import com.incubyte_task.TicketBookingSystem.entity.Event;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;

public interface EventRepository extends JpaRepository<Event, Long>, JpaSpecificationExecutor<Event> {

	boolean existsByEventCode(String eventCode);

	boolean existsByEventCodeAndIdNot(String eventCode, Long id);

	@Modifying(clearAutomatically = true, flushAutomatically = true)
	@Query("UPDATE Event e SET e.seatsAvailable = e.seatsAvailable - :n " +
			"WHERE e.id = :id AND e.seatsAvailable >= :n AND e.eventDateTime > :now")
	int reserveSeats(@Param("id") Long id, @Param("n") int n, @Param("now") LocalDateTime now);

	@Modifying(clearAutomatically = true, flushAutomatically = true)
	@Query("UPDATE Event e SET e.seatsAvailable = e.seatsAvailable + :n WHERE e.id = :id")
	int addSeats(@Param("id") Long id, @Param("n") int n);
}
