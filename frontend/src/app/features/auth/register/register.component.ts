import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { mapApiError } from '../../../core/utils/api-error.mapper';
import { AppButtonComponent } from '../../../shared/ui/app-button.component';
import { FormFieldComponent } from '../../../shared/ui/form-field.component';
import { ToastService } from '../../../shared/ui/toast.service';
import { AuthShellComponent } from '../auth-shell.component';

function passwordsMatchValidator(group: AbstractControl): ValidationErrors | null {
  const password = group.get('password')?.value;
  const confirm = group.get('confirmPassword')?.value;
  if (password && confirm && password !== confirm) {
    return { passwordMismatch: true };
  }
  return null;
}

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, AppButtonComponent, FormFieldComponent, AuthShellComponent],
  template: `
    <app-auth-shell>
      <p class="font-mono text-xs uppercase tracking-widest text-muted">New Account</p>
      <h1 class="mt-1 font-display text-3xl font-bold text-ink">Step up to the window.</h1>
      <p class="mt-1.5 text-sm text-muted">Create an account to book and manage tickets.</p>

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
          label="Full name"
          type="text"
          placeholder="Alice Smith"
          formControlName="name"
          [touched]="isTouched('name')"
          [error]="fieldError('name', 'Name is required.')"
        />

        <app-form-field
          label="Email"
          type="email"
          placeholder="alice@example.com"
          formControlName="email"
          [touched]="isTouched('email')"
          [error]="emailError()"
        />

        <app-form-field
          label="Password"
          type="password"
          placeholder="At least 8 characters"
          [hint]="passwordStrengthHint()"
          formControlName="password"
          [touched]="isTouched('password')"
          [error]="passwordError()"
        />

        <app-form-field
          label="Confirm password"
          type="password"
          placeholder="Repeat your password"
          formControlName="confirmPassword"
          [touched]="isTouched('confirmPassword')"
          [error]="confirmPasswordError()"
        />

        <div class="mt-2">
          <app-button
            type="submit"
            variant="primary"
            size="lg"
            [fullWidth]="true"
            [loading]="loading"
          >
            Create account
          </app-button>
        </div>
      </form>

      <p class="mt-6 text-center text-sm text-muted">
        Already have a pass?
        <a routerLink="/login" class="font-semibold text-tomato underline underline-offset-4 hover:text-tomato-dark">
          Sign in
        </a>
      </p>
    </app-auth-shell>
  `,
})
export class RegisterComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  readonly form = this.fb.nonNullable.group(
    {
      name: ['', [Validators.required]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(8)]],
      confirmPassword: ['', [Validators.required]],
    },
    { validators: passwordsMatchValidator }
  );

  loading = false;
  serverError: string | null = null;

  onSubmit(): void {
    this.serverError = null;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { name, email, password } = this.form.getRawValue();
    this.loading = true;
    this.authService
      .register({ name, email, password })
      .pipe(finalize(() => (this.loading = false)))
      .subscribe({
        next: () => {
          this.toast.success('Account created. Sign in to continue.');
          this.router.navigate(['/login']);
        },
        error: (err: unknown) => {
          const mapped = mapApiError(err);
          if (err instanceof HttpErrorResponse && err.status === 409) {
            this.form.get('email')?.setErrors({ server: mapped.message });
            this.form.get('email')?.markAsTouched();
            return;
          }
          if (Object.keys(mapped.fieldErrors).length > 0) {
            for (const [field, msg] of Object.entries(mapped.fieldErrors)) {
              const ctrl = this.form.get(field);
              if (ctrl) {
                ctrl.setErrors({ server: msg });
                ctrl.markAsTouched();
              }
            }
            return;
          }
          this.serverError = mapped.message;
        },
      });
  }

  isTouched(controlName: string): boolean {
    const ctrl = this.form.get(controlName);
    return Boolean(ctrl && (ctrl.touched || ctrl.dirty));
  }

  fieldError(controlName: string, requiredMsg: string): string | null {
    const ctrl = this.form.get(controlName);
    if (!ctrl || !ctrl.errors) return null;
    if (ctrl.hasError('server')) return ctrl.getError('server');
    if (ctrl.hasError('required')) return requiredMsg;
    return null;
  }

  emailError(): string | null {
    const ctrl = this.form.get('email');
    if (!ctrl || !ctrl.errors) return null;
    if (ctrl.hasError('server')) return ctrl.getError('server');
    if (ctrl.hasError('required')) return 'Email is required.';
    if (ctrl.hasError('email')) return 'Enter a valid email address.';
    return null;
  }

  passwordError(): string | null {
    const ctrl = this.form.get('password');
    if (!ctrl || !ctrl.errors) return null;
    if (ctrl.hasError('server')) return ctrl.getError('server');
    if (ctrl.hasError('required')) return 'Password is required.';
    if (ctrl.hasError('minlength')) return 'Password must be at least 8 characters.';
    return null;
  }

  confirmPasswordError(): string | null {
    const ctrl = this.form.get('confirmPassword');
    if (ctrl?.hasError('required')) return 'Please confirm your password.';
    if (this.form.hasError('passwordMismatch')) return 'Passwords do not match.';
    return null;
  }

  passwordStrengthHint(): string {
    const val = this.form.get('password')?.value ?? '';
    if (!val) return 'Use at least 8 characters.';
    if (val.length < 8) return 'Too short — need at least 8 characters.';
    const hasMixed = /[A-Z]/.test(val) && /[0-9]/.test(val);
    return hasMixed ? 'Strength: solid.' : 'Strength: fair — add uppercase or digits to strengthen.';
  }
}
