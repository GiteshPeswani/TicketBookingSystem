import { HttpErrorResponse } from '@angular/common/http';
import { mapApiError } from './api-error.mapper';

describe('mapApiError', () => {
  it('maps fieldErrors and message from backend 400 error', () => {
    const err = new HttpErrorResponse({
      status: 400,
      error: {
        status: 400,
        message: 'Validation failed',
        fieldErrors: { email: 'Invalid email format' },
      },
    });

    const mapped = mapApiError(err);
    expect(mapped.message).toBe('Validation failed');
    expect(mapped.fieldErrors['email']).toBe('Invalid email format');
  });

  it('maps plain message from backend error', () => {
    const err = new HttpErrorResponse({
      status: 401,
      error: { status: 401, message: 'Invalid email or password' },
    });

    const mapped = mapApiError(err);
    expect(mapped.message).toBe('Invalid email or password');
    expect(mapped.fieldErrors).toEqual({});
  });

  it('returns friendly message on network failure (status 0)', () => {
    const err = new HttpErrorResponse({ status: 0, error: new ProgressEvent('error') });
    const mapped = mapApiError(err);
    expect(mapped.message).toBe("Can't reach the server. Is the backend running?");
  });
});
