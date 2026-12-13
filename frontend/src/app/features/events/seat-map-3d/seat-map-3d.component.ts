import { Component, computed, input, output, signal } from '@angular/core';
import { Category } from '../../../core/models/event.models';
import {
  AISLE_AFTER_COL,
  SEAT_ROWS,
  SEATS_PER_ROW,
  getTakenSeats,
} from '../../../shared/utils/seat-layout';

/**
 * Interactive 8x10 tilted 3D auditorium seat map (or curved stadium bowl for SPORTS)
 * with keyboard arrow navigation.
 */
@Component({
  selector: 'app-seat-map-3d',
  standalone: true,
  template: `
    <div class="rounded-[6px] border-[1.5px] border-ink bg-paper-dark p-3.5">
      <div class="mb-2 flex items-center justify-between font-mono text-[11px] text-muted">
        <span>{{ isStadium() ? 'STADIUM BOWL (80 SEATS)' : 'AUDITORIUM MAP (80 SEATS)' }}</span>
        <span>{{ selectedSeats().length }}/{{ maxSelectable() }} picked</span>
      </div>

      <div class="overflow-x-auto py-2" style="perspective: 900px;">
        <div
          class="mx-auto flex w-fit flex-col items-center gap-1.5"
          [style.transform]="
            isStadium()
              ? 'perspective(900px) rotateX(34deg)'
              : 'perspective(900px) rotateX(28deg)'
          "
          style="transform-style: preserve-3d;"
        >
          @if (isStadium()) {
            <div
              class="relative mb-3.5 flex h-20 w-[92%] items-center justify-center overflow-hidden rounded-[999px] border-2 border-ink shadow-hard-sm"
              style="background: repeating-linear-gradient(90deg, #2D6A4F 0px, #2D6A4F 14px, #357A5B 14px, #357A5B 28px);"
            >
              <!-- Outer boundary oval -->
              <span class="pointer-events-none absolute inset-1.5 rounded-[999px] border border-[#F4EDE0]/70"></span>
              <!-- Inner 30-yard circle -->
              <span class="pointer-events-none absolute h-12 w-24 rounded-[999px] border border-dashed border-[#F4EDE0]/55"></span>
              <!-- Center pitch strip -->
              <span class="pointer-events-none absolute h-3.5 w-10 rounded-[2px] border border-[#F4EDE0]/70 bg-[#D8CDB8]/80"></span>
              <span class="relative rounded-[3px] border border-ink bg-mustard px-2 py-0.5 font-mono text-[9px] font-bold tracking-widest text-ink">
                STADIUM FIELD
              </span>
            </div>
          } @else {
            <div
              class="mb-2.5 w-4/5 rounded-t-[10px] border-[1.5px] border-ink bg-mustard py-1 text-center font-mono text-[10px] font-bold tracking-widest text-ink shadow-hard-sm"
            >
              STAGE / SCREEN
            </div>
          }

          @for (row of rows; track row; let rIdx = $index) {
            <div
              class="flex items-center gap-1"
              [style.transform]="
                isStadium() ? 'translateZ(' + rIdx * 4 + 'px)' : 'none'
              "
            >
              <span class="w-4 font-mono text-[10px] font-bold text-muted">{{ row }}</span>
              <div class="flex items-center gap-1">
                @for (col of cols; track col) {
                  @if (col === aisleAfterCol + 1) {
                    <span class="w-3" aria-hidden="true"></span>
                  }
                  <button
                    type="button"
                    [attr.data-seat-id]="seatId(row, col)"
                    [attr.aria-label]="seatAriaLabel(row, col)"
                    [attr.aria-pressed]="isSelected(seatId(row, col))"
                    [attr.aria-disabled]="isTaken(seatId(row, col))"
                    [attr.tabindex]="focusedSeat() === seatId(row, col) ? 0 : -1"
                    [title]="'Row ' + row + ', Seat ' + col"
                    [style.transform]="isStadium() ? stadiumArcTransform(col) : null"
                    (click)="onSeatClick(seatId(row, col))"
                    (keydown)="onKeyDown($event, rIdx, col)"
                    (mouseenter)="onHover(seatId(row, col))"
                    (mouseleave)="onHover(null)"
                    class="h-6 w-6 rounded-t-[4px] rounded-b-[2px] border-[1.5px] font-mono text-[10px] font-semibold transition-transform duration-100 motion-reduce:transition-none"
                    [class.border-ink]="!isTaken(seatId(row, col))"
                    [class.bg-tomato]="isSelected(seatId(row, col))"
                    [class.text-paper]="isSelected(seatId(row, col))"
                    [class.shadow-hard-sm]="!isTaken(seatId(row, col))"
                    [class.-translate-y-0.5]="isSelected(seatId(row, col))"
                    [class.bg-paper]="!isTaken(seatId(row, col)) && !isSelected(seatId(row, col))"
                    [class.text-ink]="!isTaken(seatId(row, col)) && !isSelected(seatId(row, col))"
                    [class.hover:-translate-y-0.5]="!isTaken(seatId(row, col))"
                    [class.border-line]="isTaken(seatId(row, col))"
                    [class.bg-line]="isTaken(seatId(row, col))"
                    [class.text-muted]="isTaken(seatId(row, col))"
                    [class.cursor-not-allowed]="isTaken(seatId(row, col))"
                  >
                    {{ col }}
                  </button>
                }
              </div>
            </div>
          }
        </div>
      </div>

      <div class="mt-2.5 flex items-center justify-center gap-4 border-t border-line pt-2 font-mono text-[10px] text-muted">
        <span class="flex items-center gap-1.5">
          <span class="inline-block h-3 w-3 rounded-[2px] border border-ink bg-paper"></span> Available
        </span>
        <span class="flex items-center gap-1.5">
          <span class="inline-block h-3 w-3 rounded-[2px] border border-ink bg-tomato"></span> Selected
        </span>
        <span class="flex items-center gap-1.5">
          <span class="inline-block h-3 w-3 rounded-[2px] border border-line bg-line"></span> Taken
        </span>
      </div>
    </div>
  `,
})
export class SeatMap3dComponent {
  readonly eventId = input.required<number>();
  readonly category = input<Category>('THEATRE');
  readonly seatsAvailable = input.required<number>();
  readonly selectedSeats = input<string[]>([]);
  readonly selectedSeatsChange = output<string[]>();
  readonly hoveredSeatChange = output<string | null>();
  readonly limitExceeded = output<number>();

