import { Component, ElementRef, HostListener, effect, inject, input, output, viewChild } from '@angular/core';
import { ModalRegistryService } from './modal-registry.service';

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Accessible modal dialog with Esc-to-close, backdrop click, focus trapping, and focus restoration.
 */
@Component({
  selector: 'app-modal',
  standalone: true,
  template: `
    @if (open()) {
      <div
        class="fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-ink/50 p-0 sm:p-4"
        (click)="onBackdropClick($event)"
      >
        <div
          #dialogEl
          role="dialog"
          aria-modal="true"
          [attr.aria-label]="title()"
          tabindex="-1"
          class="w-full rounded-t-[10px] sm:rounded-[6px] border-[1.5px] border-ink bg-paper p-5 sm:p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-hard max-h-[92vh] sm:max-h-[90vh] overflow-y-auto"
          [class.max-w-md]="size() === 'md'"
          [class.max-w-4xl]="size() === 'xl'"
        >
          <div class="mb-4 flex items-center justify-between border-b-[1.5px] border-line pb-3">
            <h2 class="font-display text-xl font-bold text-ink">{{ title() }}</h2>
            <button
              type="button"
              (click)="closed.emit()"
              aria-label="Close modal"
              class="min-h-[44px] min-w-[44px] flex items-center justify-center rounded px-2 py-1 font-mono text-xs text-muted hover:bg-paper-dark hover:text-ink"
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
  readonly disableClose = input(false);
  readonly closed = output<void>();
  private readonly dialogEl = viewChild<ElementRef<HTMLElement>>('dialogEl');
  private readonly registry = inject(ModalRegistryService);
  private previousFocus: HTMLElement | null = null;
  private wasOpen = false;
  private lastCloseTick = this.registry.forceCloseTick();

  constructor() {
    effect(() => {
      const isOpen = this.open();
      if (isOpen && !this.wasOpen) {
        this.wasOpen = true;
        this.previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        queueMicrotask(() => this.dialogEl()?.nativeElement.focus());
      } else if (!isOpen && this.wasOpen) {
        this.wasOpen = false;
        const target = this.previousFocus;
        this.previousFocus = null;
        queueMicrotask(() => target?.focus());
      }
    });

    effect(() => {
      const tick = this.registry.forceCloseTick();
      if (tick !== this.lastCloseTick) {
        this.lastCloseTick = tick;
        if (this.open()) {
          this.closed.emit();
        }
      }
    });
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.open() && !this.disableClose()) {
      this.closed.emit();
    }
  }

  @HostListener('document:keydown.tab', ['$event'])
  onTab(event: Event): void {
    if (!this.open() || !(event instanceof KeyboardEvent)) return;
    const container = this.dialogEl()?.nativeElement;
    if (!container) return;

    const focusables = Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
    if (focusables.length === 0) {
      event.preventDefault();
      container.focus();
      return;
    }

    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const active = document.activeElement;

    if (event.shiftKey) {
      if (active === first || active === container || !container.contains(active)) {
        event.preventDefault();
        last.focus();
      }
    } else if (active === last || !container.contains(active)) {
      event.preventDefault();
      first.focus();
    }
  }

  onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget && !this.disableClose()) {
      this.closed.emit();
    }
  }
}
