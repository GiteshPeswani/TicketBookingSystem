import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import { BookingService } from '../../../core/bookings/booking.service';
import { BookingResponse, Event } from '../../../core/models/event.models';
import { ToastService } from '../../../shared/ui/toast.service';
import { BookingModalComponent } from './booking-modal.component';

describe('BookingModalComponent', () => {
  let fixture: ComponentFixture<BookingModalComponent>;
  let component: BookingModalComponent;
  let bookingSpy: jasmine.SpyObj<BookingService>;
  let toastSpy: jasmine.SpyObj<ToastService>;

  const sampleEvent: Event = {
    id: 1,
    eventCode: 'EVT-1',
    name: 'Rock Show',
    venue: 'Arena',
    category: 'CONCERT',
    dateTime: '2027-06-15T18:00:00',
    ticketPrice: 250,
    seatsAvailable: 4,
  };

  beforeEach(async () => {
    bookingSpy = jasmine.createSpyObj('BookingService', ['book']);
    toastSpy = jasmine.createSpyObj('ToastService', ['success', 'error']);

    await TestBed.configureTestingModule({
      imports: [BookingModalComponent],
      providers: [
        { provide: BookingService, useValue: bookingSpy },
        { provide: ToastService, useValue: toastSpy },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(BookingModalComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('event', sampleEvent);
    fixture.componentRef.setInput('open', true);
    fixture.detectChanges();
  });

  it('stepper stays within 1..seatsAvailable and updates total', () => {
    expect(component.tickets).toBe(1);
    expect(component.totalPrice()).toBe(250);

    component.decrement();
    expect(component.tickets).toBe(1);

    for (let i = 0; i < 10; i++) {
      component.increment();
    }
    expect(component.tickets).toBe(4);
    expect(component.totalPrice()).toBe(1000);
  });

  it('confirm calls BookingService once, blocks double submit, closes and emits booked', () => {
    const subject = new Subject<BookingResponse>();
    bookingSpy.book.and.returnValue(subject.asObservable());
    let bookedEmitted = false;
    let closedEmitted = false;
    component.booked.subscribe(() => (bookedEmitted = true));
    component.closed.subscribe(() => (closedEmitted = true));

    component.confirm();
    component.confirm();
    expect(bookingSpy.book).toHaveBeenCalledTimes(1);
    expect(component.loading).toBeTrue();

    subject.next({
      id: 10,
      eventId: 1,
      eventName: 'Rock Show',
      tickets: 1,
      totalPrice: 250,
      bookedAt: '2027-06-01T10:00:00',
      status: 'CONFIRMED',
    });
    subject.complete();

    expect(toastSpy.success).toHaveBeenCalled();
    expect(bookedEmitted).toBeTrue();
    expect(closedEmitted).toBeTrue();
  });

  it('keeps modal open on 409 not enough seats and requests refresh', () => {
    bookingSpy.book.and.returnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 409,
            error: { status: 409, message: 'Only 2 seats available' },
          })
      )
    );
    let closedEmitted = false;
    let refreshRequested = false;
    component.closed.subscribe(() => (closedEmitted = true));
    component.refreshRequested.subscribe(() => (refreshRequested = true));

    component.confirm();

    expect(closedEmitted).toBeFalse();
    expect(refreshRequested).toBeTrue();
    expect(component.errorMessage).toContain('Only 2 seats available');
  });

  it('closes modal and shows error toast on 404', () => {
    bookingSpy.book.and.returnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 404,
            error: { status: 404, message: 'Event not found' },
          })
      )
    );
    let closedEmitted = false;
    component.closed.subscribe(() => (closedEmitted = true));

    component.confirm();

    expect(closedEmitted).toBeTrue();
    expect(toastSpy.error).toHaveBeenCalled();
  });
});
