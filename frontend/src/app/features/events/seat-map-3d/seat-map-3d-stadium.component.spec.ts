import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SeatMap3dComponent } from './seat-map-3d.component';

describe('SeatMap3dComponent stadium mode', () => {
  let fixture: ComponentFixture<SeatMap3dComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SeatMap3dComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(SeatMap3dComponent);
    fixture.componentRef.setInput('eventId', 42);
    fixture.componentRef.setInput('seatsAvailable', 50);
  });

  it('renders stadium bowl and field for SPORTS category', () => {
    fixture.componentRef.setInput('category', 'SPORTS');
    fixture.detectChanges();

    const text: string = fixture.nativeElement.textContent;
    expect(text).toContain('STADIUM BOWL (80 SEATS)');
    expect(text).toContain('STADIUM FIELD');
  });

  it('renders auditorium map and stage/screen for non-SPORTS categories', () => {
    fixture.componentRef.setInput('category', 'CONCERT');
    fixture.detectChanges();

    const text: string = fixture.nativeElement.textContent;
    expect(text).toContain('AUDITORIUM MAP (80 SEATS)');
    expect(text).toContain('STAGE / SCREEN');
  });
});
