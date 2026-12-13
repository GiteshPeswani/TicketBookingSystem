import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { EventService } from './event.service';

describe('EventService', () => {
  let service: EventService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(EventService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('load calls /api/events when no filters are set', () => {
    service.load({ name: '   ', category: '' }, 0, 10).subscribe();
    const req = httpMock.expectOne(`${environment.apiUrl}/api/events?page=0&size=10`);
    expect(req.request.method).toBe('GET');
    req.flush({ content: [], page: 0, size: 10, totalElements: 0, totalPages: 0 });
  });

  it('load calls /api/events/search and omits empty params', () => {
    service
      .load(
        {
          name: 'rock',
          venue: '',
          category: 'CONCERT',
          dateFrom: '2027-06-01',
          minPrice: 100,
          maxPrice: null,
        },
        1,
        20
      )
      .subscribe();

    const req = httpMock.expectOne(
      (r) =>
        r.url === `${environment.apiUrl}/api/events/search` &&
        r.params.get('name') === 'rock' &&
        r.params.get('category') === 'CONCERT' &&
        r.params.get('dateFrom') === '2027-06-01' &&
        r.params.get('minPrice') === '100' &&
        !r.params.has('venue') &&
        !r.params.has('maxPrice') &&
        r.params.get('page') === '1' &&
        r.params.get('size') === '20'
    );
    expect(req.request.method).toBe('GET');
    req.flush({ content: [], page: 1, size: 20, totalElements: 0, totalPages: 0 });
  });
});
