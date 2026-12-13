import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { BookingService } from '../../core/bookings/booking.service';
import { BookingItem, PageResponse } from '../../core/models/event.models';
import { ToastService } from '../../shared/ui/toast.service';
import { MyBookingsPageComponent } from './my-bookings-page.component';

describe('MyBookingsPageComponent payment badges and refund', () => {
  let fixture: ComponentFixture<MyBookingsPageComponent>;
  let bookingSpy: jasmine.SpyObj<BookingService>;

  const paidItem: BookingItem = {
    id: 11,
    tickets: 2,
    totalPrice: 1000,
    bookedAt: '2026-06-01T10:00:00Z',
    status: 'CONFIRMED',
    cancelledAt: null,
    canCancel: true,
    paymentStatus: 'PAID',
    transactionRef: 'TXN-PAID12345678',
    event: {
      id: 1,
      eventCode: 'CON-1',
      name: 'Rock Night',
      venue: 'Arena',
      category: 'CONCERT',
      dateTime: '2027-07-01T18:00:00Z',
    },
  };

  const refundedItem: BookingItem = {
    ...paidItem,
    id: 12,
    status: 'CANCELLED',
    cancelledAt: '2026-06-02T10:00:00Z',
    canCancel: false,
    paymentStatus: 'REFUNDED',
    transactionRef: 'TXN-REF999888777',
  };

  const noneItem: BookingItem = {
    ...paidItem,
    id: 13,
    paymentStatus: 'NONE',
    transactionRef: null,
  };

  beforeEach(async () => {
    bookingSpy = jasmine.createSpyObj('BookingService', ['getMyBookings', 'cancel']);
    const page: PageResponse<BookingItem> = {
      content: [paidItem, refundedItem, noneItem],
      page: 0,
      size: 10,
      totalElements: 3,
      totalPages: 1,
    };
    bookingSpy.getMyBookings.and.returnValue(of(page));
    bookingSpy.cancel.and.returnValue(
      of({
        ...paidItem,
        status: 'CANCELLED',
        cancelledAt: '2026-06-03T10:00:00Z',
        canCancel: false,
        paymentStatus: 'REFUNDED',
      })
    );

    await TestBed.configureTestingModule({
      imports: [MyBookingsPageComponent],
      providers: [
        provideRouter([]),
        { provide: BookingService, useValue: bookingSpy },
        { provide: ToastService, useValue: jasmine.createSpyObj('ToastService', ['success', 'error', 'info']) },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(MyBookingsPageComponent);
    fixture.detectChanges();
  });

  it('renders PAID badge with transactionRef and REFUNDED badge, and shows refund copy on cancel', () => {
    const text: string = fixture.nativeElement.textContent;
    expect(text).toContain('TXN-PAID12345678');
    expect(text).toContain('Refunded');

    // Click Cancel on the first PAID booking
    const cancelBtns = Array.from(fixture.nativeElement.querySelectorAll('button')).filter((b: any) =>
      b.textContent?.trim() === 'Cancel'
    ) as HTMLButtonElement[];
    expect(cancelBtns.length).toBeGreaterThan(0);
    cancelBtns[0].click();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Your payment will be refunded.');

    const confirmBtn = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) =>
      b.textContent?.includes('Cancel booking')
    ) as HTMLButtonElement;
    confirmBtn.click();
    fixture.detectChanges();

    // Updated in place to REFUNDED
    expect(bookingSpy.cancel).toHaveBeenCalledWith(11);
    expect(fixture.nativeElement.textContent).not.toContain('Cancel 2 tickets');
  });
});
