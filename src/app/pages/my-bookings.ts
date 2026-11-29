import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Api, errorMessage } from '../core/api';
import { today } from '../core/format';
import { Notification, Reservation } from '../core/models';
import { UI } from '../core/ui';

@Component({
  selector: 'app-my-bookings',
  imports: [RouterLink, ...UI],
  template: `
    <div class="page">
      <div class="page-head">
        <div><div class="eyebrow">Your stays</div><h1>My bookings</h1></div>
        <a class="btn brass" routerLink="/">Book another room</a>
      </div>
      @if (error()) { <div class="alert error" role="alert">{{ error() }}</div> }
      @if (message()) { <div class="alert success">{{ message() }}</div> }
      <div class="layout">
        <div>
          @if (loaded() && list().length === 0) { <div class="card empty">You have no bookings yet.</div> }
          @for (r of list(); track r.id) {
            <article class="card booking">
              <div class="card-head">
                <div>
                  <h3>{{ r.room.roomType.name }} · Room {{ r.room.roomNumber }}</h3>
                  <span class="mono muted">{{ r.bookingRef }}</span>
                </div>
                <app-status [value]="r.status" />
              </div>
              <dl class="kv">
                <dt>Dates</dt><dd>{{ r.checkIn | day }} → {{ r.checkOut | day }} ({{ r.nights }} {{ r.nights === 1 ? 'night' : 'nights' }})</dd>
                <dt>Guests</dt><dd>{{ r.guests }}</dd>
                <dt>Room charges</dt><dd>{{ r.roomCharges | money }}</dd>
              </dl>
              <div class="row actions">
                @if (r.status === 'PENDING_PAYMENT') { <a class="btn brass sm" [routerLink]="['/pay', r.id]">Complete payment</a> }
                <a class="btn ghost sm" [routerLink]="['/invoice', r.id]">Invoice</a>
                @if (canCancel(r)) { <button class="btn danger sm" (click)="cancel(r)" [disabled]="busyId() === r.id">Cancel booking</button> }
              </div>
            </article>
          }
        </div>
        <aside class="card">
          <h3>Messages</h3>
          @for (n of notes(); track n.id) {
            <div class="note"><strong>{{ n.subject }}</strong><p class="small">{{ n.message }}</p><span class="small muted">{{ n.createdAt | when }}</span></div>
          } @empty { <p class="muted small">No messages yet.</p> }
        </aside>
      </div>
    </div>
  `,
  styles: `
    .layout { display: grid; grid-template-columns: 2fr 1fr; gap: 16px; align-items: start; }
    .booking + .booking { margin-top: 12px; }
    .actions { margin-top: 14px; }
    .note { padding: 10px 0; border-top: 1px solid var(--line-2); }
    .note p { margin: 2px 0; }
    @media (max-width: 860px) { .layout { grid-template-columns: 1fr; } }
  `,
})
export class MyBookingsPage implements OnInit {
  private api = inject(Api);
  list = signal<Reservation[]>([]);
  notes = signal<Notification[]>([]);
  loaded = signal(false);
  busyId = signal<number | null>(null);
  error = signal('');
  message = signal('');
  private todayIso = today();

  ngOnInit() { this.load(); }

  load() {
    this.api.myReservations().subscribe({ next: l => { this.list.set(l); this.loaded.set(true); }, error: e => this.error.set(errorMessage(e)) });
    this.api.myNotifications().subscribe({ next: n => this.notes.set(n.slice(0, 12)) });
  }

  canCancel(r: Reservation) {
    return (r.status === 'PENDING_PAYMENT' || r.status === 'CONFIRMED') && r.checkIn > this.todayIso;
  }

  cancel(r: Reservation) {
    if (!confirm(`Cancel booking ${r.bookingRef}? Any payment will be refunded.`)) return;
    this.busyId.set(r.id);
    this.api.cancel(r.id).subscribe({
      next: () => { this.message.set(`Booking ${r.bookingRef} was cancelled.`); this.busyId.set(null); this.load(); },
      error: e => { this.error.set(errorMessage(e)); this.busyId.set(null); },
    });
  }
}
