import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { BookingItem, BookingResponse, PageResponse, PaymentRequest } from '../models/event.models';

@Injectable({ providedIn: 'root' })
export class BookingService {
  private readonly http = inject(HttpClient);

  book(eventId: number, tickets: number, payment?: PaymentRequest): Observable<BookingResponse> {
    const body = payment ? { tickets, payment } : { tickets };
    return this.http.post<BookingResponse>(
      `${environment.apiUrl}/api/events/${eventId}/book`,
      body
    );
  }

  getMyBookings(page: number, size: number): Observable<PageResponse<BookingItem>> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<PageResponse<BookingItem>>(`${environment.apiUrl}/api/bookings/me`, {
      params,
    });
  }

  cancel(bookingId: number): Observable<BookingItem> {
    return this.http.post<BookingItem>(
      `${environment.apiUrl}/api/bookings/${bookingId}/cancel`,
      {}
    );
  }
}
