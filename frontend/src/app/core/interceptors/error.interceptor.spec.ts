import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { errorInterceptor } from './error.interceptor';
import { AuthService } from '../auth/auth.service';
import { ToastService } from '../../shared/ui/toast.service';
import { ModalRegistryService } from '../../shared/ui/modal-registry.service';
import { environment } from '../../../environments/environment';

describe('errorInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let authSpy: jasmine.SpyObj<AuthService>;
  let routerSpy: jasmine.SpyObj<Router>;
  let toastSpy: jasmine.SpyObj<ToastService>;
  let modalSpy: jasmine.SpyObj<ModalRegistryService>;

  beforeEach(() => {
    authSpy = jasmine.createSpyObj('AuthService', ['logout']);
    routerSpy = jasmine.createSpyObj('Router', ['navigate'], { url: '/bookings' });
    toastSpy = jasmine.createSpyObj('ToastService', ['error']);
    modalSpy = jasmine.createSpyObj('ModalRegistryService', ['closeAll']);

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: authSpy },
        { provide: Router, useValue: routerSpy },
        { provide: ToastService, useValue: toastSpy },
        { provide: ModalRegistryService, useValue: modalSpy },
      ],
    });
    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('clears session, closes modals, preserves returnUrl, and handles 5 concurrent 401s with ONE redirect and ONE toast', () => {
    http.get(`${environment.apiUrl}/api/bookings/me`).subscribe({ error: () => {} });
    http.get(`${environment.apiUrl}/api/events`).subscribe({ error: () => {} });
    http.get(`${environment.apiUrl}/api/events/1`).subscribe({ error: () => {} });
    http.get(`${environment.apiUrl}/api/events/2`).subscribe({ error: () => {} });
    http.get(`${environment.apiUrl}/api/events/3`).subscribe({ error: () => {} });

    const reqs = httpMock.match((r) => r.url.startsWith(environment.apiUrl));
    expect(reqs.length).toBe(5);
    reqs.forEach((r) =>
      r.flush({ status: 401, message: 'Unauthorized' }, { status: 401, statusText: 'Unauthorized' })
    );

    expect(authSpy.logout).toHaveBeenCalledTimes(1);
    expect(modalSpy.closeAll).toHaveBeenCalledTimes(1);
    expect(toastSpy.error).toHaveBeenCalledTimes(1);
    expect(routerSpy.navigate).toHaveBeenCalledTimes(1);
    expect(routerSpy.navigate).toHaveBeenCalledWith(['/login'], {
      queryParams: { reason: 'expired', returnUrl: '/bookings' },
    });
  });

  it('does not treat 401 from /api/auth/login as expired session', () => {
    http.post(`${environment.apiUrl}/api/auth/login`, {}).subscribe({ error: () => {} });
    const req = httpMock.expectOne(`${environment.apiUrl}/api/auth/login`);
    req.flush({ status: 401, message: 'Invalid' }, { status: 401, statusText: 'Unauthorized' });

    expect(authSpy.logout).not.toHaveBeenCalled();
    expect(routerSpy.navigate).not.toHaveBeenCalled();
  });
});
