package com.incubyte_task.TicketBookingSystem.service;

import com.incubyte_task.TicketBookingSystem.dto.AuthResponse;
import com.incubyte_task.TicketBookingSystem.dto.LoginRequest;
import com.incubyte_task.TicketBookingSystem.dto.RegisterRequest;
import com.incubyte_task.TicketBookingSystem.dto.UserResponse;
import com.incubyte_task.TicketBookingSystem.entity.Role;
import com.incubyte_task.TicketBookingSystem.entity.User;
import com.incubyte_task.TicketBookingSystem.exception.DuplicateEmailException;
import com.incubyte_task.TicketBookingSystem.exception.InvalidCredentialsException;
import com.incubyte_task.TicketBookingSystem.repository.UserRepository;
import com.incubyte_task.TicketBookingSystem.security.JwtService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

	@Mock
	private UserRepository userRepository;

	@Mock
	private PasswordEncoder passwordEncoder;

	@Mock
	private JwtService jwtService;

	@InjectMocks
	private AuthService authService;

	@Test
	void register_savesUserWithBcryptHashedPasswordAndUserRole() {
		RegisterRequest request = new RegisterRequest("Alice", "alice@example.com", "Password123");
		BCryptPasswordEncoder realEncoder = new BCryptPasswordEncoder();
		String encoded = realEncoder.encode("Password123");

		when(userRepository.existsByEmail("alice@example.com")).thenReturn(false);
		when(passwordEncoder.encode("Password123")).thenReturn(encoded);
		when(userRepository.save(any(User.class))).thenAnswer(inv -> {
			User u = inv.getArgument(0);
			u.setId(1L);
			return u;
		});

		UserResponse response = authService.register(request);

		ArgumentCaptor<User> captor = ArgumentCaptor.forClass(User.class);
		verify(userRepository).save(captor.capture());
		User saved = captor.getValue();

		assertThat(saved.getPasswordHash()).isNotEqualTo("Password123");
		assertThat(realEncoder.matches("Password123", saved.getPasswordHash())).isTrue();
		assertThat(saved.getRole()).isEqualTo(Role.USER);
		assertThat(response.id()).isEqualTo(1L);
		assertThat(response.role()).isEqualTo(Role.USER);
	}

	@Test
	void register_lowercasesEmail() {
		RegisterRequest request = new RegisterRequest("Alice", "Alice.User@Example.COM", "Password123");

		when(userRepository.existsByEmail("alice.user@example.com")).thenReturn(false);
		when(passwordEncoder.encode("Password123")).thenReturn("$2a$10$hashed");
		when(userRepository.save(any(User.class))).thenAnswer(inv -> {
			User u = inv.getArgument(0);
			u.setId(2L);
			return u;
		});

		UserResponse response = authService.register(request);

		ArgumentCaptor<User> captor = ArgumentCaptor.forClass(User.class);
		verify(userRepository).save(captor.capture());
		assertThat(captor.getValue().getEmail()).isEqualTo("alice.user@example.com");
		assertThat(response.email()).isEqualTo("alice.user@example.com");
	}

	@Test
	void register_withExistingEmail_throwsDuplicateEmailException() {
		RegisterRequest request = new RegisterRequest("Alice", "Alice@Example.com", "Password123");
		when(userRepository.existsByEmail("alice@example.com")).thenReturn(true);

		assertThatThrownBy(() -> authService.register(request))
				.isInstanceOf(DuplicateEmailException.class);

		verify(userRepository, never()).save(any());
	}

	@Test
	void login_withCorrectCredentials_returnsToken() {
		LoginRequest request = new LoginRequest("Alice@Example.com", "Password123");
		User user = User.builder()
				.id(10L)
				.name("Alice")
				.email("alice@example.com")
				.passwordHash("$2a$10$hashed")
				.role(Role.USER)
				.build();

		when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(user));
		when(passwordEncoder.matches("Password123", "$2a$10$hashed")).thenReturn(true);
		when(jwtService.generateToken(user)).thenReturn("jwt-token");
		when(jwtService.getExpirationMs()).thenReturn(86400000L);

		AuthResponse response = authService.login(request);

		assertThat(response.token()).isEqualTo("jwt-token");
		assertThat(response.tokenType()).isEqualTo("Bearer");
		assertThat(response.expiresIn()).isEqualTo(86400000L);
		assertThat(response.user().id()).isEqualTo(10L);
		assertThat(response.user().email()).isEqualTo("alice@example.com");
		assertThat(response.user().role()).isEqualTo(Role.USER);
	}

	@Test
	void login_withWrongPassword_throwsInvalidCredentialsException() {
		LoginRequest request = new LoginRequest("alice@example.com", "WrongPass");
		User user = User.builder()
				.id(10L)
				.name("Alice")
				.email("alice@example.com")
				.passwordHash("$2a$10$hashed")
				.role(Role.USER)
				.build();

		when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(user));
		when(passwordEncoder.matches("WrongPass", "$2a$10$hashed")).thenReturn(false);

		assertThatThrownBy(() -> authService.login(request))
				.isInstanceOf(InvalidCredentialsException.class)
				.hasMessage("Invalid email or password");
	}

	@Test
	void login_withUnknownEmail_throwsSameInvalidCredentialsException() {
		LoginRequest request = new LoginRequest("unknown@example.com", "Password123");
		when(userRepository.findByEmail("unknown@example.com")).thenReturn(Optional.empty());

		assertThatThrownBy(() -> authService.login(request))
				.isInstanceOf(InvalidCredentialsException.class)
				.hasMessage("Invalid email or password");
	}
}
