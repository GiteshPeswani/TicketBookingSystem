import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize, switchMap } from 'rxjs';
import { BookingService } from '../../../core/bookings/booking.service';
import { BookingResponse, Event, PaymentMethod } from '../../../core/models/event.models';
import { MockTokenizerService } from '../../../core/payments/mock-tokenizer.service';
import { mapApiError } from '../../../core/utils/api-error.mapper';
import { AppButtonComponent } from '../../../shared/ui/app-button.component';
import { ModalComponent } from '../../../shared/ui/modal.component';
import { ToastService } from '../../../shared/ui/toast.service';
import { formatCurrency, formatEventDate } from '../../../shared/utils/event-date.utils';
import {
  formatCardNumber,
  isValidCvv,
  isValidExpiry,
  isValidLuhn,
  isValidUpi,
} from '../../../shared/utils/payment-validators';
import { autoPickBest, getTakenSeats } from '../../../shared/utils/seat-layout';
import { SeatMap3dComponent } from '../seat-map-3d/seat-map-3d.component';
import { SeatViewPreviewComponent } from '../seat-view-preview/seat-view-preview.component';

type BookingStep = 'seats' | 'payment' | 'receipt';

@Component({
  selector: 'app-booking-modal',
  standalone: true,
  imports: [FormsModule, ModalComponent, AppButtonComponent, SeatMap3dComponent, SeatViewPreviewComponent],
  template: `
    <app-modal
      [open]="open()"
      [title]="modalTitle()"
      [size]="step() === 'seats' ? 'xl' : 'md'"
      [disableClose]="loading"
      (closed)="closed.emit()"
    >
      @if (event(); as ev) {
        @if (step() === 'seats') {
          <div class="grid gap-6 lg:grid-cols-12">
            <!-- Preview: top on mobile, right on desktop -->
            <div class="order-1 lg:order-2 lg:col-span-6">
              <app-seat-view-preview
                [eventName]="ev.name"
                [category]="ev.category"
                [selectedSeats]="selectedSeats"
                [previewSeat]="activePreviewSeat()"
                (previewSeatChange)="previewOverride.set($event)"
              />
            </div>

            <!-- Map + Stepper: bottom on mobile, left on desktop -->
            <div class="order-2 flex flex-col gap-4 lg:order-1 lg:col-span-6">
              <div class="rounded-[5px] border border-line bg-paper-dark p-3.5">
                <span class="font-mono text-xs text-muted">{{ ev.eventCode }}</span>
                <h3 class="mt-0.5 font-display text-lg font-bold text-ink">{{ ev.name }}</h3>
                <p class="text-xs text-muted">{{ ev.venue }} &middot; {{ formatDate(ev.dateTime) }}</p>
                <p class="mt-2 font-mono text-xs text-ink">
                  {{ formatMoney(ev.ticketPrice) }} per ticket &middot; {{ ev.seatsAvailable }} available
                </p>
              </div>

              <app-seat-map-3d
                [eventId]="ev.id"
                [category]="ev.category"
                [seatsAvailable]="ev.seatsAvailable"
                [selectedSeats]="selectedSeats"
                (selectedSeatsChange)="onSeatsPicked($event)"
                (hoveredSeatChange)="hoveredSeat.set($event)"
                (limitExceeded)="onLimitExceeded($event)"
              />

              @if (errorMessage) {
                <div
                  role="alert"
                  aria-live="assertive"
                  class="rounded-[5px] border-[1.5px] border-ink bg-tomato px-3.5 py-2.5 text-sm font-medium text-paper"
                >
                  {{ errorMessage }}
                </div>
              }

              <div
                class="flex items-center justify-between rounded-[5px] border-[1.5px] border-ink bg-paper px-4 py-3"
                (keydown.arrowUp)="increment()"
                (keydown.arrowRight)="increment()"
                (keydown.arrowDown)="decrement()"
                (keydown.arrowLeft)="decrement()"
              >
                <div>
                  <span class="block text-sm font-semibold text-ink">Tickets</span>
                  @if (selectedSeats.length > 0) {
                    <span class="font-mono text-[11px] text-muted">
                      {{ selectedSeats.join(', ') }}
                    </span>
                  }
                </div>
                <div class="flex items-center gap-3">
                  <app-button
                    variant="secondary"
                    size="sm"
                    [disabled]="tickets <= 1 || loading"
                    (clicked)="decrement()"
                    aria-label="Decrease tickets"
                  >
                    -
                  </app-button>
                  <span class="min-w-[2ch] text-center font-mono text-lg font-bold" aria-live="polite">
                    {{ tickets }}
                  </span>
                  <app-button
                    variant="secondary"
                    size="sm"
                    [disabled]="tickets >= ev.seatsAvailable || loading"
                    (clicked)="increment()"
                    aria-label="Increase tickets"
                  >
                    +
                  </app-button>
                </div>
              </div>

              <p class="text-[11px] text-muted">
                Seat picks are a preview. Your booking is for {{ tickets }} {{ tickets === 1 ? 'ticket' : 'tickets' }}.
              </p>

              <div class="flex items-center justify-between border-t border-line pt-3">
                <span class="text-sm font-medium text-muted">Total</span>
                <span class="font-mono text-xl font-bold text-ink">{{ formatMoney(totalPrice()) }}</span>
              </div>

              <div class="flex justify-end gap-2.5 pt-1">
                <app-button variant="ghost" [disabled]="loading" (clicked)="closed.emit()">
                  Cancel
                </app-button>
                <app-button variant="primary" [disabled]="loading" (clicked)="proceedToPayment()">
                  Continue to payment
                </app-button>
              </div>
            </div>
          </div>
        } @else if (step() === 'payment') {
          <div class="flex flex-col gap-4">
            <div class="rounded-[5px] border border-line bg-paper-dark p-3.5">
              <div class="flex items-baseline justify-between gap-2">
                <span class="font-display text-base font-bold text-ink">{{ ev.name }}</span>
                <span class="font-mono text-base font-bold text-ink">{{ formatMoney(totalPrice()) }}</span>
              </div>
              <p class="mt-1 font-mono text-xs text-muted">
                {{ tickets }} {{ tickets === 1 ? 'ticket' : 'tickets' }} &middot; {{ ev.venue }}
              </p>
            </div>

            <p class="rounded-[4px] border border-line bg-paper-dark px-3 py-2 font-mono text-[11px] text-muted">
              Demo checkout. No real payment is taken.
            </p>

            @if (errorMessage) {
              <div
                role="alert"
                aria-live="assertive"
                class="rounded-[5px] border-[1.5px] border-ink bg-tomato px-3.5 py-2.5 text-sm font-medium text-paper"
              >
                {{ errorMessage }}
              </div>
            }

            <div class="flex gap-2" role="tablist" aria-label="Payment method">
              <button
                type="button"
                role="tab"
                [attr.aria-selected]="paymentMethod() === 'CARD'"
                [disabled]="loading"
                (click)="setMethod('CARD')"
                class="min-h-[44px] flex-1 rounded-[5px] border-[1.5px] font-mono text-xs font-semibold uppercase transition-colors"
                [class.border-ink]="paymentMethod() === 'CARD'"
                [class.bg-ink]="paymentMethod() === 'CARD'"
                [class.text-paper]="paymentMethod() === 'CARD'"
                [class.border-line]="paymentMethod() !== 'CARD'"
                [class.bg-paper-dark]="paymentMethod() !== 'CARD'"
                [class.text-ink]="paymentMethod() !== 'CARD'"
              >
                Card
              </button>
              <button
                type="button"
                role="tab"
                [attr.aria-selected]="paymentMethod() === 'UPI'"
                [disabled]="loading"
                (click)="setMethod('UPI')"
                class="min-h-[44px] flex-1 rounded-[5px] border-[1.5px] font-mono text-xs font-semibold uppercase transition-colors"
                [class.border-ink]="paymentMethod() === 'UPI'"
                [class.bg-ink]="paymentMethod() === 'UPI'"
                [class.text-paper]="paymentMethod() === 'UPI'"
                [class.border-line]="paymentMethod() !== 'UPI'"
                [class.bg-paper-dark]="paymentMethod() !== 'UPI'"
                [class.text-ink]="paymentMethod() !== 'UPI'"
              >
                UPI
              </button>
            </div>

            @if (paymentMethod() === 'CARD') {
              <div class="flex flex-col gap-3">
                <label class="flex flex-col gap-1 text-xs font-semibold text-ink">
                  <span>Card number</span>
                  <input
                    type="text"
                    autocomplete="off"
                    inputmode="numeric"
                    placeholder="4242 4242 4242 4242"
                    [ngModel]="cardNumber"
                    (ngModelChange)="onCardNumberInput($event)"
                    class="rounded-[5px] border-[1.5px] border-ink bg-paper px-3 py-2 font-mono text-sm font-normal text-ink"
                  />
                </label>

                <div class="grid grid-cols-2 gap-3">
                  <label class="flex flex-col gap-1 text-xs font-semibold text-ink">
                    <span>Expiry (MM/YY)</span>
                    <input
                      type="text"
                      autocomplete="off"
                      placeholder="MM/YY"
                      maxlength="5"
                      [(ngModel)]="expiry"
                      class="rounded-[5px] border-[1.5px] border-ink bg-paper px-3 py-2 font-mono text-sm font-normal text-ink"
                    />
                  </label>
                  <label class="flex flex-col gap-1 text-xs font-semibold text-ink">
                    <span>CVV</span>
                    <input
                      type="password"
                      autocomplete="off"
                      inputmode="numeric"
                      placeholder="123"
                      maxlength="3"
                      [(ngModel)]="cvv"
                      class="rounded-[5px] border-[1.5px] border-ink bg-paper px-3 py-2 font-mono text-sm font-normal text-ink"
                    />
                  </label>
                </div>

                <label class="flex flex-col gap-1 text-xs font-semibold text-ink">
                  <span>Name on card</span>
                  <input
                    type="text"
                    autocomplete="off"
                    placeholder="Priya Nair"
                    [(ngModel)]="cardholderName"
                    class="rounded-[5px] border-[1.5px] border-ink bg-paper px-3 py-2 text-sm font-normal text-ink"
                  />
                </label>

                <p class="font-mono text-[11px] text-muted">
                  Test card: 4242 4242 4242 4242 pays &middot; 4000 0000 0000 0002 declines.
                </p>
              </div>
            } @else {
              <div class="flex flex-col gap-3">
                <label class="flex flex-col gap-1 text-xs font-semibold text-ink">
                  <span>UPI ID</span>
                  <input
                    type="text"
                    autocomplete="off"
                    placeholder="priya@okaxis"
                    [(ngModel)]="upiId"
                    class="rounded-[5px] border-[1.5px] border-ink bg-paper px-3 py-2 font-mono text-sm font-normal text-ink"
                  />
                </label>
                <p class="font-mono text-[11px] text-muted">
                  Test UPI: any valid ID like priya&#64;okaxis pays &middot; fail&#64;bank declines.
                </p>
              </div>
            }

            <div class="flex justify-between gap-2.5 border-t border-line pt-3">
              <app-button variant="secondary" [disabled]="loading" (clicked)="backToSeats()">
                Back
              </app-button>
              <app-button
                variant="primary"
                [loading]="loading"
                [disabled]="!isPaymentFormValid()"
                (clicked)="pay()"
              >
                Pay {{ formatMoney(totalPrice()) }}
              </app-button>
            </div>
          </div>
        } @else if (receipt(); as done) {
          <div class="flex flex-col gap-4">
            <div class="rounded-[5px] border-[1.5px] border-ink bg-paper-dark p-4">
              <span class="inline-block rounded-[3px] border border-ink bg-mustard px-2 py-0.5 font-mono text-[11px] font-semibold uppercase text-[#1B1A17]">
                Booked
              </span>
              <h3 class="mt-2 font-display text-xl font-bold text-ink">{{ done.eventName }}</h3>
              <dl class="mt-3 space-y-1.5 font-mono text-xs">
                <div class="flex justify-between">
                  <dt class="text-muted">Booking ID</dt>
                  <dd class="font-bold text-ink">BKG-{{ String(done.id).padStart(4, '0') }}</dd>
                </div>
                <div class="flex justify-between">
                  <dt class="text-muted">Tickets</dt>
                  <dd class="text-ink">{{ done.tickets }}</dd>
                </div>
                <div class="flex justify-between">
                  <dt class="text-muted">Amount paid</dt>
                  <dd class="font-bold text-ink">{{ formatMoney(done.totalPrice) }}</dd>
                </div>
                @if (done.transactionRef) {
                  <div class="flex justify-between">
                    <dt class="text-muted">Transaction ref</dt>
                    <dd class="font-bold text-ink">{{ done.transactionRef }}</dd>
                  </div>
                }
              </dl>
            </div>

            <div class="flex justify-end">
              <app-button variant="primary" (clicked)="closed.emit()">Done</app-button>
            </div>
          </div>
        }
      }
    </app-modal>
  `,
})
export class BookingModalComponent {
  private readonly bookingService = inject(BookingService);
  private readonly tokenizer = inject(MockTokenizerService);
  private readonly toast = inject(ToastService);

