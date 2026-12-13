package com.incubyte_task.TicketBookingSystem.security;

import com.incubyte_task.TicketBookingSystem.entity.Role;
import com.incubyte_task.TicketBookingSystem.entity.User;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;

@Service
public class JwtService {

	private static final int MIN_SECRET_LENGTH = 32;
	private static final String PURPOSE_PASSWORD_RESET = "PASSWORD_RESET";

	private final SecretKey signingKey;
	private final long expirationMs;
	private final long resetExpirationMs;

	public JwtService(String secret, long expirationMs) {
		this(secret, expirationMs, 900_000L);
	}

	@Autowired
	public JwtService(
			@Value("${app.jwt.secret}") String secret,
			@Value("${app.jwt.expiration-ms}") long expirationMs,
			@Value("${app.jwt.reset-expiration-ms:900000}") long resetExpirationMs) {
		if (secret == null || secret.length() < MIN_SECRET_LENGTH) {
			throw new IllegalArgumentException(
					"JWT secret must be at least " + MIN_SECRET_LENGTH + " characters");
		}
		this.signingKey = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
		this.expirationMs = expirationMs;
		this.resetExpirationMs = resetExpirationMs;
	}

	public String generateToken(User user) {
		Date now = new Date();
		Date expiry = new Date(now.getTime() + expirationMs);
		return Jwts.builder()
				.subject(user.getEmail())
				.claim("userId", user.getId())
				.claim("email", user.getEmail())
				.claim("role", user.getRole().name())
				.issuedAt(now)
				.expiration(expiry)
				.signWith(signingKey, Jwts.SIG.HS256)
				.compact();
	}

	public String generatePasswordResetToken(User user) {
		Date now = new Date();
		Date expiry = new Date(now.getTime() + resetExpirationMs);
		return Jwts.builder()
				.subject(user.getEmail())
				.claim("purpose", PURPOSE_PASSWORD_RESET)
				.claim("pwdFp", passwordFingerprint(user.getPasswordHash()))
				.issuedAt(now)
				.expiration(expiry)
				.signWith(signingKey, Jwts.SIG.HS256)
				.compact();
	}

	public String extractEmailFromResetToken(String token) {
		Claims claims = parseClaims(token);
		if (!PURPOSE_PASSWORD_RESET.equals(claims.get("purpose", String.class))) {
			throw new JwtException("Invalid token purpose");
		}
		return claims.getSubject();
	}

	public boolean matchesPasswordFingerprint(String token, String currentPasswordHash) {
		Claims claims = parseClaims(token);
		String fp = claims.get("pwdFp", String.class);
		return fp != null && fp.equals(passwordFingerprint(currentPasswordHash));
	}

	public boolean isTokenValid(String token) {
		try {
			Claims claims = parseClaims(token);
			return !PURPOSE_PASSWORD_RESET.equals(claims.get("purpose", String.class));
		} catch (JwtException | IllegalArgumentException ex) {
			return false;
		}
	}

	public Long extractUserId(String token) {
		return parseClaims(token).get("userId", Long.class);
	}

	public String extractEmail(String token) {
		return parseClaims(token).get("email", String.class);
	}

	public Role extractRole(String token) {
		return Role.valueOf(parseClaims(token).get("role", String.class));
	}

	public long getExpirationMs() {
		return expirationMs;
	}

	private Claims parseClaims(String token) {
		return Jwts.parser()
				.verifyWith(signingKey)
				.build()
				.parseSignedClaims(token)
				.getPayload();
	}

	private String passwordFingerprint(String passwordHash) {
		if (passwordHash == null || passwordHash.length() < 12) {
			return "";
		}
		return passwordHash.substring(passwordHash.length() - 12);
	}
}
