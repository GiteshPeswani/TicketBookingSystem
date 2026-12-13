import { Component, computed, effect, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Category, EventFilters } from '../../../core/models/event.models';
import { AppButtonComponent } from '../../../shared/ui/app-button.component';

const CATEGORIES: Category[] = ['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE'];

@Component({
  selector: 'app-event-filter-bar',
  standalone: true,
  imports: [FormsModule, AppButtonComponent],
  template: `
    <div class="rounded-[6px] border-[1.5px] border-ink bg-paper-dark p-4 shadow-hard">
      <div class="flex items-center justify-between md:hidden">
        <button
          type="button"
          (click)="mobileExpanded.set(!mobileExpanded())"
          [attr.aria-expanded]="mobileExpanded()"
          class="flex items-center gap-2 text-sm font-semibold text-ink"
        >
          <span>Filters</span>
          @if (activeCount() > 0) {
            <span class="rounded-[3px] border border-ink bg-mustard px-1.5 py-0.5 font-mono text-xs">
              {{ activeCount() }}
            </span>
          }
        </button>
        <span class="font-mono text-xs text-muted">
          {{ mobileExpanded() ? 'Hide' : 'Show' }}
        </span>
      </div>

      <div [class.hidden]="!mobileExpanded()" class="mt-4 md:mt-0 md:block">
        <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label class="flex flex-col gap-1 text-xs font-semibold text-ink">
            <span>Event name</span>
            <input
              type="text"
              placeholder="Search title..."
              [ngModel]="filters().name ?? ''"
              (ngModelChange)="onTextChange('name', $event)"
              class="rounded-[5px] border-[1.5px] border-ink bg-paper px-3 py-2 text-sm font-normal text-ink placeholder:text-muted/70"
            />
          </label>

          <label class="flex flex-col gap-1 text-xs font-semibold text-ink">
            <span>Venue</span>
            <input
              type="text"
              placeholder="Search venue..."
              [ngModel]="filters().venue ?? ''"
              (ngModelChange)="onTextChange('venue', $event)"
              class="rounded-[5px] border-[1.5px] border-ink bg-paper px-3 py-2 text-sm font-normal text-ink placeholder:text-muted/70"
            />
          </label>

          <label class="flex flex-col gap-1 text-xs font-semibold text-ink">
            <span>Category</span>
            <select
              [ngModel]="filters().category ?? ''"
              (ngModelChange)="onInstantChange({ category: $event })"
              class="rounded-[5px] border-[1.5px] border-ink bg-paper px-3 py-2 text-sm font-normal text-ink"
            >
              <option value="">All categories</option>
              @for (cat of categories; track cat) {
                <option [value]="cat">{{ cat }}</option>
              }
            </select>
          </label>

          <div class="grid grid-cols-2 gap-2">
            <label class="flex flex-col gap-1 text-xs font-semibold text-ink">
              <span>Min price</span>
              <input
                type="number"
                min="0"
                placeholder="0"
                [ngModel]="filters().minPrice ?? null"
                (ngModelChange)="onPriceChange('minPrice', $event)"
                class="rounded-[5px] border-[1.5px] border-ink bg-paper px-2.5 py-2 font-mono text-sm font-normal text-ink"
              />
            </label>
            <label class="flex flex-col gap-1 text-xs font-semibold text-ink">
              <span>Max price</span>
              <input
                type="number"
                min="0"
                placeholder="Any"
                [ngModel]="filters().maxPrice ?? null"
                (ngModelChange)="onPriceChange('maxPrice', $event)"
                class="rounded-[5px] border-[1.5px] border-ink bg-paper px-2.5 py-2 font-mono text-sm font-normal text-ink"
              />
            </label>
          </div>

          <label class="flex flex-col gap-1 text-xs font-semibold text-ink">
            <span>Date from (UTC)</span>
            <input
              type="date"
              [ngModel]="filters().dateFrom ?? ''"
              (ngModelChange)="onInstantChange({ dateFrom: $event || undefined })"
              class="rounded-[5px] border-[1.5px] border-ink bg-paper px-3 py-2 font-mono text-sm font-normal text-ink"
            />
          </label>

          <label class="flex flex-col gap-1 text-xs font-semibold text-ink">
            <span>Date to (UTC)</span>
            <input
              type="date"
              [ngModel]="filters().dateTo ?? ''"
              (ngModelChange)="onInstantChange({ dateTo: $event || undefined })"
              class="rounded-[5px] border-[1.5px] border-ink bg-paper px-3 py-2 font-mono text-sm font-normal text-ink"
            />
          </label>

          <div class="flex items-end sm:col-span-2">
            <app-button
              variant="secondary"
              size="sm"
              [disabled]="!hasActiveFilters()"
              (clicked)="clear.emit()"
            >
              Clear filters
              @if (activeCount() > 0) {
                <span class="font-mono text-xs">({{ activeCount() }})</span>
              }
            </app-button>
          </div>
        </div>

        @if (validationError) {
          <p role="alert" aria-live="polite" class="mt-3 text-xs font-medium text-tomato">
            {{ validationError }}
          </p>
        }
      </div>
    </div>
  `,
})
export class EventFilterBarComponent {
  readonly filters = input<EventFilters>({});
  readonly filtersChange = output<{ patch: Partial<EventFilters>; debounce: boolean }>();
  readonly invalidChange = output<boolean>();
  readonly clear = output<void>();

  readonly categories = CATEGORIES;
  readonly mobileExpanded = signal(false);

  validationError: string | null = null;

  readonly activeCount = computed(() => {
    const f = this.filters();
    let count = 0;
    if (f.name?.trim()) count++;
    if (f.venue?.trim()) count++;
    if (f.category) count++;
    if (f.dateFrom) count++;
    if (f.dateTo) count++;
    if (f.minPrice !== null && f.minPrice !== undefined) count++;
    if (f.maxPrice !== null && f.maxPrice !== undefined) count++;
    return count;
  });

  readonly hasActiveFilters = computed(() => this.activeCount() > 0);

  constructor() {
    effect(() => {
      this.validationError = this.computeValidationError(this.filters());
      this.invalidChange.emit(this.validationError !== null);
    });
  }

  onTextChange(field: 'name' | 'venue', value: string): void {
    this.filtersChange.emit({ patch: { [field]: value }, debounce: true });
  }

  onInstantChange(patch: Partial<EventFilters>): void {
    this.filtersChange.emit({ patch, debounce: false });
  }

  onPriceChange(field: 'minPrice' | 'maxPrice', value: number | string | null): void {
    const parsed = value === '' || value === null || value === undefined ? null : Number(value);
    this.filtersChange.emit({ patch: { [field]: parsed }, debounce: false });
  }

  private computeValidationError(f: EventFilters): string | null {
    if (f.minPrice !== null && f.minPrice !== undefined && f.minPrice < 0) {
      return 'Minimum price cannot be negative.';
    }
    if (f.maxPrice !== null && f.maxPrice !== undefined && f.maxPrice < 0) {
      return 'Maximum price cannot be negative.';
    }
    if (
      f.minPrice !== null &&
      f.minPrice !== undefined &&
      f.maxPrice !== null &&
      f.maxPrice !== undefined &&
      f.minPrice > f.maxPrice
    ) {
      return 'Minimum price cannot exceed maximum price.';
    }
    if (f.dateFrom && f.dateTo && f.dateTo < f.dateFrom) {
      return 'End date cannot be before start date.';
    }
    return null;
  }
}
