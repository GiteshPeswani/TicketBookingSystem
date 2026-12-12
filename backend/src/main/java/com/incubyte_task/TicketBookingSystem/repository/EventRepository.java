package com.incubyte_task.TicketBookingSystem.repository;

import com.incubyte_task.TicketBookingSystem.entity.Event;
import org.springframework.data.jpa.repository.JpaRepository;

public interface EventRepository extends JpaRepository<Event, Long> {

	boolean existsByEventCode(String eventCode);

	boolean existsByEventCodeAndIdNot(String eventCode, Long id);
}
