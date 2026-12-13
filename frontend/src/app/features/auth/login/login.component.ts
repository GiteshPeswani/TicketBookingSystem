import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { mapApiError } from '../../../core/utils/api-error.mapper';
import { AppButtonComponent } from '../../../shared/ui/app-button.component';
import { FormFieldComponent } from '../../../shared/ui/form-field.component';
import { AuthShellComponent } from '../auth-shell.component';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, AppButtonComponent, FormFieldComponent, AuthShellComponent],
  template: `
    <app-auth-shell>
      <p class="font-mono text-xs uppercase tracking-widest text-muted">Box Office</p>
      <h1 class="mt-1 font-display text-3xl font-bold text-ink">Your seat's waiting.</h1>
      <p class="mt-1.5 text-sm text-muted">Sign in to the box office.</p>

      @if (expiredMessage) {
        <div
          role="alert"
          aria-live="polite"
          class="mt-5 rounded-[5px] border-[1.5px] border-ink bg-mustard px-4 py-3 text-sm font-medium text-ink"
        >
          {{ expiredMessage }}
        </div>
      }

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
          [touched]="isTouched('email')"
          [error]="emailError()"
        />

        <app-form-field
          label="Password"
          type="password"
          placeholder="Your password"
          formControlName="password"
          [touched]="isTouched('password')"
          [error]="passwordError()"
        />

        <div class="flex justify-end">
          <a
            routerLink="/forgot-password"
            class="text-xs font-medium text-tomato underline underline-offset-4 hover:text-tomato-dark"
          >
            Forgot password?
          </a>
        </div>

        <div class="mt-2">
          <app-button
            type="submit"
            variant="primary"
            size="lg"
            [fullWidth]="true"
            [loading]="loading"
          >
            Sign in
          </app-button>
        </div>
      </form>

      <p class="mt-6 text-center text-sm text-muted">
        New here?
        <a routerLink="/register" class="font-semibold text-tomato underline underline-offset-4 hover:text-tomato-dark">
          Create an account
        </a>
      </p>
    </app-auth-shell>
  `,
})
export class LoginComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]],
  });

  loading = false;
  serverError: string | null = null;
  expiredMessage: string | null = null;
  private returnUrl = '/events';

  ngOnInit(): void {
    const params = this.route.snapshot.queryParamMap;
    if (params.get('reason') === 'expired') {
      this.expiredMessage = 'Your session expired. Please sign in again.';
    }
    const returnUrl = params.get('returnUrl');
    if (returnUrl) {
      this.returnUrl = returnUrl;
    }
  }

  onSubmit(): void {
    this.serverError = null;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading = true;
    this.authService
      .login(this.form.getRawValue())
      .pipe(finalize(() => (this.loading = false)))
      .subscribe({
        next: () => {
          this.router.navigateByUrl(this.returnUrl);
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

  emailError(): string | null {
    const ctrl = this.form.get('email');
    if (!ctrl || !ctrl.errors) return null;
    if (ctrl.hasError('required')) return 'Email is required.';
    if (ctrl.hasError('email')) return 'Enter a valid email address.';
    return null;
  }

  passwordError(): string | null {
    const ctrl = this.form.get('password');
    if (!ctrl || !ctrl.errors) return null;
    if (ctrl.hasError('required')) return 'Password is required.';
    return null;
  }
}
