import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot } from '@angular/router';
import { SeatrTitleStrategy } from './seatr-title.strategy';

describe('SeatrTitleStrategy', () => {
  let strategy: SeatrTitleStrategy;
  let titleSpy: jasmine.SpyObj<Title>;

  beforeEach(() => {
    titleSpy = jasmine.createSpyObj('Title', ['setTitle']);
    TestBed.configureTestingModule({
      providers: [SeatrTitleStrategy, { provide: Title, useValue: titleSpy }],
    });
    strategy = TestBed.inject(SeatrTitleStrategy);
  });

  it('sets route title with Seatr suffix', () => {
    spyOn(strategy, 'buildTitle').and.returnValue('Events');
    strategy.updateTitle({} as RouterStateSnapshot);
    expect(titleSpy.setTitle).toHaveBeenCalledWith('Events | Seatr');
  });

  it('falls back to Seatr when route has no title', () => {
    spyOn(strategy, 'buildTitle').and.returnValue(undefined);
    strategy.updateTitle({} as RouterStateSnapshot);
    expect(titleSpy.setTitle).toHaveBeenCalledWith('Seatr — Ticket Booking');
  });
});
