import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { authInterceptor } from './auth.interceptor';
import { AuthService } from '../auth/auth.service';
import { environment } from '../../../environments/environment';

describe('authInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    const authStub = { token: signal<string | null>('my-jwt-token') };
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: authStub },
      ],
    });
    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('attaches Bearer token for API calls', () => {
    http.get(`${environment.apiUrl}/api/events`).subscribe();
    const req = httpMock.expectOne(`${environment.apiUrl}/api/events`);
    expect(req.request.headers.get('Authorization')).toBe('Bearer my-jwt-token');
    req.flush({});
  });

  it('skips Authorization header for login and register', () => {
    http.post(`${environment.apiUrl}/api/auth/login`, {}).subscribe();
    const loginReq = httpMock.expectOne(`${environment.apiUrl}/api/auth/login`);
    expect(loginReq.request.headers.has('Authorization')).toBeFalse();
    loginReq.flush({});

    http.post(`${environment.apiUrl}/api/auth/register`, {}).subscribe();
    const regReq = httpMock.expectOne(`${environment.apiUrl}/api/auth/register`);
    expect(regReq.request.headers.has('Authorization')).toBeFalse();
    regReq.flush({});
  });

  it('never attaches Authorization header for foreign origins', () => {
    http.get('https://foreign.example.com/data').subscribe();
    const req = httpMock.expectOne('https://foreign.example.com/data');
    expect(req.request.headers.has('Authorization')).toBeFalse();
    req.flush({});
  });
});
