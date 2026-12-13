import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { BookingService } from '../../core/bookings/booking.service';
import { BookingItem } from '../../core/models/event.models';
import { ToastService } from '../../shared/ui/toast.service';
import { MyBookingsPageComponent } from './my-bookings-page.component';

describe('MyBookingsPageComponent', () => {
  let fixture: ComponentFixture<MyBookingsPageComponent>;
  let component: MyBookingsPageComponent;
  let bookingSpy: jasmine.SpyObj<BookingService>;

  const cancellable: BookingItem = {
    id: 12,
    tickets: 2,
    totalPrice: 500,
    bookedAt: '2027-05-01T10:00:00',
    status: 'CONFIRMED',
    cancelledAt: null,
    canCancel: true,
    event: {
      id: 1,
      eventCode: 'CON-1',
      name: 'Rock Show',
      venue: 'Arena',
      category: 'CONCERT',
      dateTime: '2027-07-01T18:00:00',
    },
  };

  const cancelled: BookingItem = {
    ...cancellable,
    id: 13,
    status: 'CANCELLED',
    cancelledAt: '2027-05-02T10:00:00',
    canCancel: false,
  };

  beforeEach(async () => {
    bookingSpy = jasmine.createSpyObj('BookingService', ['getMyBookings', 'cancel']);
    bookingSpy.getMyBookings.and.returnValue(
      of({ content: [cancellable, cancelled], page: 0, size: 10, totalElements: 2, totalPages: 1 })
    );

    await TestBed.configureTestingModule({
      imports: [MyBookingsPageComponent],
      providers: [
        provideRouter([]),
        { provide: BookingService, useValue: bookingSpy },
        { provide: ToastService, useValue: jasmine.createSpyObj('ToastService', ['success', 'error']) },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(MyBookingsPageComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('shows Cancel button only for canCancel=true and Cancelled stamp for CANCELLED', () => {
    const text = fixture.nativeElement.textContent;
    expect(text).toContain('BKG-0012');
    expect(text).toContain('Cancelled');

    const cancelButtons = Array.from(
      fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>
    ).filter((b) => b.textContent?.trim() === 'Cancel');
    expect(cancelButtons.length).toBe(1);
  });

  it('requires confirmation dialog before calling BookingService.cancel', () => {
    const cancelBtn = Array.from(
      fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>
    ).find((b) => b.textContent?.trim() === 'Cancel');
    cancelBtn?.click();
    fixture.detectChanges();

    expect(bookingSpy.cancel).not.toHaveBeenCalled();

    bookingSpy.cancel.and.returnValue(of({ ...cancellable, status: 'CANCELLED', canCancel: false }));
    component.confirmCancel();

    expect(bookingSpy.cancel).toHaveBeenCalledWith(12);
  });

  it('renders empty state when no bookings exist and error state on failure', () => {
    bookingSpy.getMyBookings.and.returnValue(
      of({ content: [], page: 0, size: 10, totalElements: 0, totalPages: 0 })
    );
    const emptyFixture = TestBed.createComponent(MyBookingsPageComponent);
    emptyFixture.detectChanges();
    expect(emptyFixture.nativeElement.textContent).toContain('No tickets yet.');

    bookingSpy.getMyBookings.and.returnValue(throwError(() => new Error('Boom')));
    const errFixture = TestBed.createComponent(MyBookingsPageComponent);
    errFixture.detectChanges();
    expect(errFixture.nativeElement.textContent).toContain('Retry');
  });
});
