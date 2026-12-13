import { HttpErrorResponse } from '@angular/common/http';
import { ApiError, MappedApiError } from '../models/auth.models';

export function mapApiError(err: unknown): MappedApiError {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) {
      return {
        message: "Can't reach the server. Is the backend running?",
        fieldErrors: {},
      };
    }

    const body = err.error as Partial<ApiError> | null | undefined;
    if (body && typeof body === 'object') {
      return {
        message: body.message ?? 'Request failed. Please try again.',
        fieldErrors: body.fieldErrors ?? {},
      };
    }
  }

  return {
    message: 'Something went wrong. Please try again.',
    fieldErrors: {},
  };
}
