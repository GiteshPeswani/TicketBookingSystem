import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { ForgotPasswordComponent } from './forgot-password.component';
import { AuthService } from '../../../core/auth/auth.service';

describe('ForgotPasswordComponent', () => {
  let fixture: ComponentFixture<ForgotPasswordComponent>;
  let component: ForgotPasswordComponent;
  let authSpy: jasmine.SpyObj<AuthService>;

  beforeEach(async () => {
    authSpy = jasmine.createSpyObj('AuthService', ['forgotPassword']);

    await TestBed.configureTestingModule({
      imports: [ForgotPasswordComponent],
      providers: [provideRouter([]), { provide: AuthService, useValue: authSpy }],
    }).compileComponents();

    fixture = TestBed.createComponent(ForgotPasswordComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('requires valid email before submitting', () => {
    component.form.setValue({ email: 'bad-email' });
    component.onSubmit();
    expect(authSpy.forgotPassword).not.toHaveBeenCalled();
  });

  it('submits email and shows confirmation message', () => {
    authSpy.forgotPassword.and.returnValue(
      of({ message: 'If an account exists for that email, a password reset link has been sent.' })
    );

    component.form.setValue({ email: 'alice@example.com' });
    component.onSubmit();

    expect(authSpy.forgotPassword).toHaveBeenCalledWith('alice@example.com');
    expect(component.submittedMessage).toContain('password reset link');
  });
});
