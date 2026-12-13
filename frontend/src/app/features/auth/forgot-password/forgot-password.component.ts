import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { mapApiError } from '../../../core/utils/api-error.mapper';
import { AppButtonComponent } from '../../../shared/ui/app-button.component';
import { FormFieldComponent } from '../../../shared/ui/form-field.component';
import { AuthShellComponent } from '../auth-shell.component';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, AppButtonComponent, FormFieldComponent, AuthShellComponent],
  template: `
    <app-auth-shell>
      <p class="font-mono text-xs uppercase tracking-widest text-muted">Account Recovery</p>
      <h1 class="mt-1 font-display text-3xl font-bold text-ink">Forgot your password?</h1>
      <p class="mt-1.5 text-sm text-muted">
        Enter your email and we will send a link to reset your password.
      </p>

      @if (submittedMessage) {
        <div
          role="status"
          aria-live="polite"
          class="mt-6 rounded-[5px] border-[1.5px] border-ink bg-mustard px-4 py-4 text-sm font-medium text-ink"
        >
          {{ submittedMessage }}
        </div>
        <p class="mt-6 text-center text-sm text-muted">
          <a routerLink="/login" class="font-semibold text-tomato underline underline-offset-4">
            Back to sign in
          </a>
        </p>
      } @else {
        @if (serverError) {
          <div
            role="alert"
            aria-live="assertive"
            class="mt-5 rounded-[5px] border-[1.5px] border-ink bg-tomato px-4 py-3 text-sm font-medium text-paper"
          >
            {{ serverError }}
          </div>
        }

        <form [formGroup]="form" (ngSubmit)="onSubmit()" class="mt-6 flex flex-col gap-4" novalidate>
          <app-form-field
            label="Email"
            type="email"
            placeholder="you@example.com"
            formControlName="email"
            [touched]="isTouched()"
            [error]="emailError()"
          />

          <div class="mt-2">
            <app-button
              type="submit"
              variant="primary"
              size="lg"
              [fullWidth]="true"
              [loading]="loading"
            >
              Send reset link
            </app-button>
          </div>
        </form>

        <p class="mt-6 text-center text-sm text-muted">
          Remembered it?
          <a routerLink="/login" class="font-semibold text-tomato underline underline-offset-4 hover:text-tomato-dark">
            Sign in
          </a>
        </p>
      }
    </app-auth-shell>
  `,
})
export class ForgotPasswordComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
  });

  loading = false;
  serverError: string | null = null;
  submittedMessage: string | null = null;

  onSubmit(): void {
    this.serverError = null;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading = true;
    this.authService
      .forgotPassword(this.form.getRawValue().email)
      .pipe(finalize(() => (this.loading = false)))
      .subscribe({
        next: (res) => {
          this.submittedMessage = res.message;
        },
        error: (err: unknown) => {
          this.serverError = mapApiError(err).message;
        },
      });
  }

  isTouched(): boolean {
    const ctrl = this.form.get('email');
    return Boolean(ctrl && (ctrl.touched || ctrl.dirty));
  }

  emailError(): string | null {
    const ctrl = this.form.get('email');
    if (!ctrl || !ctrl.errors) return null;
    if (ctrl.hasError('required')) return 'Email is required.';
    if (ctrl.hasError('email')) return 'Enter a valid email address.';
    return null;
  }
}
