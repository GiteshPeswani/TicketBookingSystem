import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { BookingService } from './booking.service';

describe('BookingService (My Bookings & Cancel)', () => {
  let service: BookingService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(BookingService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('getMyBookings sends page and size query params', () => {
    service.getMyBookings(1, 10).subscribe();
    const req = httpMock.expectOne(`${environment.apiUrl}/api/bookings/me?page=1&size=10`);
    expect(req.request.method).toBe('GET');
    req.flush({ content: [], page: 1, size: 10, totalElements: 0, totalPages: 0 });
  });

  it('cancel calls POST /api/bookings/{id}/cancel', () => {
    service.cancel(42).subscribe();
    const req = httpMock.expectOne(`${environment.apiUrl}/api/bookings/42/cancel`);
    expect(req.request.method).toBe('POST');
    req.flush({});
  });
});
