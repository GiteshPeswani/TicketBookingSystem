import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AppButtonComponent } from './app-button.component';
import { FormFieldComponent } from './form-field.component';

describe('UI Primitives', () => {
  it('AppButton disables clicks when loading is true', () => {
    const fixture: ComponentFixture<AppButtonComponent> = TestBed.createComponent(AppButtonComponent);
    fixture.componentRef.setInput('loading', true);
    fixture.detectChanges();

    const btn: HTMLButtonElement = fixture.nativeElement.querySelector('button');
    let clicked = false;
    fixture.componentInstance.clicked.subscribe(() => (clicked = true));
    btn.click();

    expect(btn.disabled).toBeTrue();
    expect(clicked).toBeFalse();
  });

  it('FormField shows error only when touched', () => {
    const fixture: ComponentFixture<FormFieldComponent> = TestBed.createComponent(FormFieldComponent);
    fixture.componentRef.setInput('label', 'Email');
    fixture.componentRef.setInput('error', 'Email is required');
    fixture.componentRef.setInput('touched', false);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).not.toContain('Email is required');

    fixture.componentRef.setInput('touched', true);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Email is required');
  });
});
