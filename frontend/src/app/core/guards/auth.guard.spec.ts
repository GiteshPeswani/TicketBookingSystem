import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { signal } from '@angular/core';
import { adminGuard, authGuard, guestGuard } from './auth.guard';
import { AuthService } from '../auth/auth.service';
import { ToastService } from '../../shared/ui/toast.service';

describe('Route Guards', () => {
  let isLoggedInSig = signal(false);
  let isAdminSig = signal(false);
  let routerSpy: jasmine.SpyObj<Router>;
  let toastSpy: jasmine.SpyObj<ToastService>;

  beforeEach(() => {
    isLoggedInSig = signal(false);
    isAdminSig = signal(false);
    routerSpy = jasmine.createSpyObj('Router', ['createUrlTree']);
    routerSpy.createUrlTree.and.callFake((commands, extras) => ({ commands, extras } as unknown as UrlTree));
    toastSpy = jasmine.createSpyObj('ToastService', ['error']);

    TestBed.configureTestingModule({
      providers: [
        { provide: AuthService, useValue: { isLoggedIn: isLoggedInSig, isAdmin: isAdminSig } },
        { provide: Router, useValue: routerSpy },
        { provide: ToastService, useValue: toastSpy },
      ],
    });
  });

  it('authGuard redirects unauthenticated user to /login with returnUrl', () => {
    const result = TestBed.runInInjectionContext(() =>
      authGuard({} as ActivatedRouteSnapshot, { url: '/bookings' } as RouterStateSnapshot)
    );
    expect(routerSpy.createUrlTree).toHaveBeenCalledWith(['/login'], {
      queryParams: { returnUrl: '/bookings' },
    });
    expect(result).not.toBeTrue();
  });

  it('authGuard allows logged-in user', () => {
    isLoggedInSig.set(true);
    const result = TestBed.runInInjectionContext(() =>
      authGuard({} as ActivatedRouteSnapshot, { url: '/bookings' } as RouterStateSnapshot)
    );
    expect(result).toBeTrue();
  });

  it('adminGuard blocks non-admin with error toast and redirects to /events', () => {
    isLoggedInSig.set(true);
    isAdminSig.set(false);
    const result = TestBed.runInInjectionContext(() =>
      adminGuard({} as ActivatedRouteSnapshot, { url: '/admin' } as RouterStateSnapshot)
    );
    expect(toastSpy.error).toHaveBeenCalled();
    expect(routerSpy.createUrlTree).toHaveBeenCalledWith(['/events']);
    expect(result).not.toBeTrue();
  });

  it('guestGuard redirects logged-in user to /events', () => {
    isLoggedInSig.set(true);
    const result = TestBed.runInInjectionContext(() =>
      guestGuard({} as ActivatedRouteSnapshot, { url: '/login' } as RouterStateSnapshot)
    );
    expect(routerSpy.createUrlTree).toHaveBeenCalledWith(['/events']);
    expect(result).not.toBeTrue();
  });
});
