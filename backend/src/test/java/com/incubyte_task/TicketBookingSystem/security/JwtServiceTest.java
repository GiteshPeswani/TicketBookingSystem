package com.incubyte_task.TicketBookingSystem.security;

import com.incubyte_task.TicketBookingSystem.entity.Role;
import com.incubyte_task.TicketBookingSystem.entity.User;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class JwtServiceTest {

	private static final String SECRET = "test-secret-key-at-least-256-bits-long-for-hs256-signing-123456";

	@Test
	void generateToken_containsUserIdEmailAndRole() {
		JwtService jwtService = new JwtService(SECRET, 3600000L);
		User user = User.builder()
				.id(42L)
				.name("Alice")
				.email("alice@example.com")
				.role(Role.ADMIN)
				.build();

		String token = jwtService.generateToken(user);

		assertThat(jwtService.isTokenValid(token)).isTrue();
		assertThat(jwtService.extractUserId(token)).isEqualTo(42L);
		assertThat(jwtService.extractEmail(token)).isEqualTo("alice@example.com");
		assertThat(jwtService.extractRole(token)).isEqualTo(Role.ADMIN);
	}

	@Test
	void isTokenValid_returnsFalseForTamperedToken() {
		JwtService jwtService = new JwtService(SECRET, 3600000L);
		User user = User.builder()
				.id(1L)
				.name("Alice")
				.email("alice@example.com")
				.role(Role.USER)
				.build();

		String token = jwtService.generateToken(user);
		String tampered = token.substring(0, token.length() - 2) + "xx";

		assertThat(jwtService.isTokenValid(tampered)).isFalse();
	}

	@Test
	void isTokenValid_returnsFalseForExpiredToken() {
		JwtService jwtService = new JwtService(SECRET, -1000L);
		User user = User.builder()
				.id(1L)
				.name("Alice")
				.email("alice@example.com")
				.role(Role.USER)
				.build();

		String token = jwtService.generateToken(user);

		assertThat(jwtService.isTokenValid(token)).isFalse();
	}
}
