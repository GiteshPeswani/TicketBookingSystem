import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { BookingResponse } from '../models/event.models';

@Injectable({ providedIn: 'root' })
export class BookingService {
  private readonly http = inject(HttpClient);

  book(eventId: number, tickets: number): Observable<BookingResponse> {
    return this.http.post<BookingResponse>(
      `${environment.apiUrl}/api/events/${eventId}/book`,
      { tickets }
    );
  }
}
