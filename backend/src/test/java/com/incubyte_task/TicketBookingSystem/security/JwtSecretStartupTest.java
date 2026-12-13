package com.incubyte_task.TicketBookingSystem.security;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;

import static org.assertj.core.api.Assertions.assertThat;

class JwtSecretStartupTest {

	private final ApplicationContextRunner contextRunner = new ApplicationContextRunner()
			.withUserConfiguration(JwtService.class);

	@Test
	void contextFailsToStart_whenJwtSecretIsShorterThan32Chars() {
		contextRunner
				.withPropertyValues(
						"app.jwt.secret=short-secret-key",
						"app.jwt.expiration-ms=3600000"
				)
				.run(context -> {
					assertThat(context).hasFailed();
					assertThat(context.getStartupFailure())
							.hasRootCauseInstanceOf(IllegalArgumentException.class);
				});
	}
}
