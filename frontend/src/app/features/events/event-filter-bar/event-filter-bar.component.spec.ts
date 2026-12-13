import { ComponentFixture, TestBed } from '@angular/core/testing';
import { EventFilterBarComponent } from './event-filter-bar.component';

describe('EventFilterBarComponent', () => {
  let fixture: ComponentFixture<EventFilterBarComponent>;
  let component: EventFilterBarComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EventFilterBarComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(EventFilterBarComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('shows validation message when minPrice > maxPrice or dateTo < dateFrom', () => {
    fixture.componentRef.setInput('filters', { minPrice: 200, maxPrice: 100 });
    fixture.detectChanges();
    expect(component.validationError).toContain('price');

    fixture.componentRef.setInput('filters', { dateFrom: '2027-06-10', dateTo: '2027-06-01' });
    fixture.detectChanges();
    expect(component.validationError).toContain('date');
  });

  it('tracks active filter state for clear button', () => {
    fixture.componentRef.setInput('filters', {});
    fixture.detectChanges();
    expect(component.hasActiveFilters()).toBeFalse();

    fixture.componentRef.setInput('filters', { category: 'CONCERT' });
    fixture.detectChanges();
    expect(component.hasActiveFilters()).toBeTrue();
  });
});
