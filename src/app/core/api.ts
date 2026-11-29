import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  AuditEntry, AuthResponse, AvailableRoom, Charge, Dashboard, GuestHistoryRow, Invoice, Notification,
  OccupancyRow, Payment, PaymentMethod, Reservation, ReservationStatus, RevenueRow, Role, Room, RoomStatus,
  RoomType, StatusCount, Task, TaskStatus, User,
} from './models';

/** One method per backend endpoint. */
@Injectable({ providedIn: 'root' })
export class Api {
  private http = inject(HttpClient);
  readonly base = environment.apiUrl;

  // auth
  login(email: string, password: string) { return this.http.post<AuthResponse>(`${this.base}/auth/login`, { email, password }); }
  register(body: { fullName: string; email: string; password: string; phone?: string }) {
    return this.http.post<AuthResponse>(`${this.base}/auth/register`, body);
  }
  me() { return this.http.get<User>(`${this.base}/auth/me`); }
  myNotifications() { return this.http.get<Notification[]>(`${this.base}/notifications/my`); }

  // rooms
  roomTypes() { return this.http.get<RoomType[]>(`${this.base}/room-types`); }
  saveRoomType(t: Partial<RoomType>) {
    return t.id ? this.http.put<RoomType>(`${this.base}/room-types/${t.id}`, t) : this.http.post<RoomType>(`${this.base}/room-types`, t);
  }
  deleteRoomType(id: number) { return this.http.delete<void>(`${this.base}/room-types/${id}`); }
  rooms() { return this.http.get<Room[]>(`${this.base}/rooms`); }
  saveRoom(id: number | null, body: { roomNumber: string; floor: number; roomTypeId: number }) {
    return id ? this.http.put<Room>(`${this.base}/rooms/${id}`, body) : this.http.post<Room>(`${this.base}/rooms`, body);
  }
  deleteRoom(id: number) { return this.http.delete<void>(`${this.base}/rooms/${id}`); }
  setRoomStatus(id: number, status: RoomStatus) { return this.http.patch<Room>(`${this.base}/rooms/${id}/status`, { status }); }
  available(checkIn: string, checkOut: string, guests: number, roomTypeId?: number | null) {
    let params = new HttpParams().set('checkIn', checkIn).set('checkOut', checkOut).set('guests', guests);
    if (roomTypeId) params = params.set('roomTypeId', roomTypeId);
    return this.http.get<AvailableRoom[]>(`${this.base}/rooms/available`, { params });
  }

  // reservations
  book(body: { roomId: number; checkIn: string; checkOut: string; guests: number; specialRequests?: string; guestEmail?: string }) {
    return this.http.post<Reservation>(`${this.base}/reservations`, body);
  }
  myReservations() { return this.http.get<Reservation[]>(`${this.base}/reservations/my`); }
  reservations(status?: ReservationStatus | '') {
    const params = status ? new HttpParams().set('status', status) : undefined;
    return this.http.get<Reservation[]>(`${this.base}/reservations`, { params });
  }
  arrivals() { return this.http.get<Reservation[]>(`${this.base}/reservations/arrivals`); }
  departures() { return this.http.get<Reservation[]>(`${this.base}/reservations/departures`); }
  reservation(id: number) { return this.http.get<Reservation>(`${this.base}/reservations/${id}`); }
  cancel(id: number) { return this.http.post<Reservation>(`${this.base}/reservations/${id}/cancel`, {}); }
  checkIn(id: number) { return this.http.post<Reservation>(`${this.base}/reservations/${id}/check-in`, {}); }
  checkOut(id: number) { return this.http.post<Reservation>(`${this.base}/reservations/${id}/check-out`, {}); }
  invoice(id: number) { return this.http.get<Invoice>(`${this.base}/reservations/${id}/invoice`); }
  addCharge(id: number, description: string, amount: number) {
    return this.http.post<Charge>(`${this.base}/reservations/${id}/charges`, { description, amount });
  }

  // payments
  pay(reservationId: number, method: PaymentMethod, idempotencyKey: string, simulateFailure = false) {
    return this.http.post<Payment>(`${this.base}/payments`, { reservationId, method, idempotencyKey, simulateFailure });
  }
  payments() { return this.http.get<Payment[]>(`${this.base}/payments`); }
  refund(id: number) { return this.http.post<Payment>(`${this.base}/payments/${id}/refund`, {}); }

  // housekeeping
  tasks() { return this.http.get<Task[]>(`${this.base}/housekeeping/tasks`); }
  createTask(roomId: number, assignedToId: number | null, notes: string) {
    return this.http.post<Task>(`${this.base}/housekeeping/tasks`, { roomId, assignedToId, notes });
  }
  assignTask(id: number, assignedToId: number | null) { return this.http.patch<Task>(`${this.base}/housekeeping/tasks/${id}/assign`, { assignedToId }); }
  setTaskStatus(id: number, status: TaskStatus) { return this.http.patch<Task>(`${this.base}/housekeeping/tasks/${id}/status`, { status }); }

  // users and audit
  users(role?: Role) {
    const params = role ? new HttpParams().set('role', role) : undefined;
    return this.http.get<User[]>(`${this.base}/users`, { params });
  }
  createUser(body: { fullName: string; email: string; password: string; phone?: string; role: Role }) {
    return this.http.post<User>(`${this.base}/users`, body);
  }
  setUserActive(id: number, value: boolean) { return this.http.patch<User>(`${this.base}/users/${id}/active?value=${value}`, {}); }
  audit() { return this.http.get<AuditEntry[]>(`${this.base}/audit`); }

  // reports
  dashboard() { return this.http.get<Dashboard>(`${this.base}/reports/dashboard`); }
  occupancy(from: string, to: string) { return this.http.get<OccupancyRow[]>(`${this.base}/reports/occupancy`, { params: { from, to } }); }
  revenue(from: string, to: string) { return this.http.get<RevenueRow[]>(`${this.base}/reports/revenue`, { params: { from, to } }); }
  reservationSummary() { return this.http.get<StatusCount[]>(`${this.base}/reports/reservations`); }
  guestHistory() { return this.http.get<GuestHistoryRow[]>(`${this.base}/reports/guests`); }
  csv(type: string, from?: string, to?: string): Observable<Blob> {
    const params: Record<string, string> = {};
    if (from) params['from'] = from;
    if (to) params['to'] = to;
    return this.http.get(`${this.base}/reports/${type}.csv`, { params, responseType: 'blob' });
  }
}

/** Turns any HTTP error into a message fit to show the user. */
export function errorMessage(err: unknown): string {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) return 'Cannot reach the server. Check your connection and try again.';
    const body = err.error;
    if (body?.fields) return Object.entries(body.fields).map(([k, v]) => `${k}: ${v}`).join(' · ');
    if (body?.message) return body.message;
    if (err.status === 401) return 'Your session has expired. Please sign in again.';
    if (err.status === 403) return 'You do not have permission for this action.';
  }
  return 'Something went wrong. Please try again.';
}
