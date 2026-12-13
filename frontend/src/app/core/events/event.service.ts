import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Event, EventFilters, PageResponse } from '../models/event.models';

@Injectable({ providedIn: 'root' })
export class EventService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/api/events`;

  list(page: number, size: number): Observable<PageResponse<Event>> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<PageResponse<Event>>(this.baseUrl, { params });
  }

  search(filters: EventFilters, page: number, size: number): Observable<PageResponse<Event>> {
    let params = new HttpParams();
    if (this.hasText(filters.name)) params = params.set('name', filters.name!.trim());
    if (this.hasText(filters.venue)) params = params.set('venue', filters.venue!.trim());
    if (this.hasText(filters.category)) params = params.set('category', filters.category!.trim());
    if (this.hasText(filters.dateFrom)) params = params.set('dateFrom', filters.dateFrom!.trim());
    if (this.hasText(filters.dateTo)) params = params.set('dateTo', filters.dateTo!.trim());
    if (filters.minPrice !== null && filters.minPrice !== undefined) {
      params = params.set('minPrice', String(filters.minPrice));
    }
    if (filters.maxPrice !== null && filters.maxPrice !== undefined) {
      params = params.set('maxPrice', String(filters.maxPrice));
    }
    params = params.set('page', page).set('size', size);
    return this.http.get<PageResponse<Event>>(`${this.baseUrl}/search`, { params });
  }

  load(filters: EventFilters, page: number, size: number): Observable<PageResponse<Event>> {
    return this.hasAnyFilter(filters) ? this.search(filters, page, size) : this.list(page, size);
  }

  private hasAnyFilter(filters: EventFilters): boolean {
    return (
      this.hasText(filters.name) ||
      this.hasText(filters.venue) ||
      this.hasText(filters.category) ||
      this.hasText(filters.dateFrom) ||
      this.hasText(filters.dateTo) ||
      (filters.minPrice !== null && filters.minPrice !== undefined) ||
      (filters.maxPrice !== null && filters.maxPrice !== undefined)
    );
  }

  private hasText(val?: string | null): boolean {
    return typeof val === 'string' && val.trim().length > 0;
  }
}
