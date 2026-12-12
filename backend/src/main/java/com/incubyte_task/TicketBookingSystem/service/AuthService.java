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
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.Locale;

@Service
@RequiredArgsConstructor
public class AuthService {

	private static final String INVALID_CREDENTIALS_MSG = "Invalid email or password";

	private final UserRepository userRepository;
	private final PasswordEncoder passwordEncoder;
	private final JwtService jwtService;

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

	private String normalizeEmail(String email) {
		return email.trim().toLowerCase(Locale.ROOT);
	}

	private UserResponse toUserResponse(User user) {
		return new UserResponse(user.getId(), user.getName(), user.getEmail(), user.getRole());
	}
}