  readonly isStadium = computed(() => this.category() === 'SPORTS');

  stadiumArcTransform(col: number): string {
    const distFromCenter = Math.abs(col - 5.5);
    const yOffset = Math.round(distFromCenter * distFromCenter * -1.1);
    const tilt = Math.round((col - 5.5) * -1.4);
    return `translateY(${yOffset}px) rotateZ(${tilt}deg)`;
  }

  readonly rows = SEAT_ROWS;
  readonly cols = Array.from({ length: SEATS_PER_ROW }, (_, i) => i + 1);
  readonly aisleAfterCol = AISLE_AFTER_COL;
  readonly focusedSeat = signal<string>('D5');

  readonly takenSeats = computed(() => getTakenSeats(this.eventId(), this.seatsAvailable()));
  readonly maxSelectable = computed(() =>
    Math.min(this.seatsAvailable(), 80 - this.takenSeats().size)
  );

  seatId(row: string, col: number): string {
    return `${row}${col}`;
  }

  isTaken(id: string): boolean {
    return this.takenSeats().has(id);
  }

  isSelected(id: string): boolean {
    return this.selectedSeats().includes(id);
  }

  seatAriaLabel(row: string, col: number): string {
    const id = this.seatId(row, col);
    if (this.isTaken(id)) return `Row ${row} seat ${col}, taken`;
    return this.isSelected(id)
      ? `Row ${row} seat ${col}, selected`
      : `Row ${row} seat ${col}, available`;
  }

  onSeatClick(id: string): void {
    this.focusedSeat.set(id);
    if (this.isTaken(id)) {
      return;
    }
    const current = this.selectedSeats();
    if (current.includes(id)) {
      this.selectedSeatsChange.emit(current.filter((s) => s !== id));
      return;
    }
    if (current.length >= this.maxSelectable()) {
      this.limitExceeded.emit(this.maxSelectable());
      return;
    }
    this.selectedSeatsChange.emit([...current, id]);
  }

  onHover(id: string | null): void {
    if (id && this.isTaken(id)) {
      this.hoveredSeatChange.emit(null);
      return;
    }
    this.hoveredSeatChange.emit(id);
  }

  onKeyDown(event: KeyboardEvent, rowIdx: number, col: number): void {
    let nextRow = rowIdx;
    let nextCol = col;

    switch (event.key) {
      case 'ArrowRight':
        nextCol = Math.min(SEATS_PER_ROW, col + 1);
        break;
      case 'ArrowLeft':
        nextCol = Math.max(1, col - 1);
        break;
      case 'ArrowDown':
        nextRow = Math.min(SEAT_ROWS.length - 1, rowIdx + 1);
        break;
      case 'ArrowUp':
        nextRow = Math.max(0, rowIdx - 1);
        break;
      default:
        return;
    }

    event.preventDefault();
    const targetId = this.seatId(SEAT_ROWS[nextRow], nextCol);
    this.focusedSeat.set(targetId);
    const btn = (event.currentTarget as HTMLElement)
      .closest('div')
      ?.parentElement?.parentElement?.querySelector<HTMLButtonElement>(
        `button[data-seat-id="${targetId}"]`
      );
    btn?.focus();
  }
}
