import { Component, OnInit, inject } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { mapApiError } from '../../../core/utils/api-error.mapper';
import { AppButtonComponent } from '../../../shared/ui/app-button.component';
import { FormFieldComponent } from '../../../shared/ui/form-field.component';
import { ToastService } from '../../../shared/ui/toast.service';
import { AuthShellComponent } from '../auth-shell.component';

function resetPasswordsMatch(group: AbstractControl): ValidationErrors | null {
  const password = group.get('newPassword')?.value;
  const confirm = group.get('confirmPassword')?.value;
  if (password && confirm && password !== confirm) {
    return { passwordMismatch: true };
  }
  return null;
}

@Component({
  selector: 'app-reset-password',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, AppButtonComponent, FormFieldComponent, AuthShellComponent],
  template: `
    <app-auth-shell>
      <p class="font-mono text-xs uppercase tracking-widest text-muted">New Password</p>
      <h1 class="mt-1 font-display text-3xl font-bold text-ink">Set a new password.</h1>
      <p class="mt-1.5 text-sm text-muted">Choose a strong password for your box office account.</p>

      @if (!token) {
        <div
          role="alert"
          class="mt-6 rounded-[5px] border-[1.5px] border-ink bg-tomato px-4 py-4 text-sm font-medium text-paper"
        >
          Reset token is missing or invalid. Please request a new password reset link.
        </div>
        <p class="mt-6 text-center text-sm text-muted">
          <a routerLink="/forgot-password" class="font-semibold text-tomato underline underline-offset-4">
            Request new reset link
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
            label="New password"
            type="password"
            placeholder="At least 8 characters"
            hint="Use at least 8 characters."
            formControlName="newPassword"
            [touched]="isTouched('newPassword')"
            [error]="passwordError()"
          />

          <app-form-field
            label="Confirm new password"
            type="password"
            placeholder="Repeat your new password"
            formControlName="confirmPassword"
            [touched]="isTouched('confirmPassword')"
            [error]="confirmError()"
          />

          <div class="mt-2">
            <app-button
              type="submit"
              variant="primary"
              size="lg"
              [fullWidth]="true"
              [loading]="loading"
            >
              Reset password
            </app-button>
          </div>
        </form>
      }
    </app-auth-shell>
  `,
})
export class ResetPasswordComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  private readonly toast = inject(ToastService);

  readonly form = this.fb.nonNullable.group(
    {
      newPassword: ['', [Validators.required, Validators.minLength(8)]],
      confirmPassword: ['', [Validators.required]],
    },
    { validators: resetPasswordsMatch }
  );

  token: string | null = null;
  loading = false;
  serverError: string | null = null;

  ngOnInit(): void {
    this.token = this.route.snapshot.queryParamMap.get('token');
  }

  onSubmit(): void {
    this.serverError = null;
    if (!this.token) {
      return;
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading = true;
    this.authService
      .resetPassword({
        token: this.token,
        newPassword: this.form.getRawValue().newPassword,
      })
      .pipe(finalize(() => (this.loading = false)))
      .subscribe({
        next: (res) => {
          this.toast.success(res.message);
          this.router.navigate(['/login']);
        },
        error: (err: unknown) => {
          this.serverError = mapApiError(err).message;
        },
      });
  }

  isTouched(controlName: string): boolean {
    const ctrl = this.form.get(controlName);
    return Boolean(ctrl && (ctrl.touched || ctrl.dirty));
  }

  passwordError(): string | null {
    const ctrl = this.form.get('newPassword');
    if (!ctrl || !ctrl.errors) return null;
    if (ctrl.hasError('required')) return 'Password is required.';
    if (ctrl.hasError('minlength')) return 'Password must be at least 8 characters.';
    return null;
  }

  confirmError(): string | null {
    const ctrl = this.form.get('confirmPassword');
    if (ctrl?.hasError('required')) return 'Please confirm your password.';
    if (this.form.hasError('passwordMismatch')) return 'Passwords do not match.';
    return null;
  }
}
