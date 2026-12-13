package com.incubyte_task.TicketBookingSystem.exception;

import com.incubyte_task.TicketBookingSystem.dto.ApiErrorResponse;
import jakarta.servlet.http.HttpServletRequest;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.validation.FieldError;
import org.springframework.web.HttpMediaTypeNotSupportedException;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.stream.Collectors;

@Slf4j
@RestControllerAdvice
public class GlobalExceptionHandler {

	@ExceptionHandler(DuplicateEmailException.class)
	public ResponseEntity<ApiErrorResponse> handleDuplicateEmail(
			DuplicateEmailException ex, HttpServletRequest request) {
		return buildError(HttpStatus.CONFLICT, ex.getMessage(), request, null);
	}

	@ExceptionHandler(DuplicateEventCodeException.class)
	public ResponseEntity<ApiErrorResponse> handleDuplicateEventCode(
			DuplicateEventCodeException ex, HttpServletRequest request) {
		return buildError(HttpStatus.CONFLICT, ex.getMessage(), request, null);
	}

	@ExceptionHandler(EventNotFoundException.class)
	public ResponseEntity<ApiErrorResponse> handleEventNotFound(
			EventNotFoundException ex, HttpServletRequest request) {
		return buildError(HttpStatus.NOT_FOUND, ex.getMessage(), request, null);
	}

	@ExceptionHandler(EventHasBookingsException.class)
	public ResponseEntity<ApiErrorResponse> handleEventHasBookings(
			EventHasBookingsException ex, HttpServletRequest request) {
		return buildError(HttpStatus.CONFLICT, ex.getMessage(), request, null);
	}

	@ExceptionHandler(DataIntegrityViolationException.class)
	public ResponseEntity<ApiErrorResponse> handleDataIntegrityViolation(
			DataIntegrityViolationException ex, HttpServletRequest request) {
		return buildError(HttpStatus.CONFLICT, "Database constraint violation", request, null);
	}

	@ExceptionHandler(InvalidCredentialsException.class)
	public ResponseEntity<ApiErrorResponse> handleInvalidCredentials(
			InvalidCredentialsException ex, HttpServletRequest request) {
		return buildError(HttpStatus.UNAUTHORIZED, ex.getMessage(), request, null);
	}

	@ExceptionHandler(MethodArgumentNotValidException.class)
	public ResponseEntity<ApiErrorResponse> handleValidation(
			MethodArgumentNotValidException ex, HttpServletRequest request) {
		Map<String, String> fieldErrors = new LinkedHashMap<>();
		for (FieldError error : ex.getBindingResult().getFieldErrors()) {
			fieldErrors.putIfAbsent(error.getField(), error.getDefaultMessage());
		}
		String message = fieldErrors.values().stream().collect(Collectors.joining("; "));
		return buildError(HttpStatus.BAD_REQUEST, message, request, fieldErrors);
	}

	@ExceptionHandler(HttpMessageNotReadableException.class)
	public ResponseEntity<ApiErrorResponse> handleUnreadableMessage(
			HttpMessageNotReadableException ex, HttpServletRequest request) {
		return buildError(HttpStatus.BAD_REQUEST, "Malformed JSON request or invalid field value", request, null);
	}

	@ExceptionHandler(InvalidSearchCriteriaException.class)
	public ResponseEntity<ApiErrorResponse> handleInvalidSearchCriteria(
			InvalidSearchCriteriaException ex, HttpServletRequest request) {
		return buildError(HttpStatus.BAD_REQUEST, ex.getMessage(), request, null);
	}

	@ExceptionHandler(InvalidTicketCountException.class)
	public ResponseEntity<ApiErrorResponse> handleInvalidTicketCount(
			InvalidTicketCountException ex, HttpServletRequest request) {
		return buildError(HttpStatus.BAD_REQUEST, ex.getMessage(), request, null);
	}

	@ExceptionHandler(InvalidResetTokenException.class)
	public ResponseEntity<ApiErrorResponse> handleInvalidResetToken(
			InvalidResetTokenException ex, HttpServletRequest request) {
		return buildError(HttpStatus.BAD_REQUEST, ex.getMessage(), request, null);
	}

	@ExceptionHandler(EventAlreadyStartedException.class)
	public ResponseEntity<ApiErrorResponse> handleEventAlreadyStarted(
			EventAlreadyStartedException ex, HttpServletRequest request) {
		return buildError(HttpStatus.CONFLICT, ex.getMessage(), request, null);
	}

	@ExceptionHandler(EventSoldOutException.class)
	public ResponseEntity<ApiErrorResponse> handleEventSoldOut(
			EventSoldOutException ex, HttpServletRequest request) {
		return buildError(HttpStatus.CONFLICT, ex.getMessage(), request, null);
	}

