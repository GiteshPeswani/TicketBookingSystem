import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import { BookingService } from '../../../core/bookings/booking.service';
import type { BookingResponse, Event as AppEvent } from '../../../core/models/event.models';
import { MockTokenizerService } from '../../../core/payments/mock-tokenizer.service';
import { ToastService } from '../../../shared/ui/toast.service';
import { BookingModalComponent } from './booking-modal.component';

describe('BookingModalComponent payment flow', () => {
  let fixture: ComponentFixture<BookingModalComponent>;
  let bookingSpy: jasmine.SpyObj<BookingService>;
  let tokenizerSpy: jasmine.SpyObj<MockTokenizerService>;
  let toastSpy: jasmine.SpyObj<ToastService>;

  const sampleEvent: AppEvent = {
    id: 10,
    eventCode: 'CON-10',
    name: 'Jazz Evening',
    venue: 'Hall B',
    category: 'CONCERT',
    dateTime: '2027-07-01T18:00:00Z',
    ticketPrice: 500,
    seatsAvailable: 12,
  };

  beforeEach(async () => {
    bookingSpy = jasmine.createSpyObj('BookingService', ['book']);
    tokenizerSpy = jasmine.createSpyObj('MockTokenizerService', ['tokenize']);
    toastSpy = jasmine.createSpyObj('ToastService', ['success', 'error', 'info']);

    await TestBed.configureTestingModule({
      imports: [BookingModalComponent],
      providers: [
        { provide: BookingService, useValue: bookingSpy },
        { provide: MockTokenizerService, useValue: tokenizerSpy },
        { provide: ToastService, useValue: toastSpy },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(BookingModalComponent);
    fixture.componentRef.setInput('event', sampleEvent);
    fixture.componentRef.setInput('open', true);
    fixture.detectChanges();
  });

  function goToPaymentStep(): void {
    const proceedBtn = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) =>
      b.textContent?.includes('Continue to payment')
    ) as HTMLButtonElement | undefined;
    expect(proceedBtn).toBeTruthy();
    proceedBtn!.click();
    fixture.detectChanges();
  }

  function fillValidCardForm(): void {
    const el: HTMLElement = fixture.nativeElement;
    const inputs = Array.from(el.querySelectorAll('input'));
    const setVal = (placeholderMatch: string, value: string) => {
      const inp = inputs.find((i) => i.placeholder.includes(placeholderMatch));
      expect(inp).withContext(`Missing input ${placeholderMatch}`).toBeTruthy();
      inp!.value = value;
      inp!.dispatchEvent(new Event('input'));
    };
    setVal('4242', '4242 4242 4242 4242');
    setVal('MM/YY', '12/29');
    setVal('123', '123');
    setVal('Priya', 'Priya Nair');
    fixture.detectChanges();
  }

  it('disables Pay until form is valid, keeps selection on Back, and sends ONLY tickets and payment {method, token}', () => {
    goToPaymentStep();

    const el: HTMLElement = fixture.nativeElement;
    expect(el.textContent).toContain('Demo checkout. No real payment is taken.');

    const payBtn = Array.from(el.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Pay')
    ) as HTMLButtonElement;
    expect(payBtn.disabled).toBeTrue();

    // Back returns to step 1 keeping selected seats
    const backBtn = Array.from(el.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Back')
    ) as HTMLButtonElement;
    backBtn.click();
    fixture.detectChanges();
    expect(fixture.componentInstance.tickets).toBe(1);

    goToPaymentStep();
    fillValidCardForm();

    const enabledPayBtn = Array.from(el.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Pay')
    ) as HTMLButtonElement;
    expect(enabledPayBtn.disabled).toBeFalse();

    const response: BookingResponse = {
      id: 99,
      eventId: 10,
      eventName: 'Jazz Evening',
      tickets: 1,
      totalPrice: 500,
      bookedAt: '2026-06-01T10:00:00Z',
      status: 'CONFIRMED',
      paymentStatus: 'PAID',
      transactionRef: 'TXN-XYZ123456789',
    };
    tokenizerSpy.tokenize.and.returnValue(of('tok_success'));
    bookingSpy.book.and.returnValue(of(response));

    enabledPayBtn.click();
    fixture.detectChanges();

    expect(bookingSpy.book).toHaveBeenCalledTimes(1);
    const [eventIdArg, ticketsArg, paymentArg] = bookingSpy.book.calls.mostRecent().args;
    expect(eventIdArg).toBe(10);
    expect(ticketsArg).toBe(1);
    expect(paymentArg).toEqual({ method: 'CARD', token: 'tok_success' });
    expect(Object.keys(paymentArg as unknown as Record<string, unknown>)).toEqual(['method', 'token']);
    expect(el.textContent).toContain('TXN-XYZ123456789');
  });

  it('blocks double-click during payment processing', () => {
    goToPaymentStep();
    fillValidCardForm();

    const pending$ = new Subject<string>();
    tokenizerSpy.tokenize.and.returnValue(pending$.asObservable());

    const payBtn = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) =>
      b.textContent?.includes('Pay')
    ) as HTMLButtonElement;
    payBtn.click();
    payBtn.click();
    fixture.detectChanges();

    expect(tokenizerSpy.tokenize).toHaveBeenCalledTimes(1);
  });

  it('stays on payment step on 402 declined and allows retry', () => {
    goToPaymentStep();
    fillValidCardForm();

    tokenizerSpy.tokenize.and.returnValue(of('tok_declined'));
    bookingSpy.book.and.returnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 402,
            error: { message: 'Your card was declined' },
          })
      )
    );

    const payBtn = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) =>
      b.textContent?.includes('Pay')
    ) as HTMLButtonElement;
    payBtn.click();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(
      'Payment declined. No money was taken and your seats are still available.'
    );
  });

  it('returns to step 1 and refreshes on 409 conflict, and closes on 404', () => {
    const refreshSpy = jasmine.createSpy('refresh');
    const closedSpy = jasmine.createSpy('closed');
    fixture.componentInstance.booked.subscribe(refreshSpy);
    fixture.componentInstance.closed.subscribe(closedSpy);

    goToPaymentStep();
    fillValidCardForm();

    tokenizerSpy.tokenize.and.returnValue(of('tok_success'));
    bookingSpy.book.and.returnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 409,
            error: { message: 'Only 0 seats left' },
          })
      )
    );

    const payBtn = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) =>
      b.textContent?.includes('Pay')
    ) as HTMLButtonElement;
    payBtn.click();
    fixture.detectChanges();

    expect(refreshSpy).toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('Continue to payment');

    // Now 404 closes modal
    goToPaymentStep();
    fillValidCardForm();
    bookingSpy.book.and.returnValue(
      throwError(() => new HttpErrorResponse({ status: 404, error: { message: 'Not found' } }))
    );
    const payBtn2 = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) =>
      b.textContent?.includes('Pay')
    ) as HTMLButtonElement;
    payBtn2.click();
    fixture.detectChanges();

    expect(closedSpy).toHaveBeenCalled();
    expect(toastSpy.error).toHaveBeenCalled();
  });
});
