package com.incubyte_task.TicketBookingSystem.service;

import com.incubyte_task.TicketBookingSystem.dto.ForgotPasswordRequest;
import com.incubyte_task.TicketBookingSystem.dto.MessageResponse;
import com.incubyte_task.TicketBookingSystem.dto.ResetPasswordRequest;
import com.incubyte_task.TicketBookingSystem.entity.Role;
import com.incubyte_task.TicketBookingSystem.entity.User;
import com.incubyte_task.TicketBookingSystem.exception.InvalidResetTokenException;
import com.incubyte_task.TicketBookingSystem.repository.UserRepository;
import com.incubyte_task.TicketBookingSystem.security.JwtService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PasswordResetServiceTest {

	@Mock
	private UserRepository userRepository;

	@Mock
	private EmailService emailService;

	private PasswordEncoder passwordEncoder;
	private JwtService jwtService;
	private AuthService authService;

	@BeforeEach
	void setUp() {
		passwordEncoder = new BCryptPasswordEncoder();
		jwtService = new JwtService("test-secret-key-at-least-256-bits-long-for-hs256-signing-123456", 3600000L, 900000L);
		authService = new AuthService(userRepository, passwordEncoder, jwtService, emailService);
	}

	@Test
	void forgotPassword_existingUser_sendsEmailWithResetLink() {
		User user = User.builder()
				.id(1L)
				.name("Alice")
				.email("alice@example.com")
				.passwordHash(passwordEncoder.encode("OldPassword123"))
				.role(Role.USER)
				.build();
		when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(user));

		MessageResponse res = authService.forgotPassword(new ForgotPasswordRequest("Alice@Example.com"));

		verify(emailService).sendPasswordResetEmail(eq("alice@example.com"), contains("/reset-password?token="));
		assertThat(res.message()).contains("password reset link");
	}

	@Test
	void forgotPassword_unknownUser_returnsGenericMessageWithoutSendingEmail() {
		when(userRepository.findByEmail("unknown@example.com")).thenReturn(Optional.empty());

		MessageResponse res = authService.forgotPassword(new ForgotPasswordRequest("unknown@example.com"));

		verify(emailService, never()).sendPasswordResetEmail(anyString(), anyString());
		assertThat(res.message()).contains("password reset link");
	}

	@Test
	void resetPassword_validToken_updatesPasswordHashAndInvalidatesOldToken() {
		String oldHash = passwordEncoder.encode("OldPassword123");
		User user = User.builder()
				.id(1L)
				.name("Alice")
				.email("alice@example.com")
				.passwordHash(oldHash)
				.role(Role.USER)
				.build();
		String token = jwtService.generatePasswordResetToken(user);

		when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(user));
		when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

		MessageResponse res = authService.resetPassword(new ResetPasswordRequest(token, "NewPassword123"));

		ArgumentCaptor<User> captor = ArgumentCaptor.forClass(User.class);
		verify(userRepository).save(captor.capture());
		assertThat(passwordEncoder.matches("NewPassword123", captor.getValue().getPasswordHash())).isTrue();
		assertThat(res.message()).contains("reset successfully");

		// Reusing the same token after password changed must fail
		assertThatThrownBy(() -> authService.resetPassword(new ResetPasswordRequest(token, "AnotherPass123")))
				.isInstanceOf(InvalidResetTokenException.class);
	}

	@Test
	void resetPassword_authAccessToken_isRejectedForPasswordReset() {
		User user = User.builder()
				.id(1L)
				.email("alice@example.com")
				.passwordHash(passwordEncoder.encode("OldPassword123"))
				.role(Role.USER)
				.build();
		String accessToken = jwtService.generateToken(user);

		assertThatThrownBy(() -> authService.resetPassword(new ResetPasswordRequest(accessToken, "NewPassword123")))
				.isInstanceOf(InvalidResetTokenException.class);
	}
}
