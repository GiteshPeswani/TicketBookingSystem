import { Component, computed, input, output } from '@angular/core';
import { Category } from '../../../core/models/event.models';
import { parseSeatId } from '../../../shared/utils/seat-layout';
import { formatSeatViewCaption, getSeatView } from '../../../shared/utils/seat-view';

const CATEGORY_SCREEN_LABEL: Record<Category, string> = {
  THEATRE: 'SCREEN',
  CONCERT: 'STAGE',
  SPORTS: 'FIELD',
  CONFERENCE: 'SLIDES',
};

interface HeadSilhouette {
  cx: number;
  cy: number;
  r: number;
}

/**
 * First-person CSS 3D perspective preview of the stage/screen from the selected seat.
 */
@Component({
  selector: 'app-seat-view-preview',
  standalone: true,
  template: `
    <div class="flex flex-col gap-2.5">
      <div class="flex items-center justify-between">
        <span class="font-mono text-[11px] font-semibold uppercase tracking-wider text-muted">
          View from your seat
        </span>
        @if (selectedSeats().length > 1) {
          <div class="flex flex-wrap gap-1">
            @for (seatId of selectedSeats(); track seatId) {
              <button
                type="button"
                (click)="previewSeatChange.emit(seatId)"
                class="rounded-[3px] border px-1.5 py-0.5 font-mono text-[10px] font-semibold"
                [class.border-ink]="activeSeatId() === seatId"
                [class.bg-tomato]="activeSeatId() === seatId"
                [class.text-paper]="activeSeatId() === seatId"
                [class.border-line]="activeSeatId() !== seatId"
                [class.bg-paper]="activeSeatId() !== seatId"
                [class.text-ink]="activeSeatId() !== seatId"
              >
                {{ seatId }}
              </button>
            }
          </div>
        }
      </div>

      <div
        class="relative aspect-video w-full overflow-hidden rounded-[6px] border-[1.5px] border-ink bg-ink shadow-hard-sm"
        style="perspective: 800px; perspective-origin: 50% 40%;"
      >
        @if (category() === 'SPORTS') {
          <!-- Open-air stadium twilight sky & floodlight towers -->
          <div
            aria-hidden="true"
            class="pointer-events-none absolute inset-0"
            style="background: linear-gradient(180deg, #171B24 0%, #242A36 48%, #1B1A17 100%);"
          ></div>

          <!-- Floodlight towers -->
          <div aria-hidden="true" class="pointer-events-none absolute left-6 top-3 flex flex-col items-center">
            <div class="grid grid-cols-3 gap-0.5 rounded-[2px] border border-[#F4EDE0]/60 bg-[#F4EDE0] p-0.5 shadow-[0_0_18px_rgba(244,237,224,0.65)]">
              <span class="h-1 w-1 bg-mustard"></span><span class="h-1 w-1 bg-mustard"></span><span class="h-1 w-1 bg-mustard"></span>
              <span class="h-1 w-1 bg-mustard"></span><span class="h-1 w-1 bg-mustard"></span><span class="h-1 w-1 bg-mustard"></span>
            </div>
            <div class="h-10 w-0.5 bg-[#6B655A]"></div>
          </div>
          <div aria-hidden="true" class="pointer-events-none absolute right-6 top-3 flex flex-col items-center">
            <div class="grid grid-cols-3 gap-0.5 rounded-[2px] border border-[#F4EDE0]/60 bg-[#F4EDE0] p-0.5 shadow-[0_0_18px_rgba(244,237,224,0.65)]">
              <span class="h-1 w-1 bg-mustard"></span><span class="h-1 w-1 bg-mustard"></span><span class="h-1 w-1 bg-mustard"></span>
              <span class="h-1 w-1 bg-mustard"></span><span class="h-1 w-1 bg-mustard"></span><span class="h-1 w-1 bg-mustard"></span>
            </div>
            <div class="h-10 w-0.5 bg-[#6B655A]"></div>
          </div>

          <!-- 3D Stadium bowl + green turf field -->
          <div
            class="absolute inset-0 flex flex-col items-center justify-end pb-5 transition-transform duration-300 ease-out motion-reduce:transition-none"
            [class.opacity-45]="isGhost()"
            [style.transform]="sceneTransform()"
            style="transform-style: preserve-3d;"
          >
            <!-- Far grandstand + scoreboard -->
            <div class="mb-1 flex w-4/5 flex-col items-center">
              <div class="rounded-[3px] border border-ink bg-mustard px-3 py-1 text-center shadow-hard-sm">
                <span class="block font-mono text-[8px] font-bold tracking-widest text-ink/80">
                  STADIUM {{ screenLabel() }}
                </span>
                <span class="block line-clamp-1 font-display text-xs font-bold text-ink">
                  {{ eventName() }}
                </span>
              </div>
              <div class="mt-1 h-4 w-full rounded-t-[16px] border-x border-t border-[#6B655A]/60 bg-[#2C2A25]"
                style="background-image: repeating-linear-gradient(90deg, rgba(244,237,224,0.12) 0px, rgba(244,237,224,0.12) 2px, transparent 2px, transparent 8px);"
              ></div>
            </div>

            <!-- Perspective-tilted green turf pitch -->
            <div
              class="relative flex h-28 w-[88%] items-center justify-center overflow-hidden rounded-[999px] border-2 border-[#F4EDE0]/80"
              style="transform: rotateX(56deg); background: repeating-linear-gradient(90deg, #2D6A4F 0px, #2D6A4F 18px, #38805F 18px, #38805F 36px); box-shadow: 0 0 30px rgba(45, 106, 79, 0.45);"
            >
              <span class="pointer-events-none absolute inset-2 rounded-[999px] border border-[#F4EDE0]/75"></span>
              <span class="pointer-events-none absolute h-16 w-36 rounded-[999px] border border-dashed border-[#F4EDE0]/60"></span>
              <span class="pointer-events-none absolute h-4 w-14 rounded-[2px] border border-[#F4EDE0]/80 bg-[#EAE0CE]/85"></span>
            </div>
          </div>
        } @else {
          <!-- Side walls & floor depth planes -->
          <div
            aria-hidden="true"
            class="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 origin-bottom bg-ink/80"
            style="transform: rotateX(72deg); background-image: repeating-linear-gradient(0deg, rgba(216,205,184,0.12) 0px, rgba(216,205,184,0.12) 1px, transparent 1px, transparent 14px);"
          ></div>
          <div
            aria-hidden="true"
            class="pointer-events-none absolute inset-y-0 left-0 w-10 origin-left bg-paper/5"
            style="transform: rotateY(48deg);"
          ></div>
          <div
            aria-hidden="true"
            class="pointer-events-none absolute inset-y-0 right-0 w-10 origin-right bg-paper/5"
            style="transform: rotateY(-48deg);"
          ></div>

          <!-- 3D stage/screen plane -->
          <div
            class="absolute inset-0 flex items-center justify-center transition-transform duration-300 ease-out motion-reduce:transition-none"
            [class.opacity-45]="isGhost()"
            [style.transform]="sceneTransform()"
            style="transform-style: preserve-3d;"
          >
            <div
              class="flex w-3/5 flex-col items-center justify-center rounded-[4px] border-[1.5px] border-ink bg-mustard px-4 py-5 text-center"
              style="box-shadow: 0 0 28px rgba(232, 179, 58, 0.35);"
            >
              <span class="font-mono text-[10px] font-bold tracking-widest text-ink/80">
                {{ screenLabel() }}
              </span>
              <span class="mt-1 line-clamp-2 font-display text-sm font-bold text-ink sm:text-base">
                {{ eventName() }}
              </span>
            </div>
          </div>
        }

        <!-- Foreground row head silhouettes -->
        @if (!isGhost() && headSilhouettes().length > 0) {
          <svg
            aria-hidden="true"
            viewBox="0 0 320 70"
            preserveAspectRatio="none"
            class="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 w-full"
          >
            @for (head of headSilhouettes(); track $index) {
              <circle [attr.cx]="head.cx" [attr.cy]="head.cy" [attr.r]="head.r" fill="#11100E" />
              <ellipse
                [attr.cx]="head.cx"
                [attr.cy]="head.cy + head.r * 1.4"
                [attr.rx]="head.r * 1.45"
                [attr.ry]="head.r * 0.8"
                fill="#11100E"
              />
            }
          </svg>
        }

        @if (isGhost()) {
          <div class="pointer-events-none absolute inset-x-0 bottom-3 text-center">
            <span class="rounded-[3px] border border-line/40 bg-ink/85 px-2.5 py-1 font-mono text-[11px] text-paper">
              Pick a seat to see your view.
            </span>
          </div>
        }
      </div>

      <p class="font-mono text-[11px] text-muted" aria-live="polite">
        {{ captionText() }}
      </p>
    </div>
  `,
})
export class SeatViewPreviewComponent {
  readonly eventName = input('');
  readonly category = input<Category>('CONCERT');
  readonly selectedSeats = input<string[]>([]);
  readonly previewSeat = input<string | null>(null);
  readonly previewSeatChange = output<string>();

