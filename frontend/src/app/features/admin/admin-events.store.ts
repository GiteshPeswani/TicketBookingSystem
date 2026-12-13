import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, catchError, of, switchMap, tap } from 'rxjs';
import { EventService } from '../../core/events/event.service';
import { Event } from '../../core/models/event.models';
import { mapApiError } from '../../core/utils/api-error.mapper';

@Injectable()
export class AdminEventsStore {
  private readonly eventService = inject(EventService);
  private readonly destroyRef = inject(DestroyRef);

  readonly items = signal<Event[]>([]);
  readonly page = signal(0);
  readonly size = signal(10);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly totalElements = signal(0);
  readonly totalPages = signal(0);

  private readonly loadTrigger$ = new Subject<number>();

  constructor() {
    this.loadTrigger$
      .pipe(
        tap(() => {
          this.loading.set(true);
          this.error.set(null);
        }),
        switchMap((targetPage) =>
          this.eventService.list(targetPage, this.size()).pipe(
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

  refresh(): void {
    this.loadTrigger$.next(this.page());
  }

  handleDeleted(): void {
    if (this.items().length <= 1 && this.page() > 0) {
      this.setPage(this.page() - 1);
      return;
    }
    this.refresh();
  }
}