  readonly String = String;

  readonly event = input<Event | null>(null);
  readonly open = input(false);
  readonly closed = output<void>();
  readonly booked = output<void>();
  readonly refreshRequested = output<void>();

  readonly step = signal<BookingStep>('seats');
  readonly paymentMethod = signal<PaymentMethod>('CARD');
  readonly receipt = signal<BookingResponse | null>(null);

  selectedSeats: string[] = [];
  tickets = 1;
  loading = false;
  errorMessage: string | null = null;

  cardNumber = '';
  expiry = '';
  cvv = '';
  cardholderName = '';
  upiId = '';

  readonly hoveredSeat = signal<string | null>(null);
  readonly previewOverride = signal<string | null>(null);
  readonly activePreviewSeat = computed(
    () => this.hoveredSeat() ?? this.previewOverride() ?? this.selectedSeats[0] ?? null
  );
  readonly modalTitle = computed(() => {
    switch (this.step()) {
      case 'payment':
        return 'Checkout';
      case 'receipt':
        return 'Ticket confirmed';
      default:
        return 'Book tickets';
    }
  });

  constructor() {
    effect(() => {
      const ev = this.event();
      if (this.open() && ev) {
        const taken = getTakenSeats(ev.id, ev.seatsAvailable);
        this.selectedSeats = autoPickBest(taken, 1);
        this.tickets = 1;
        this.errorMessage = null;
        this.step.set('seats');
        this.receipt.set(null);
        this.clearPaymentFields();
        this.hoveredSeat.set(null);
        this.previewOverride.set(null);
      }
    });
  }

