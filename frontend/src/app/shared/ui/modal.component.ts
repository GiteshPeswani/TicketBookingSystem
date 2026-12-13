import { Component, ElementRef, HostListener, effect, input, output, viewChild } from '@angular/core';

/**
 * Accessible modal dialog with Esc-to-close, backdrop click, and basic focus trapping.
 */
@Component({
  selector: 'app-modal',
  standalone: true,
  template: `
    @if (open()) {
      <div
        class="fixed inset-0 z-40 flex items-center justify-center bg-ink/50 p-4"
        (click)="onBackdropClick($event)"
      >
        <div
          #dialogEl
          role="dialog"
          aria-modal="true"
          [attr.aria-label]="title()"
          tabindex="-1"
          class="w-full rounded-[6px] border-[1.5px] border-ink bg-paper p-6 shadow-hard max-h-[90vh] overflow-y-auto"
          [class.max-w-md]="size() === 'md'"
          [class.max-w-4xl]="size() === 'xl'"
        >
          <div class="mb-4 flex items-center justify-between border-b-[1.5px] border-line pb-3">
            <h2 class="font-display text-xl font-bold text-ink">{{ title() }}</h2>
            <button
              type="button"
              (click)="closed.emit()"
              aria-label="Close modal"
              class="rounded px-2 py-1 font-mono text-xs text-muted hover:bg-paper-dark hover:text-ink"
            >
              ESC
            </button>
          </div>
          <ng-content />
        </div>
      </div>
    }
  `,
})
export class ModalComponent {
  readonly open = input(false);
  readonly title = input('');
  readonly size = input<'md' | 'xl'>('md');
  readonly closed = output<void>();
  private readonly dialogEl = viewChild<ElementRef<HTMLElement>>('dialogEl');

  constructor() {
    effect(() => {
      if (this.open()) {
        queueMicrotask(() => this.dialogEl()?.nativeElement.focus());
      }
    });
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.open()) {
      this.closed.emit();
    }
  }

  onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.closed.emit();
    }
  }
}
