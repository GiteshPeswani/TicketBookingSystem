import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { of, throwError } from 'rxjs';
import { RegisterComponent } from './register.component';
import { AuthService } from '../../../core/auth/auth.service';
import { ToastService } from '../../../shared/ui/toast.service';

describe('RegisterComponent', () => {
  let fixture: ComponentFixture<RegisterComponent>;
  let component: RegisterComponent;
  let authSpy: jasmine.SpyObj<AuthService>;
  let toastSpy: jasmine.SpyObj<ToastService>;
  let router: Router;

  beforeEach(async () => {
    authSpy = jasmine.createSpyObj('AuthService', ['register']);
    toastSpy = jasmine.createSpyObj('ToastService', ['success', 'error']);

    await TestBed.configureTestingModule({
      imports: [RegisterComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: authSpy },
        { provide: ToastService, useValue: toastSpy },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(RegisterComponent);
    component = fixture.componentInstance;
    router = TestBed.inject(Router);
    fixture.detectChanges();
  });

  it('validates password min length and confirm password match', () => {
    component.form.setValue({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'short',
      confirmPassword: 'different',
    });
    expect(component.form.get('password')?.hasError('minlength')).toBeTrue();
    expect(component.form.hasError('passwordMismatch')).toBeTrue();
  });

  it('maps 409 duplicate email error inline onto email field', () => {
    authSpy.register.and.returnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 409,
            error: { status: 409, message: 'Email is already registered' },
          })
      )
    );

    component.form.setValue({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'Password123',
      confirmPassword: 'Password123',
    });
    component.onSubmit();

    expect(component.form.get('email')?.getError('server')).toBe('Email is already registered');
  });

  it('redirects to /login with success toast on 201 registration', () => {
    const navSpy = spyOn(router, 'navigate');
    authSpy.register.and.returnValue(
      of({ id: 1, name: 'Alice', email: 'alice@example.com', role: 'USER' })
    );

    component.form.setValue({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'Password123',
      confirmPassword: 'Password123',
    });
    component.onSubmit();

    expect(toastSpy.success).toHaveBeenCalled();
    expect(navSpy).toHaveBeenCalledWith(['/login']);
  });
});
