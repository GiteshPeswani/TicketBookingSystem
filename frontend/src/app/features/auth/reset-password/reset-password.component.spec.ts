import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { of, throwError } from 'rxjs';
import { ResetPasswordComponent } from './reset-password.component';
import { AuthService } from '../../../core/auth/auth.service';
import { ToastService } from '../../../shared/ui/toast.service';

describe('ResetPasswordComponent', () => {
  let fixture: ComponentFixture<ResetPasswordComponent>;
  let component: ResetPasswordComponent;
  let authSpy: jasmine.SpyObj<AuthService>;
  let toastSpy: jasmine.SpyObj<ToastService>;
  let router: Router;

  beforeEach(async () => {
    authSpy = jasmine.createSpyObj('AuthService', ['resetPassword']);
    toastSpy = jasmine.createSpyObj('ToastService', ['success', 'error']);

    await TestBed.configureTestingModule({
      imports: [ResetPasswordComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: authSpy },
        { provide: ToastService, useValue: toastSpy },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap: convertToParamMap({ token: 'reset-jwt' }) } },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ResetPasswordComponent);
    component = fixture.componentInstance;
    router = TestBed.inject(Router);
    fixture.detectChanges();
  });

  it('validates password min length and match', () => {
    component.form.setValue({ newPassword: 'short', confirmPassword: 'other' });
    expect(component.form.get('newPassword')?.hasError('minlength')).toBeTrue();
    expect(component.form.hasError('passwordMismatch')).toBeTrue();
  });

  it('submits reset token and redirects to /login with toast', () => {
    const navSpy = spyOn(router, 'navigate');
    authSpy.resetPassword.and.returnValue(of({ message: 'Password has been reset successfully.' }));

    component.form.setValue({ newPassword: 'NewPassword123', confirmPassword: 'NewPassword123' });
    component.onSubmit();

    expect(authSpy.resetPassword).toHaveBeenCalledWith({
      token: 'reset-jwt',
      newPassword: 'NewPassword123',
    });
    expect(toastSpy.success).toHaveBeenCalled();
    expect(navSpy).toHaveBeenCalledWith(['/login']);
  });

  it('shows server error on invalid or expired token', () => {
    authSpy.resetPassword.and.returnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 400,
            error: { status: 400, message: 'Invalid or expired reset token' },
          })
      )
    );

    component.form.setValue({ newPassword: 'NewPassword123', confirmPassword: 'NewPassword123' });
    component.onSubmit();

    expect(component.serverError).toBe('Invalid or expired reset token');
  });
});
