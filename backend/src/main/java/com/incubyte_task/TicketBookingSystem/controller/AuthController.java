package com.incubyte_task.TicketBookingSystem.controller;

import com.incubyte_task.TicketBookingSystem.dto.AuthResponse;
import com.incubyte_task.TicketBookingSystem.dto.ForgotPasswordRequest;
import com.incubyte_task.TicketBookingSystem.dto.LoginRequest;
import com.incubyte_task.TicketBookingSystem.dto.MessageResponse;
import com.incubyte_task.TicketBookingSystem.dto.RegisterRequest;
import com.incubyte_task.TicketBookingSystem.dto.ResetPasswordRequest;
import com.incubyte_task.TicketBookingSystem.dto.UserResponse;
import com.incubyte_task.TicketBookingSystem.service.AuthService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirements;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
@SecurityRequirements
@Tag(name = "Authentication", description = "User registration, login, and password reset")
public class AuthController {

	private final AuthService authService;

	@Operation(summary = "Register a new user account")
	@ApiResponses({
			@ApiResponse(responseCode = "201", description = "User registered"),
			@ApiResponse(responseCode = "400", description = "Validation error"),
			@ApiResponse(responseCode = "409", description = "Email already registered")
	})
	@PostMapping("/register")
	@ResponseStatus(HttpStatus.CREATED)
	public UserResponse register(@Valid @RequestBody RegisterRequest request) {
		return authService.register(request);
	}

	@Operation(summary = "Authenticate user and issue JWT token")
	@ApiResponses({
			@ApiResponse(responseCode = "200", description = "Login successful"),
			@ApiResponse(responseCode = "400", description = "Validation error"),
			@ApiResponse(responseCode = "401", description = "Invalid credentials")
	})
	@PostMapping("/login")
	public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request) {
		return ResponseEntity.ok(authService.login(request));
	}

	@Operation(summary = "Request a password reset email")
	@ApiResponses({
			@ApiResponse(responseCode = "200", description = "Reset request accepted"),
			@ApiResponse(responseCode = "400", description = "Invalid email format")
	})
	@PostMapping("/forgot-password")
	public ResponseEntity<MessageResponse> forgotPassword(@Valid @RequestBody ForgotPasswordRequest request) {
		return ResponseEntity.ok(authService.forgotPassword(request));
	}

	@Operation(summary = "Reset password using email token")
	@ApiResponses({
			@ApiResponse(responseCode = "200", description = "Password reset successful"),
			@ApiResponse(responseCode = "400", description = "Invalid token or weak password")
	})
	@PostMapping("/reset-password")
	public ResponseEntity<MessageResponse> resetPassword(@Valid @RequestBody ResetPasswordRequest request) {
		return ResponseEntity.ok(authService.resetPassword(request));
	}
}