	@ExceptionHandler(InsufficientSeatsException.class)
	public ResponseEntity<ApiErrorResponse> handleInsufficientSeats(
			InsufficientSeatsException ex, HttpServletRequest request) {
		return buildError(HttpStatus.CONFLICT, ex.getMessage(), request, null);
	}

	@ExceptionHandler(BookingNotFoundException.class)
	public ResponseEntity<ApiErrorResponse> handleBookingNotFound(
			BookingNotFoundException ex, HttpServletRequest request) {
		return buildError(HttpStatus.NOT_FOUND, ex.getMessage(), request, null);
	}

	@ExceptionHandler(BookingAccessDeniedException.class)
	public ResponseEntity<ApiErrorResponse> handleBookingAccessDenied(
			BookingAccessDeniedException ex, HttpServletRequest request) {
		return buildError(HttpStatus.FORBIDDEN, ex.getMessage(), request, null);
	}

	@ExceptionHandler(BookingAlreadyCancelledException.class)
	public ResponseEntity<ApiErrorResponse> handleBookingAlreadyCancelled(
			BookingAlreadyCancelledException ex, HttpServletRequest request) {
		return buildError(HttpStatus.CONFLICT, ex.getMessage(), request, null);
	}

	@ExceptionHandler(PaymentDeclinedException.class)
	public ResponseEntity<ApiErrorResponse> handlePaymentDeclined(
			PaymentDeclinedException ex, HttpServletRequest request) {
		return buildError(HttpStatus.PAYMENT_REQUIRED, ex.getMessage(), request, null);
	}

	@ExceptionHandler(InvalidPaymentException.class)
	public ResponseEntity<ApiErrorResponse> handleInvalidPayment(
			InvalidPaymentException ex, HttpServletRequest request) {
		return buildError(HttpStatus.BAD_REQUEST, ex.getMessage(), request, null);
	}

	@ExceptionHandler(MethodArgumentTypeMismatchException.class)
	public ResponseEntity<ApiErrorResponse> handleTypeMismatch(
			MethodArgumentTypeMismatchException ex, HttpServletRequest request) {
		String message = "Invalid value for parameter '" + ex.getName() + "'";
		return buildError(HttpStatus.BAD_REQUEST, message, request, null);
	}

	@ExceptionHandler(MissingServletRequestParameterException.class)
	public ResponseEntity<ApiErrorResponse> handleMissingParam(
			MissingServletRequestParameterException ex, HttpServletRequest request) {
		String message = "Missing required parameter '" + ex.getParameterName() + "'";
		return buildError(HttpStatus.BAD_REQUEST, message, request, null);
	}

	@ExceptionHandler(HttpRequestMethodNotSupportedException.class)
	public ResponseEntity<ApiErrorResponse> handleMethodNotSupported(
			HttpRequestMethodNotSupportedException ex, HttpServletRequest request) {
		return buildError(HttpStatus.METHOD_NOT_ALLOWED, ex.getMessage(), request, null);
	}

	@ExceptionHandler(HttpMediaTypeNotSupportedException.class)
	public ResponseEntity<ApiErrorResponse> handleUnsupportedMediaType(
			HttpMediaTypeNotSupportedException ex, HttpServletRequest request) {
		return buildError(HttpStatus.UNSUPPORTED_MEDIA_TYPE, ex.getMessage(), request, null);
	}

	@ExceptionHandler(NoResourceFoundException.class)
	public ResponseEntity<ApiErrorResponse> handleNotFound(
			NoResourceFoundException ex, HttpServletRequest request) {
		return buildError(HttpStatus.NOT_FOUND, "Resource not found", request, null);
	}

	@ExceptionHandler(AccessDeniedException.class)
	public ResponseEntity<ApiErrorResponse> handleAccessDenied(
			AccessDeniedException ex, HttpServletRequest request) {
		return buildError(HttpStatus.FORBIDDEN, "Access denied", request, null);
	}

	@ExceptionHandler(Exception.class)
	public ResponseEntity<ApiErrorResponse> handleUnexpected(
			Exception ex, HttpServletRequest request) {
		log.error("Unhandled exception on {} {}", request.getMethod(), request.getRequestURI(), ex);
		return buildError(HttpStatus.INTERNAL_SERVER_ERROR, "An unexpected error occurred", request, null);
	}

	private ResponseEntity<ApiErrorResponse> buildError(
			HttpStatus status, String message, HttpServletRequest request, Map<String, String> fieldErrors) {
		ApiErrorResponse body = new ApiErrorResponse(
				Instant.now(),
				status.value(),
				status.getReasonPhrase(),
				message,
				request.getRequestURI(),
				fieldErrors
		);
		return ResponseEntity.status(status).body(body);
	}
}
