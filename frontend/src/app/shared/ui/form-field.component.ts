import { Component, computed, forwardRef, input, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

let nextFieldId = 0;

/**
 * Accessible form input implementing ControlValueAccessor with label, hint,
 * error display (when touched), and optional password visibility toggle.
 */
@Component({
  selector: 'app-form-field',
  standalone: true,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => FormFieldComponent),
      multi: true,
    },
  ],
  template: `
    <div class="flex flex-col gap-1.5">
      @if (label()) {
        <label [for]="resolvedId()" class="text-sm font-semibold text-ink">
          {{ label() }}
        </label>
      }

      <div class="relative">
        <input
          [id]="resolvedId()"
          [type]="effectiveType()"
          [placeholder]="placeholder()"
          [value]="value()"
          [disabled]="isDisabled()"
          [attr.aria-invalid]="showError() ? 'true' : null"
          [attr.aria-describedby]="showError() ? resolvedId() + '-error' : hint() ? resolvedId() + '-hint' : null"
          (input)="onInput($event)"
          (blur)="onBlur()"
          class="w-full rounded-[5px] border-[1.5px] bg-paper px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/70 transition-colors"
          [class.border-tomato]="showError()"
          [class.border-ink]="!showError()"
          [class.pr-11]="type() === 'password'"
        />

        @if (type() === 'password') {
          <button
            type="button"
            (click)="togglePassword()"
            [attr.aria-label]="showPassword() ? 'Hide password' : 'Show password'"
            class="absolute inset-y-0 right-0 flex items-center px-3 text-muted hover:text-ink"
          >
            @if (showPassword()) {
              <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                <line x1="1" y1="1" x2="23" y2="23" />
              </svg>
            } @else {
              <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
            }
          </button>
        }
      </div>

      @if (showError()) {
        <p [id]="resolvedId() + '-error'" role="alert" class="text-xs font-medium text-tomato">
          {{ error() }}
        </p>
      } @else if (hint()) {
        <p [id]="resolvedId() + '-hint'" class="text-xs text-muted">
          {{ hint() }}
        </p>
      }
    </div>
  `,
})
export class FormFieldComponent implements ControlValueAccessor {
  private readonly autoId = `field-${++nextFieldId}`;

  readonly label = input('');
  readonly type = input<'text' | 'email' | 'password'>('text');
  readonly placeholder = input('');
  readonly hint = input('');
  readonly error = input<string | null>(null);
  readonly touched = input(false);
  readonly inputId = input('');

  readonly value = signal('');
  readonly isDisabled = signal(false);
  readonly showPassword = signal(false);

  readonly resolvedId = computed(() => this.inputId() || this.autoId);
  readonly effectiveType = computed(() =>
    this.type() === 'password' && this.showPassword() ? 'text' : this.type()
  );
  readonly showError = computed(() => Boolean(this.touched() && this.error()));

  private onChange: (val: string) => void = () => {};
  private onTouched: () => void = () => {};

  writeValue(obj: unknown): void {
    this.value.set(typeof obj === 'string' ? obj : '');
  }

  registerOnChange(fn: (val: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.isDisabled.set(isDisabled);
  }

  onInput(event: Event): void {
    const val = (event.target as HTMLInputElement).value;
    this.value.set(val);
    this.onChange(val);
  }

  onBlur(): void {
    this.onTouched();
  }

  togglePassword(): void {
    this.showPassword.update((v) => !v);
  }
}
