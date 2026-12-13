import { fakeAsync, TestBed, tick } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AuthService } from './auth.service';
import { AuthResponse } from '../models/auth.models';
import { environment } from '../../../environments/environment';

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('login stores token, user, expiry and updates signals', () => {
    const mockRes: AuthResponse = {
      token: 'jwt-123',
      tokenType: 'Bearer',
      expiresIn: 86400000,
      user: { id: 1, name: 'Alice', email: 'alice@example.com', role: 'USER' },
    };

    service.login({ email: 'alice@example.com', password: 'Password123' }).subscribe((res) => {
      expect(res.token).toBe('jwt-123');
    });

    const req = httpMock.expectOne(`${environment.apiUrl}/api/auth/login`);
    expect(req.request.method).toBe('POST');
    req.flush(mockRes);

    expect(service.token()).toBe('jwt-123');
    expect(service.user()?.email).toBe('alice@example.com');
    expect(service.isLoggedIn()).toBeTrue();
    expect(service.isAdmin()).toBeFalse();
    expect(localStorage.getItem('tbs_token')).toBe('jwt-123');
  });

  it('isAdmin returns true for ADMIN role', () => {
    const mockRes: AuthResponse = {
      token: 'admin-jwt',
      tokenType: 'Bearer',
      expiresIn: 86400000,
      user: { id: 2, name: 'Admin', email: 'admin@example.com', role: 'ADMIN' },
    };

    service.login({ email: 'admin@example.com', password: 'Password123' }).subscribe();
    httpMock.expectOne(`${environment.apiUrl}/api/auth/login`).flush(mockRes);

    expect(service.isAdmin()).toBeTrue();
  });

  it('logout clears signals and localStorage', () => {
    localStorage.setItem('tbs_token', 'abc');
    localStorage.setItem('tbs_user', JSON.stringify({ id: 1, name: 'A', email: 'a@b.com', role: 'USER' }));
    localStorage.setItem('tbs_expires_at', String(Date.now() + 60000));

    service.logout();

    expect(service.token()).toBeNull();
    expect(service.user()).toBeNull();
    expect(service.isLoggedIn()).toBeFalse();
    expect(localStorage.getItem('tbs_token')).toBeNull();
  });

  it('ignores expired stored session on startup', () => {
    localStorage.setItem('tbs_token', 'expired-jwt');
    localStorage.setItem('tbs_user', JSON.stringify({ id: 1, name: 'A', email: 'a@b.com', role: 'USER' }));
    localStorage.setItem('tbs_expires_at', String(Date.now() - 1000));

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const freshService = TestBed.inject(AuthService);

    expect(freshService.isLoggedIn()).toBeFalse();
    expect(freshService.token()).toBeNull();
  });

  it('auto-logout timer fires at token expiry', fakeAsync(() => {
    const mockRes: AuthResponse = {
      token: 'short-jwt',
      tokenType: 'Bearer',
      expiresIn: 5000,
      user: { id: 1, name: 'Alice', email: 'alice@example.com', role: 'USER' },
    };
    service.login({ email: 'alice@example.com', password: 'Password123' }).subscribe();
    httpMock.expectOne(`${environment.apiUrl}/api/auth/login`).flush(mockRes);
    expect(service.isLoggedIn()).toBeTrue();

    tick(5001);
    expect(service.isLoggedIn()).toBeFalse();
  }));

  it('logs out when storage event clears token in another tab', () => {
    const mockRes: AuthResponse = {
      token: 'tab-jwt',
      tokenType: 'Bearer',
      expiresIn: 60000,
      user: { id: 1, name: 'Alice', email: 'alice@example.com', role: 'USER' },
    };
    service.login({ email: 'alice@example.com', password: 'Password123' }).subscribe();
    httpMock.expectOne(`${environment.apiUrl}/api/auth/login`).flush(mockRes);

    localStorage.removeItem('tbs_token');
    window.dispatchEvent(new StorageEvent('storage', { key: 'tbs_token', newValue: null }));

    expect(service.isLoggedIn()).toBeFalse();
  });

  it('re-checks expiry on document visibilitychange', () => {
    const mockRes: AuthResponse = {
      token: 'vis-jwt',
      tokenType: 'Bearer',
      expiresIn: 60000,
      user: { id: 1, name: 'Alice', email: 'alice@example.com', role: 'USER' },
    };
    service.login({ email: 'alice@example.com', password: 'Password123' }).subscribe();
    httpMock.expectOne(`${environment.apiUrl}/api/auth/login`).flush(mockRes);

    localStorage.setItem('tbs_expires_at', String(Date.now() - 1000));
    document.dispatchEvent(new Event('visibilitychange'));

    expect(service.isLoggedIn()).toBeFalse();
  });
});
