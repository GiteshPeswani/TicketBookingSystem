import { HttpErrorResponse } from '@angular/common/http';
import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, catchError, finalize, of, switchMap, tap } from 'rxjs';
import { BookingService } from '../../core/bookings/booking.service';
import { BookingItem } from '../../core/models/event.models';
import { mapApiError } from '../../core/utils/api-error.mapper';
import { ToastService } from '../../shared/ui/toast.service';
import { hasStarted } from '../../shared/utils/event-date.utils';

export type BookingFilterTab = 'ALL' | 'UPCOMING' | 'CANCELLED';

@Injectable()
export class MyBookingsStore {
  private readonly bookingService = inject(BookingService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  readonly items = signal<BookingItem[]>([]);
  readonly filterTab = signal<BookingFilterTab>('ALL');
  readonly page = signal(0);
  readonly size = signal(10);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly totalElements = signal(0);
  readonly totalPages = signal(0);
  readonly cancelInFlight = signal<Set<number>>(new Set());

  // Client-side filter over the currently loaded page only.
  readonly filteredItems = computed(() => {
    const tab = this.filterTab();
    const list = this.items();
    const now = new Date();
    if (tab === 'CANCELLED') {
      return list.filter((b) => b.status === 'CANCELLED');
    }
    if (tab === 'UPCOMING') {
      return list.filter((b) => b.status === 'CONFIRMED' && !hasStarted(b.event.dateTime, now));
    }
    return list;
  });

  private readonly loadTrigger$ = new Subject<number>();

  constructor() {
    this.loadTrigger$
      .pipe(
        tap(() => {
          this.loading.set(true);
          this.error.set(null);
        }),
        switchMap((targetPage) =>
          this.bookingService.getMyBookings(targetPage, this.size()).pipe(
            catchError((err: unknown) => {
              this.error.set(mapApiError(err).message);
              this.loading.set(false);
              return of(null);
            })
          )
        ),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((res) => {
        if (res) {
          this.items.set(res.content);
          this.totalElements.set(res.totalElements);
          this.totalPages.set(res.totalPages);
          this.loading.set(false);
        }
      });
  }

  load(): void {
    this.loadTrigger$.next(this.page());
  }

  setPage(nextPage: number): void {
    if (nextPage < 0) return;
    this.page.set(nextPage);
    this.loadTrigger$.next(nextPage);
  }

  setFilterTab(tab: BookingFilterTab): void {
    this.filterTab.set(tab);
  }

  cancel(bookingId: number): void {
    if (this.cancelInFlight().has(bookingId)) {
      return;
    }

    this.cancelInFlight.update((set) => new Set(set).add(bookingId));

    this.bookingService
      .cancel(bookingId)
      .pipe(
        finalize(() => {
          this.cancelInFlight.update((set) => {
            const next = new Set(set);
            next.delete(bookingId);
            return next;
          });
        })
      )
      .subscribe({
        next: (updated) => {
          this.items.update((list) =>
            list.map((b) => (b.id === updated.id ? updated : b))
          );
          this.toast.success('Booking cancelled. Seats returned to sale.');
        },
        error: (err: unknown) => {
          const msg = mapApiError(err).message;
          this.toast.error(msg);
          if (
            err instanceof HttpErrorResponse &&
            (err.status === 409 || err.status === 404 || err.status === 403)
          ) {
            this.load();
          }
        },
      });
  }
}
