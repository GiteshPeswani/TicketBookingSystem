import { TestBed } from '@angular/core/testing';
import { ToastService } from '../../shared/ui/toast.service';
import { GlobalErrorHandler } from './global-error.handler';

describe('GlobalErrorHandler', () => {
  let handler: GlobalErrorHandler;
  let toastSpy: jasmine.SpyObj<ToastService>;

  beforeEach(() => {
    toastSpy = jasmine.createSpyObj('ToastService', ['error']);
    TestBed.configureTestingModule({
      providers: [GlobalErrorHandler, { provide: ToastService, useValue: toastSpy }],
    });
    handler = TestBed.inject(GlobalErrorHandler);
  });

  it('shows generic error toast and never leaks internal error details', () => {
    spyOn(console, 'error');
    handler.handleError(new Error('secret SQL table users failed'));

    expect(toastSpy.error).toHaveBeenCalledWith('Something went wrong. Please try again.');
    const arg = toastSpy.error.calls.mostRecent().args[0];
    expect(arg).not.toContain('SQL');
  });
});
