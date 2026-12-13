import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ModalComponent } from './modal.component';

@Component({
  standalone: true,
  imports: [ModalComponent],
  template: `
    <button type="button" id="trigger-btn" (click)="open.set(true)">Open</button>
    <app-modal [open]="open()" title="Test Modal" (closed)="open.set(false)">
      <button type="button" id="first-btn">First</button>
      <button type="button" id="last-btn">Last</button>
    </app-modal>
  `,
})
class ModalHostComponent {
  readonly open = signal(false);
}

describe('ModalComponent focus management', () => {
  let fixture: ComponentFixture<ModalHostComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ModalHostComponent],
    }).compileComponents();
    fixture = TestBed.createComponent(ModalHostComponent);
    fixture.detectChanges();
  });

  it('closes on Escape and returns focus to trigger element', async () => {
    const trigger: HTMLButtonElement = fixture.nativeElement.querySelector('#trigger-btn');
    trigger.focus();
    trigger.click();
    fixture.detectChanges();
    await fixture.whenStable();

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    fixture.detectChanges();
    await fixture.whenStable();

    expect(fixture.componentInstance.open()).toBeFalse();
    expect(document.activeElement).toBe(trigger);
  });

  it('traps Tab focus inside modal', async () => {
    fixture.componentInstance.open.set(true);
    fixture.detectChanges();
    await fixture.whenStable();

    const lastBtn: HTMLButtonElement = fixture.nativeElement.querySelector('#last-btn');
    lastBtn.focus();
    const tabEvent = new KeyboardEvent('keydown', { key: 'Tab', cancelable: true });
    document.dispatchEvent(tabEvent);

    expect(tabEvent.defaultPrevented).toBeTrue();
  });
});
