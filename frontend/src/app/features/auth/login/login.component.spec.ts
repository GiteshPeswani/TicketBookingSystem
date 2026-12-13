import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { of, Subject, throwError } from 'rxjs';
import { LoginComponent } from './login.component';
import { AuthService } from '../../../core/auth/auth.service';
import { AuthResponse } from '../../../core/models/auth.models';

describe('LoginComponent', () => {
  let fixture: ComponentFixture<LoginComponent>;
  let component: LoginComponent;
  let authSpy: jasmine.SpyObj<AuthService>;

  beforeEach(async () => {
    authSpy = jasmine.createSpyObj('AuthService', ['login']);

    await TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [provideRouter([]), { provide: AuthService, useValue: authSpy }],
    }).compileComponents();

    fixture = TestBed.createComponent(LoginComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('validates required email and password format', () => {
    component.form.setValue({ email: 'not-an-email', password: '' });
    component.form.markAllAsTouched();
    expect(component.form.invalid).toBeTrue();
    expect(component.form.get('email')?.hasError('email')).toBeTrue();
    expect(component.form.get('password')?.hasError('required')).toBeTrue();
  });

  it('sets loading state while submitting and disables submit', () => {
    const subject = new Subject<AuthResponse>();
    authSpy.login.and.returnValue(subject.asObservable());

    component.form.setValue({ email: 'alice@example.com', password: 'Password123' });
    component.onSubmit();
    expect(component.loading).toBeTrue();

    subject.complete();
    expect(component.loading).toBeFalse();
  });

  it('shows server error message on 401', () => {
    authSpy.login.and.returnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 401,
            error: { status: 401, message: 'Invalid email or password' },
          })
      )
    );

    component.form.setValue({ email: 'alice@example.com', password: 'WrongPassword' });
    component.onSubmit();

    expect(component.serverError).toBe('Invalid email or password');
    expect(component.loading).toBeFalse();
  });

  it('shows expired message for reason=expired and redirects to returnUrl after login', () => {
    TestBed.resetTestingModule();
    const localAuthSpy = jasmine.createSpyObj('AuthService', ['login']);
    localAuthSpy.login.and.returnValue(
      of({
        token: 'jwt',
        tokenType: 'Bearer',
        expiresIn: 60000,
        user: { id: 1, name: 'Alice', email: 'alice@example.com', role: 'USER' },
      })
    );

    TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: localAuthSpy },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              queryParamMap: convertToParamMap({ reason: 'expired', returnUrl: '/bookings' }),
            },
          },
        },
      ],
    });

    const f = TestBed.createComponent(LoginComponent);
    const router = TestBed.inject(Router);
    const navSpy = spyOn(router, 'navigateByUrl');
    f.detectChanges();

    expect(f.componentInstance.expiredMessage).toBe('Your session expired. Please sign in again.');
    f.componentInstance.form.setValue({ email: 'alice@example.com', password: 'Password123' });
    f.componentInstance.onSubmit();

    expect(navSpy).toHaveBeenCalledWith('/bookings');
  });
});