  onSeatsPicked(seats: string[]): void {
    this.selectedSeats = seats;
    if (seats.length > 0) {
      this.tickets = seats.length;
    }
    this.previewOverride.set(seats[0] ?? null);
  }

  onLimitExceeded(max: number): void {
    this.toast.error(`Only ${max} seats left for this event.`);
  }

  increment(): void {
    const ev = this.event();
    if (!ev || this.tickets >= ev.seatsAvailable) return;
    this.tickets++;

    const taken = getTakenSeats(ev.id, ev.seatsAvailable);
    const unavailable = new Set<string>([...taken, ...this.selectedSeats]);
    const extra = autoPickBest(unavailable, 1);
    if (extra.length > 0) {
      this.selectedSeats = [...this.selectedSeats, extra[0]];
    }
  }

  decrement(): void {
    if (this.tickets <= 1) return;
    this.tickets--;
    if (this.selectedSeats.length > this.tickets) {
      this.selectedSeats = this.selectedSeats.slice(0, this.tickets);
    }
  }

  totalPrice(): number {
    const price = this.event()?.ticketPrice ?? 0;
    return price * this.tickets;
  }

  formatMoney(amount: number): string {
    return formatCurrency(amount);
  }

  formatDate(iso: string): string {
    return formatEventDate(iso);
  }

