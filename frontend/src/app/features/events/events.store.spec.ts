import { fakeAsync, TestBed, tick } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';
import { EventService } from '../../core/events/event.service';
import { Event, PageResponse } from '../../core/models/event.models';
import { EventsStore } from './events.store';

describe('EventsStore', () => {
  let store: EventsStore;
  let eventServiceSpy: jasmine.SpyObj<EventService>;
  let router: Router;

  const emptyPage: PageResponse<Event> = {
    content: [],
    page: 0,
    size: 10,
    totalElements: 0,
    totalPages: 0,
  };

  beforeEach(() => {
    eventServiceSpy = jasmine.createSpyObj('EventService', ['load']);
    eventServiceSpy.load.and.returnValue(of(emptyPage));

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        EventsStore,
        { provide: EventService, useValue: eventServiceSpy },
      ],
    });
    store = TestBed.inject(EventsStore);
    router = TestBed.inject(Router);
  });

  it('debounces text filter changes by 350ms and resets page to 0', fakeAsync(() => {
    store.init();
    tick();
    store.setPage(2);
    tick();
    eventServiceSpy.load.calls.reset();

    store.updateFilters({ name: 'jazz' }, true);
    tick(200);
    expect(eventServiceSpy.load).not.toHaveBeenCalled();

    tick(160);
    expect(eventServiceSpy.load).toHaveBeenCalledWith(jasmine.objectContaining({ name: 'jazz' }), 0, 10);
    expect(store.page()).toBe(0);
  }));

  it('ignores stale responses via switchMap', fakeAsync(() => {
    const first$ = new Subject<PageResponse<Event>>();
    const second$ = new Subject<PageResponse<Event>>();
    eventServiceSpy.load.and.returnValues(first$.asObservable(), second$.asObservable());

    store.init();
    tick();

    store.updateFilters({ category: 'CONCERT' }, false);
    tick();

    const newerEvent: Event = {
      id: 2,
      eventCode: 'NEW',
      name: 'New',
      venue: 'V',
      category: 'CONCERT',
      dateTime: '2027-07-01T10:00:00',
      ticketPrice: 100,
      seatsAvailable: 5,
    };
    second$.next({ ...emptyPage, content: [newerEvent], totalElements: 1 });
    first$.next({ ...emptyPage, content: [], totalElements: 0 });
    tick();

    expect(store.results().length).toBe(1);
    expect(store.results()[0].eventCode).toBe('NEW');
  }));

  it('does not call API when filters are marked invalid', fakeAsync(() => {
    store.init();
    tick();
    eventServiceSpy.load.calls.reset();

    store.setFiltersInvalid(true);
    store.updateFilters({ minPrice: 500, maxPrice: 100 }, false);
    tick(400);

    expect(eventServiceSpy.load).not.toHaveBeenCalled();
  }));

  it('sets error state and retries on refresh', fakeAsync(() => {
    eventServiceSpy.load.and.returnValue(throwError(() => new Error('Network error')));
    store.init();
    tick();
    expect(store.error()).toBeTruthy();

    eventServiceSpy.load.and.returnValue(of(emptyPage));
    store.refresh();
    tick();
    expect(store.error()).toBeNull();
  }));

  it('syncs filters and page to URL query params', fakeAsync(() => {
    const navSpy = spyOn(router, 'navigate');
    store.init();
    tick();

    store.updateFilters({ category: 'SPORTS' }, false);
    tick();

    expect(navSpy).toHaveBeenCalled();
  }));
});
