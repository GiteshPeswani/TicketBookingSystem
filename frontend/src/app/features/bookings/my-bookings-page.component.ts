import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BookingItem } from '../../core/models/event.models';
import { AppButtonComponent } from '../../shared/ui/app-button.component';
import { ModalComponent } from '../../shared/ui/modal.component';
import { TicketCardComponent } from '../../shared/ui/ticket-card.component';
import { getCancelState } from '../../shared/utils/cancel-rules';
import { formatCurrency, formatEventDate } from '../../shared/utils/event-date.utils';
import { BookingFilterTab, MyBookingsStore } from './my-bookings.store';

@Component({
  selector: 'app-my-bookings-page',
  standalone: true,
  imports: [RouterLink, AppButtonComponent, ModalComponent, TicketCardComponent],
  providers: [MyBookingsStore],
  template: `
    <section class="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:py-10">
      <div class="flex flex-wrap items-end justify-between gap-4 border-b-[1.5px] border-line pb-5">
        <div>
          <h1 class="font-display text-[clamp(1.75rem,3vw,2.25rem)] font-bold text-ink">Your tickets</h1>
          <p class="mt-1 text-sm text-muted">Confirmed passes and cancelled stubs.</p>
        </div>
        <span class="font-mono text-xs font-medium text-muted">
          {{ store.totalElements() }} {{ store.totalElements() === 1 ? 'booking' : 'bookings' }}
        </span>
      </div>

      <!-- Client-side filter chips over the loaded page -->
      <div class="mt-6 flex flex-wrap gap-2" role="tablist" aria-label="Filter bookings">
        @for (tab of tabs; track tab.key) {
          <button
            type="button"
            role="tab"
            [attr.aria-selected]="store.filterTab() === tab.key"
            (click)="store.setFilterTab(tab.key)"
            class="rounded-[5px] border-[1.5px] px-3 py-1.5 font-mono text-xs font-semibold transition-colors"
            [class.border-ink]="store.filterTab() === tab.key"
            [class.bg-ink]="store.filterTab() === tab.key"
            [class.text-paper]="store.filterTab() === tab.key"
            [class.border-line]="store.filterTab() !== tab.key"
            [class.bg-paper-dark]="store.filterTab() !== tab.key"
            [class.text-ink]="store.filterTab() !== tab.key"
          >
            {{ tab.label }}
          </button>
        }
      </div>

      <div class="mt-6">
        @if (store.loading()) {
          <div class="space-y-4" aria-busy="true" aria-label="Loading bookings">
            @for (slot of [1, 2, 3]; track slot) {
              <app-ticket-card>
                <div ticket-body class="animate-pulse space-y-2.5">
                  <div class="h-4 w-24 rounded bg-line"></div>
                  <div class="h-6 w-1/2 rounded bg-line"></div>
                </div>
                <div ticket-stub class="flex animate-pulse justify-between">
                  <div class="h-5 w-24 rounded bg-line"></div>
                  <div class="h-8 w-20 rounded bg-line"></div>
                </div>
              </app-ticket-card>
            }
          </div>
        } @else if (store.error()) {
          <div role="alert" class="rounded-[6px] border-[1.5px] border-ink bg-paper-dark p-8 text-center shadow-hard">
            <p class="font-display text-xl font-bold text-ink">Couldn't load your tickets.</p>
            <p class="mt-1.5 text-sm text-tomato">{{ store.error() }}</p>
            <div class="mt-5">
              <app-button variant="primary" (clicked)="store.load()">Retry</app-button>
            </div>
          </div>
        } @else if (store.filteredItems().length === 0) {
          <div class="rounded-[6px] border-[1.5px] border-ink bg-paper-dark p-10 text-center shadow-hard">
            <p class="font-display text-xl font-bold text-ink">No tickets yet.</p>
            <p class="mt-1.5 text-sm text-muted">Browse upcoming events to reserve your seat.</p>
            <div class="mt-5">
              <a routerLink="/events">
                <app-button variant="primary">Browse events</app-button>
              </a>
            </div>
          </div>
        } @else {
          <div class="space-y-5">
            @for (booking of store.filteredItems(); track booking.id) {
              <div [class.opacity-70]="booking.status === 'CANCELLED'" class="relative">
                <app-ticket-card>
                  <div ticket-body class="relative flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <span class="inline-block rounded-[3px] border border-ink bg-mustard px-2 py-0.5 font-mono text-[11px] font-semibold uppercase text-[#1B1A17]">
                        {{ booking.event.category }}
                      </span>
                      <h2 class="mt-2 font-display text-xl font-bold text-ink">
                        {{ booking.event.name }}
                      </h2>
                      <p class="mt-1 text-sm text-muted">
                        {{ booking.event.venue }} &middot; {{ formatDate(booking.event.dateTime) }}
                      </p>
                    </div>

                    @if (booking.status === 'CANCELLED') {
                      <span class="-rotate-6 rounded-[4px] border-2 border-tomato px-2.5 py-0.5 font-mono text-xs font-bold uppercase tracking-wider text-tomato">
                        Cancelled
                      </span>
                    } @else {
                      <span class="rounded-[4px] border-[1.5px] border-ink px-2.5 py-0.5 font-mono text-xs font-semibold uppercase text-ink">
                        Confirmed
                      </span>
                    }
                  </div>

                  <div ticket-stub class="flex flex-wrap items-center justify-between gap-4">
                    <div class="flex flex-wrap items-center gap-6 text-xs">
                      <div>
                        <span class="block font-mono uppercase text-muted">Booking ID</span>
                        <span class="font-mono font-bold text-ink">{{ formatBookingCode(booking.id) }}</span>
                      </div>
                      <div>
                        <span class="block font-mono uppercase text-muted">Tickets</span>
                        <span class="font-mono font-semibold text-ink">{{ booking.tickets }}</span>
                      </div>
                      <div>
                        <span class="block font-mono uppercase text-muted">Total</span>
                        <span class="font-mono font-bold text-ink">{{ formatMoney(booking.totalPrice) }}</span>
                      </div>
                      <div>
                        <span class="block font-mono uppercase text-muted">Booked</span>
                        <span class="font-mono text-ink">{{ formatDate(booking.bookedAt) }}</span>
                      </div>
                      @if (booking.paymentStatus === 'PAID') {
                        <div>
                          <span class="block font-mono uppercase text-muted">Payment</span>
                          <span class="inline-flex items-center gap-1.5 rounded-[3px] border border-ink px-2 py-0.5 font-mono text-[11px] font-semibold text-ink">
                            PAID
                            @if (booking.transactionRef) {
                              <span class="text-muted">{{ booking.transactionRef }}</span>
                            }
                          </span>
                        </div>
                      } @else if (booking.paymentStatus === 'REFUNDED') {
                        <div>
                          <span class="block font-mono uppercase text-muted">Payment</span>
                          <span class="inline-block rounded-[3px] border border-ink bg-mustard px-2 py-0.5 font-mono text-[11px] font-semibold text-[#1B1A17]">
                            Refunded
                          </span>
                        </div>
                      }
                    </div>

                    <div>
                      @if (cancelState(booking).canCancel) {
                        <app-button
                          variant="ghost"
                          size="sm"
                          [loading]="store.cancelInFlight().has(booking.id)"
                          (clicked)="openCancelConfirm(booking)"
                        >
                          Cancel
                        </app-button>
                      } @else if (booking.status === 'CONFIRMED') {
                        <span class="font-mono text-xs text-muted">Attended / Past</span>
                      }
                    </div>
                  </div>
                </app-ticket-card>
              </div>
            }
          </div>

          @if (store.totalPages() > 1) {
            <div class="mt-8 flex items-center justify-between border-t-[1.5px] border-line pt-5">
              <app-button
                variant="secondary"
                size="sm"
                [disabled]="store.page() === 0"
                (clicked)="store.setPage(store.page() - 1)"
              >
                Previous
              </app-button>
              <span class="font-mono text-xs text-muted">
                Page {{ store.page() + 1 }} of {{ store.totalPages() }}
              </span>
              <app-button
                variant="secondary"
                size="sm"
                [disabled]="store.page() + 1 >= store.totalPages()"
                (clicked)="store.setPage(store.page() + 1)"
              >
                Next
              </app-button>
            </div>
          }
        }
      </div>

      <app-modal [open]="cancelModalOpen()" title="Cancel booking" (closed)="closeCancelConfirm()">
        @if (selectedForCancel; as target) {
          <p class="text-sm text-ink">
            Cancel <strong>{{ target.tickets }}</strong>
            {{ target.tickets === 1 ? 'ticket' : 'tickets' }} for
            <strong>{{ target.event.name }}</strong>? The seats go back on sale.
            @if (target.paymentStatus === 'PAID') {
              <span> Your payment will be refunded.</span>
            }
          </p>
          <div class="mt-6 flex justify-end gap-2.5">
            <app-button variant="secondary" (clicked)="closeCancelConfirm()">Keep booking</app-button>
            <app-button
              variant="danger"
              [loading]="store.cancelInFlight().has(target.id)"
              (clicked)="confirmCancel()"
            >
              Cancel booking
            </app-button>
          </div>
        }
      </app-modal>
    </section>
  `,
})
export class MyBookingsPageComponent implements OnInit {
  readonly store = inject(MyBookingsStore);
  readonly cancelModalOpen = signal(false);
  selectedForCancel: BookingItem | null = null;

  readonly tabs: { key: BookingFilterTab; label: string }[] = [
    { key: 'ALL', label: 'All' },
    { key: 'UPCOMING', label: 'Upcoming' },
    { key: 'CANCELLED', label: 'Cancelled' },
  ];

  ngOnInit(): void {
    this.store.load();
  }

  cancelState(booking: BookingItem) {
    return getCancelState(booking, new Date());
  }

  openCancelConfirm(booking: BookingItem): void {
    this.selectedForCancel = booking;
    this.cancelModalOpen.set(true);
  }

  closeCancelConfirm(): void {
    this.cancelModalOpen.set(false);
    this.selectedForCancel = null;
  }

  confirmCancel(): void {
    if (!this.selectedForCancel) return;
    const id = this.selectedForCancel.id;
    this.cancelModalOpen.set(false);
    this.selectedForCancel = null;
    this.store.cancel(id);
  }

  formatBookingCode(id: number): string {
    return `BKG-${String(id).padStart(4, '0')}`;
  }

  formatMoney(amount: number): string {
    return formatCurrency(amount);
  }

  formatDate(iso: string): string {
    return formatEventDate(iso);
  }
}
