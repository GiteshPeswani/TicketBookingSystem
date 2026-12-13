import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SeatViewPreviewComponent } from './seat-view-preview.component';

describe('SeatViewPreviewComponent', () => {
  let fixture: ComponentFixture<SeatViewPreviewComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SeatViewPreviewComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(SeatViewPreviewComponent);
    fixture.componentRef.setInput('eventName', 'Midnight Jazz');
    fixture.componentRef.setInput('category', 'CONCERT');
  });

  it('shows ghost preview prompt when no seat is selected', () => {
    fixture.componentRef.setInput('selectedSeats', []);
    fixture.componentRef.setInput('previewSeat', null);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Pick a seat to see your view.');
  });

  it('renders caption for selected seat', () => {
    fixture.componentRef.setInput('selectedSeats', ['D6']);
    fixture.componentRef.setInput('previewSeat', 'D6');
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Row D, Seat 6');
    expect(fixture.nativeElement.textContent).toContain('STAGE');
  });
});
