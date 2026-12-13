import { Component, computed, input, output } from '@angular/core';
import { SpinnerComponent } from './spinner.component';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

/**
 * Box-office button with 1.5px ink border, hard offset shadow, and press translation.
 */
@Component({
  selector: 'app-button',
  standalone: true,
  imports: [SpinnerComponent],
  template: `
    <button
      [type]="type()"
      [disabled]="isDisabled()"
      (click)="handleClick($event)"
      [class]="buttonClasses()"
    >
      @if (loading()) {
        <app-spinner size="sm" />
      }
      <ng-content />
    </button>
  `,
})
export class AppButtonComponent {
  readonly variant = input<ButtonVariant>('primary');
  readonly size = input<ButtonSize>('md');
  readonly type = input<'button' | 'submit' | 'reset'>('button');
  readonly disabled = input(false);
  readonly loading = input(false);
  readonly fullWidth = input(false);
  readonly clicked = output<MouseEvent>();

  readonly isDisabled = computed(() => this.disabled() || this.loading());

  readonly buttonClasses = computed(() => {
    const base =
      'inline-flex items-center justify-center gap-2 rounded-[5px] font-medium transition-transform duration-100 cursor-pointer disabled:cursor-not-allowed disabled:opacity-60';

    const sizeMap: Record<ButtonSize, string> = {
      sm: 'min-h-[44px] px-3.5 py-2 text-sm',
      md: 'min-h-[44px] px-4 py-2.5 text-sm',
      lg: 'min-h-[48px] px-6 py-3 text-base',
    };

    const variantMap: Record<ButtonVariant, string> = {
      primary:
        'bg-tomato text-paper border-[1.5px] border-ink shadow-hard hover:bg-tomato-dark active:translate-x-[2px] active:translate-y-[2px] active:shadow-hard-sm',
      secondary:
        'bg-paper-dark text-ink border-[1.5px] border-ink shadow-hard hover:bg-mustard active:translate-x-[2px] active:translate-y-[2px] active:shadow-hard-sm',
      ghost:
        'bg-transparent text-ink border-[1.5px] border-transparent hover:border-ink hover:bg-paper-dark',
      danger:
        'bg-ink text-paper border-[1.5px] border-ink shadow-hard hover:bg-tomato active:translate-x-[2px] active:translate-y-[2px] active:shadow-hard-sm',
    };

    const width = this.fullWidth() ? 'w-full' : '';
    return `${base} ${sizeMap[this.size()]} ${variantMap[this.variant()]} ${width}`.trim();
  });

  handleClick(event: MouseEvent): void {
    if (!this.isDisabled()) {
      this.clicked.emit(event);
    }
  }
}