  readonly activeSeatId = computed(() => this.previewSeat() ?? this.selectedSeats()[0] ?? null);
  readonly isGhost = computed(() => this.activeSeatId() === null);
  readonly screenLabel = computed(() => CATEGORY_SCREEN_LABEL[this.category()] ?? 'STAGE');

  readonly viewCoords = computed(() => {
    const id = this.activeSeatId() ?? 'D5';
    return parseSeatId(id);
  });

  readonly metrics = computed(() => {
    const { rowIndex, col } = this.viewCoords();
    return getSeatView(Math.max(0, rowIndex), col);
  });

  readonly sceneTransform = computed(() => {
    const m = this.metrics();
    return `translate3d(${m.translateX.toFixed(1)}px, ${m.translateY.toFixed(1)}px, 0) scale(${m.scale.toFixed(3)}) rotateY(${m.rotateY.toFixed(1)}deg) rotateX(${m.rotateX.toFixed(1)}deg)`;
  });

  readonly captionText = computed(() => {
    if (this.isGhost()) {
      return 'Preview from center hall · Select a seat on the map.';
    }
    const { row, col } = this.viewCoords();
    return formatSeatViewCaption(row, col, this.metrics());
  });

  readonly headSilhouettes = computed<HeadSilhouette[]>(() => {
    const rowsInFront = this.metrics().rowsInFront;
    if (rowsInFront <= 0) return [];
    const list: HeadSilhouette[] = [];
    for (let r = 0; r < rowsInFront; r++) {
      const depthRatio = (r + 1) / rowsInFront;
      const y = 62 - depthRatio * 24;
      const radius = 5 + depthRatio * 4;
      const countInRow = 5;
      for (let i = 0; i < countInRow; i++) {
        const jitter = ((r * 37 + i * 19) % 13) - 6;
        const x = 35 + i * 62 + jitter;
        list.push({ cx: x, cy: y, r: radius });
      }
    }
    return list;
  });
}
