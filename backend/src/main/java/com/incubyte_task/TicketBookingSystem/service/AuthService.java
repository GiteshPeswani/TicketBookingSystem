package com.incubyte_task.TicketBookingSystem.service;

import com.incubyte_task.TicketBookingSystem.dto.AuthResponse;
import com.incubyte_task.TicketBookingSystem.dto.ForgotPasswordRequest;
import com.incubyte_task.TicketBookingSystem.dto.LoginRequest;
import com.incubyte_task.TicketBookingSystem.dto.MessageResponse;
import com.incubyte_task.TicketBookingSystem.dto.RegisterRequest;
import com.incubyte_task.TicketBookingSystem.dto.ResetPasswordRequest;
import com.incubyte_task.TicketBookingSystem.dto.UserResponse;
import com.incubyte_task.TicketBookingSystem.entity.Role;
import com.incubyte_task.TicketBookingSystem.entity.User;
import com.incubyte_task.TicketBookingSystem.exception.DuplicateEmailException;
import com.incubyte_task.TicketBookingSystem.exception.InvalidCredentialsException;
import com.incubyte_task.TicketBookingSystem.exception.InvalidResetTokenException;
import com.incubyte_task.TicketBookingSystem.repository.UserRepository;
import com.incubyte_task.TicketBookingSystem.security.JwtService;
import io.jsonwebtoken.JwtException;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;

@Service
@RequiredArgsConstructor
public class AuthService {

	private static final String INVALID_CREDENTIALS_MSG = "Invalid email or password";
	private static final String FORGOT_PASSWORD_MSG =
			"If an account exists for that email, a password reset link has been sent.";

	private final UserRepository userRepository;
	private final PasswordEncoder passwordEncoder;
	private final JwtService jwtService;
	private final EmailService emailService;

	@Value("${app.frontend-url:http://localhost:4200}")
	private String frontendUrl = "http://localhost:4200";

	public UserResponse register(RegisterRequest request) {
		String normalizedEmail = normalizeEmail(request.email());
		if (userRepository.existsByEmail(normalizedEmail)) {
			throw new DuplicateEmailException("Email is already registered");
		}
		User user = User.builder()
				.name(request.name().trim())
				.email(normalizedEmail)
				.passwordHash(passwordEncoder.encode(request.password()))
				.role(Role.USER)
				.build();
		User saved = userRepository.save(user);
		return toUserResponse(saved);
	}

	public AuthResponse login(LoginRequest request) {
		String normalizedEmail = normalizeEmail(request.email());
		User user = userRepository.findByEmail(normalizedEmail)
				.orElseThrow(() -> new InvalidCredentialsException(INVALID_CREDENTIALS_MSG));
		if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
			throw new InvalidCredentialsException(INVALID_CREDENTIALS_MSG);
		}
		String token = jwtService.generateToken(user);
		return new AuthResponse(token, "Bearer", jwtService.getExpirationMs(), toUserResponse(user));
	}

	public MessageResponse forgotPassword(ForgotPasswordRequest request) {
		String normalizedEmail = normalizeEmail(request.email());
		userRepository.findByEmail(normalizedEmail).ifPresent(user -> {
			String token = jwtService.generatePasswordResetToken(user);
			String resetLink = frontendUrl + "/reset-password?token=" + token;
			emailService.sendPasswordResetEmail(user.getEmail(), resetLink);
		});
		return new MessageResponse(FORGOT_PASSWORD_MSG);
	}

	@Transactional
	public MessageResponse resetPassword(ResetPasswordRequest request) {
		String email;
		try {
			email = jwtService.extractEmailFromResetToken(request.token());
		} catch (JwtException | IllegalArgumentException ex) {
			throw new InvalidResetTokenException("Invalid or expired reset token");
		}

		User user = userRepository.findByEmail(email)
				.orElseThrow(() -> new InvalidResetTokenException("Invalid or expired reset token"));
		if (!jwtService.matchesPasswordFingerprint(request.token(), user.getPasswordHash())) {
			throw new InvalidResetTokenException("Invalid or expired reset token");
		}

		user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
		userRepository.save(user);
		return new MessageResponse("Password has been reset successfully.");
	}

	private String normalizeEmail(String email) {
		return email.trim().toLowerCase(Locale.ROOT);
	}

	private UserResponse toUserResponse(User user) {
		return new UserResponse(user.getId(), user.getName(), user.getEmail(), user.getRole());
	}
}
