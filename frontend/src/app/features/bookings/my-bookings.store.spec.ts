import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import { BookingService } from '../../core/bookings/booking.service';
import { BookingItem, PageResponse } from '../../core/models/event.models';
import { ToastService } from '../../shared/ui/toast.service';
import { MyBookingsStore } from './my-bookings.store';

describe('MyBookingsStore', () => {
  let store: MyBookingsStore;
  let bookingSpy: jasmine.SpyObj<BookingService>;
  let toastSpy: jasmine.SpyObj<ToastService>;

  const confirmedBooking: BookingItem = {
    id: 1,
    tickets: 2,
    totalPrice: 500,
    bookedAt: '2027-05-01T10:00:00',
    status: 'CONFIRMED',
    cancelledAt: null,
    canCancel: true,
    event: {
      id: 10,
      eventCode: 'CON-1',
      name: 'Rock',
      venue: 'Arena',
      category: 'CONCERT',
      dateTime: '2027-07-01T18:00:00',
    },
  };

  const cancelledBooking: BookingItem = {
    ...confirmedBooking,
    id: 2,
    status: 'CANCELLED',
    cancelledAt: '2027-05-02T10:00:00',
    canCancel: false,
  };

  beforeEach(() => {
    bookingSpy = jasmine.createSpyObj('BookingService', ['getMyBookings', 'cancel']);
    toastSpy = jasmine.createSpyObj('ToastService', ['success', 'error']);
    bookingSpy.getMyBookings.and.returnValue(
      of({ content: [confirmedBooking, cancelledBooking], page: 0, size: 10, totalElements: 2, totalPages: 1 })
    );

    TestBed.configureTestingModule({
      providers: [
        MyBookingsStore,
        { provide: BookingService, useValue: bookingSpy },
        { provide: ToastService, useValue: toastSpy },
      ],
    });
    store = TestBed.inject(MyBookingsStore);
  });

  it('loads bookings and filters client-side via filterTab', () => {
    store.load();
    expect(store.items().length).toBe(2);

    store.setFilterTab('CANCELLED');
    expect(store.filteredItems().length).toBe(1);
    expect(store.filteredItems()[0].id).toBe(2);

    store.setFilterTab('UPCOMING');
    expect(store.filteredItems().length).toBe(1);
    expect(store.filteredItems()[0].id).toBe(1);
  });

  it('ignores stale load responses via switchMap', () => {
    const first$ = new Subject<PageResponse<BookingItem>>();
    const second$ = new Subject<PageResponse<BookingItem>>();
    bookingSpy.getMyBookings.and.returnValues(first$.asObservable(), second$.asObservable());

    store.load();
    store.setPage(1);

    second$.next({ content: [cancelledBooking], page: 1, size: 10, totalElements: 1, totalPages: 2 });
    first$.next({ content: [confirmedBooking], page: 0, size: 10, totalElements: 1, totalPages: 2 });

    expect(store.items()[0].id).toBe(2);
  });

  it('updates item in place after successful cancel and blocks double cancel while in flight', () => {
    store.load();
    const cancel$ = new Subject<BookingItem>();
    bookingSpy.cancel.and.returnValue(cancel$.asObservable());

    store.cancel(1);
    store.cancel(1);
    expect(bookingSpy.cancel).toHaveBeenCalledTimes(1);
    expect(store.cancelInFlight().has(1)).toBeTrue();

    const updated = { ...confirmedBooking, status: 'CANCELLED' as const, canCancel: false };
    cancel$.next(updated);
    cancel$.complete();

    expect(store.items().find((b) => b.id === 1)?.status).toBe('CANCELLED');
    expect(store.cancelInFlight().has(1)).toBeFalse();
    expect(toastSpy.success).toHaveBeenCalled();
  });

  it('reloads page and shows error toast on 409/403/404 cancel error', () => {
    store.load();
    bookingSpy.getMyBookings.calls.reset();
    bookingSpy.cancel.and.returnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 409,
            error: { status: 409, message: 'Booking is already cancelled' },
          })
      )
    );

    store.cancel(1);

    expect(toastSpy.error).toHaveBeenCalledWith('Booking is already cancelled');
    expect(bookingSpy.getMyBookings).toHaveBeenCalled();
  });
});
