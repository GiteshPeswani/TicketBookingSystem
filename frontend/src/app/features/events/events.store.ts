import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, catchError, debounceTime, filter, merge, of, switchMap, tap } from 'rxjs';
import { EventService } from '../../core/events/event.service';
import { Category, Event, EventFilters } from '../../core/models/event.models';
import { mapApiError } from '../../core/utils/api-error.mapper';

interface LoadTrigger {
  filters: EventFilters;
  page: number;
}

@Injectable()
export class EventsStore {
  private readonly eventService = inject(EventService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  readonly filters = signal<EventFilters>({});
  readonly page = signal(0);
  readonly size = signal(10);
  readonly results = signal<Event[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly totalElements = signal(0);
  readonly totalPages = signal(0);

  private filtersInvalid = false;
  private readonly instantTrigger$ = new Subject<LoadTrigger>();
  private readonly debouncedTrigger$ = new Subject<LoadTrigger>();

  init(): void {
    const params = this.route.snapshot.queryParamMap;
    const initialFilters: EventFilters = {
      name: params.get('name') ?? undefined,
      venue: params.get('venue') ?? undefined,
      category: (params.get('category') as Category | null) ?? undefined,
      dateFrom: params.get('dateFrom') ?? undefined,
      dateTo: params.get('dateTo') ?? undefined,
      minPrice: params.get('minPrice') ? Number(params.get('minPrice')) : null,
      maxPrice: params.get('maxPrice') ? Number(params.get('maxPrice')) : null,
    };
    const rawPage = Number(params.get('page') ?? 0);
    const initialPage = Number.isFinite(rawPage) && rawPage >= 0 ? rawPage : 0;

    this.filters.set(initialFilters);
    this.page.set(initialPage);

    merge(
      this.instantTrigger$,
      this.debouncedTrigger$.pipe(debounceTime(350))
    )
      .pipe(
        filter(() => !this.filtersInvalid),
        tap(() => {
          this.loading.set(true);
          this.error.set(null);
        }),
        switchMap(({ filters, page }) =>
          this.eventService.load(filters, page, this.size()).pipe(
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
          this.results.set(res.content);
          this.totalElements.set(res.totalElements);
          this.totalPages.set(res.totalPages);
          this.loading.set(false);
        }
      });

    this.instantTrigger$.next({ filters: initialFilters, page: initialPage });
  }

  setFiltersInvalid(invalid: boolean): void {
    this.filtersInvalid = invalid;
  }

  updateFilters(partial: Partial<EventFilters>, debounceText = true): void {
    const nextFilters = { ...this.filters(), ...partial };
    this.filters.set(nextFilters);
    this.page.set(0);
    this.syncUrl(nextFilters, 0);

    if (this.filtersInvalid) {
      return;
    }

    const trigger: LoadTrigger = { filters: nextFilters, page: 0 };
    if (debounceText) {
      this.debouncedTrigger$.next(trigger);
    } else {
      this.instantTrigger$.next(trigger);
    }
  }

  setPage(nextPage: number): void {
    if (nextPage < 0) return;
    this.page.set(nextPage);
    this.syncUrl(this.filters(), nextPage);
    this.instantTrigger$.next({ filters: this.filters(), page: nextPage });
  }

  clearFilters(): void {
    this.filtersInvalid = false;
    this.filters.set({});
    this.page.set(0);
    this.syncUrl({}, 0);
    this.instantTrigger$.next({ filters: {}, page: 0 });
  }

  refresh(): void {
    this.instantTrigger$.next({ filters: this.filters(), page: this.page() });
  }

  private syncUrl(f: EventFilters, page: number): void {
    const queryParams: Record<string, string | number | null> = {
      name: f.name?.trim() ? f.name.trim() : null,
      venue: f.venue?.trim() ? f.venue.trim() : null,
      category: f.category ? f.category : null,
      dateFrom: f.dateFrom ? f.dateFrom : null,
      dateTo: f.dateTo ? f.dateTo : null,
      minPrice: f.minPrice !== null && f.minPrice !== undefined ? f.minPrice : null,
      maxPrice: f.maxPrice !== null && f.maxPrice !== undefined ? f.maxPrice : null,
      page: page > 0 ? page : null,
    };
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams,
      replaceUrl: true,
    });
  }
}
