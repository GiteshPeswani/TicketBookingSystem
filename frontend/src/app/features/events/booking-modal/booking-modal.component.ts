import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { finalize } from 'rxjs';
import { BookingService } from '../../../core/bookings/booking.service';
import { Event } from '../../../core/models/event.models';
import { mapApiError } from '../../../core/utils/api-error.mapper';
import { AppButtonComponent } from '../../../shared/ui/app-button.component';
import { ModalComponent } from '../../../shared/ui/modal.component';
import { ToastService } from '../../../shared/ui/toast.service';
import { formatCurrency, formatEventDate } from '../../../shared/utils/event-date.utils';
import { autoPickBest, getTakenSeats } from '../../../shared/utils/seat-layout';
import { SeatMap3dComponent } from '../seat-map-3d/seat-map-3d.component';
import { SeatViewPreviewComponent } from '../seat-view-preview/seat-view-preview.component';

@Component({
  selector: 'app-booking-modal',
  standalone: true,
  imports: [ModalComponent, AppButtonComponent, SeatMap3dComponent, SeatViewPreviewComponent],
  template: `
    <app-modal [open]="open()" title="Book tickets" size="xl" (closed)="closed.emit()">
      @if (event(); as ev) {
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
              <app-button variant="primary" [loading]="loading" (clicked)="confirm()">
                Confirm booking
              </app-button>
            </div>
          </div>
        </div>
      }
    </app-modal>
  `,
})
export class BookingModalComponent {
  private readonly bookingService = inject(BookingService);
  private readonly toast = inject(ToastService);

  readonly event = input<Event | null>(null);
  readonly open = input(false);
  readonly closed = output<void>();
  readonly booked = output<void>();
  readonly refreshRequested = output<void>();

  selectedSeats: string[] = [];
  tickets = 1;
  loading = false;
  errorMessage: string | null = null;

  readonly hoveredSeat = signal<string | null>(null);
  readonly previewOverride = signal<string | null>(null);
  readonly activePreviewSeat = computed(
    () => this.hoveredSeat() ?? this.previewOverride() ?? this.selectedSeats[0] ?? null
  );

  constructor() {
    effect(() => {
      const ev = this.event();
      if (this.open() && ev) {
        const taken = getTakenSeats(ev.id, ev.seatsAvailable);
        this.selectedSeats = autoPickBest(taken, 1);
        this.tickets = 1;
        this.errorMessage = null;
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
}