  proceedToPayment(): void {
    this.errorMessage = null;
    this.step.set('payment');
  }

  backToSeats(): void {
    if (this.loading) return;
    this.errorMessage = null;
    this.step.set('seats');
  }

  setMethod(method: PaymentMethod): void {
    this.errorMessage = null;
    this.paymentMethod.set(method);
  }

  onCardNumberInput(raw: string): void {
    this.cardNumber = formatCardNumber(raw);
  }

  isPaymentFormValid(): boolean {
    if (this.paymentMethod() === 'CARD') {
      return (
        isValidLuhn(this.cardNumber) &&
        isValidExpiry(this.expiry) &&
        isValidCvv(this.cvv) &&
        this.cardholderName.trim().length > 0
      );
    }
    return isValidUpi(this.upiId);
  }

  pay(): void {
    const ev = this.event();
    if (!ev || this.loading || !this.isPaymentFormValid()) {
      return;
    }

    const method = this.paymentMethod();
    const details =
      method === 'CARD'
        ? {
            cardNumber: this.cardNumber,
            expiry: this.expiry,
            cvv: this.cvv,
            cardholderName: this.cardholderName,
          }
        : { upiId: this.upiId };

    this.loading = true;
    this.errorMessage = null;

    this.tokenizer
      .tokenize(method, details)
      .pipe(
        switchMap((token) => this.bookingService.book(ev.id, this.tickets, { method, token })),
        finalize(() => {
          this.loading = false;
          this.clearPaymentFields();
        })
      )
      .subscribe({
        next: (res) => {
          this.toast.success(`Booked ${res.tickets} ticket(s) for ${res.eventName}.`);
          this.receipt.set(res);
          this.step.set('receipt');
          this.booked.emit();
        },
        error: (err: unknown) => {
          const mapped = mapApiError(err);
          const msg = mapped.message;

          if (err instanceof HttpErrorResponse && err.status === 402) {
            this.errorMessage = 'Payment declined. No money was taken and your seats are still available.';
            return;
          }

          if (err instanceof HttpErrorResponse && err.status === 409) {
            this.errorMessage = msg;
            this.step.set('seats');
            this.booked.emit();
            this.refreshRequested.emit();
            return;
          }

          if (err instanceof HttpErrorResponse && err.status === 404) {
            this.toast.error(msg);
            this.refreshRequested.emit();
            this.closed.emit();
            return;
          }

          this.errorMessage = msg;
        },
      });
  }

  confirm(): void {
    const ev = this.event();
    if (!ev || this.loading) {
      return;
    }

    this.loading = true;
    this.errorMessage = null;

    this.bookingService
      .book(ev.id, this.tickets)
      .pipe(finalize(() => (this.loading = false)))
      .subscribe({
        next: (res) => {
          this.toast.success(`Booked ${res.tickets} ticket(s) for ${res.eventName}.`);
          this.booked.emit();
          this.closed.emit();
        },
        error: (err: unknown) => {
          const mapped = mapApiError(err);
          const msg = mapped.message;

          if (
            err instanceof HttpErrorResponse &&
            err.status === 409 &&
            !/sold out|already started/i.test(msg)
          ) {
            this.errorMessage = msg;
            this.refreshRequested.emit();
            return;
          }

          this.toast.error(msg);
          this.refreshRequested.emit();
          this.closed.emit();
        },
      });
  }

  private clearPaymentFields(): void {
    this.cardNumber = '';
    this.expiry = '';
    this.cvv = '';
    this.cardholderName = '';
    this.upiId = '';
  }
}
