import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Api, errorMessage } from '../core/api';
import { Reservation, ReservationStatus } from '../core/models';
import { UI } from '../core/ui';
import { Observable } from 'rxjs';

type Tab = 'arrivals' | 'inhouse' | 'departures' | 'all';

@Component({
  selector: 'app-desk',
  imports: [FormsModule, RouterLink, ...UI],
  template: `
    <div class="page">
      <div class="page-head">
        <div><div class="eyebrow">Reception</div><h1>Front desk</h1><p>Check guests in and out, take payments and add charges to a stay.</p></div>
        <a class="btn brass" routerLink="/">New walk-in booking</a>
      </div>
      @if (error()) { <div class="alert error" role="alert">{{ error() }}</div> }
      @if (message()) { <div class="alert success">{{ message() }}</div> }

      <div class="tabs">
        <button [class.on]="tab() === 'arrivals'" (click)="show('arrivals')">Arrivals today</button>
        <button [class.on]="tab() === 'inhouse'" (click)="show('inhouse')">In house</button>
        <button [class.on]="tab() === 'departures'" (click)="show('departures')">Departures today</button>
        <button [class.on]="tab() === 'all'" (click)="show('all')">All reservations</button>
      </div>

      @if (tab() === 'all') {
        <div class="row filter">
          <label class="field">Status
            <select [ngModel]="status()" (ngModelChange)="status.set($event); load()">
              <option value="">All</option>
              @for (s of statuses; track s) { <option [value]="s">{{ s | label }}</option> }
            </select>
          </label>
          <label class="field grow">Search <input [ngModel]="q()" (ngModelChange)="q.set($event)" placeholder="Guest name, email, booking ref or room" /></label>
        </div>
      }

      @if (charging(); as c) {
        <form class="card charge" (ngSubmit)="addCharge(c)">
          <h3>Add a charge to {{ c.bookingRef }} (room {{ c.room.roomNumber }})</h3>
          <div class="form-grid">
            <label class="field">Description <input name="d" [(ngModel)]="chargeText" placeholder="Room service, laundry…" required /></label>
            <label class="field">Amount (₹) <input name="a" type="number" min="1" step="1" [(ngModel)]="chargeAmount" required /></label>
            <div class="row"><button class="btn">Add charge</button><button type="button" class="btn ghost" (click)="charging.set(null)">Cancel</button></div>
          </div>
        </form>
      }

      <div class="card table-wrap">
        <table>
          <thead><tr><th>Booking</th><th>Guest</th><th>Room</th><th>Stay</th><th>Status</th><th class="right">Actions</th></tr></thead>
          <tbody>
            @for (r of filtered(); track r.id) {
              <tr>
                <td class="mono">{{ r.bookingRef }}</td>
                <td>{{ r.guest.fullName }}<div class="small muted">{{ r.guest.email }}</div></td>
                <td>{{ r.room.roomNumber }}<div class="small muted">{{ r.room.roomType.name }}</div></td>
                <td>{{ r.checkIn | day }} → {{ r.checkOut | day }}<div class="small muted">{{ r.nights }} nights · {{ r.guests }} guests</div></td>
                <td><app-status [value]="r.status" /></td>
                <td class="right">
                  <div class="row end">
                    @if (r.status === 'PENDING_PAYMENT') { <a class="btn brass sm" [routerLink]="['/pay', r.id]">Take payment</a> }
                    @if (r.status === 'CONFIRMED') { <button class="btn sm" (click)="act(r, 'in')" [disabled]="busy()">Check in</button> }
                    @if (r.status === 'CHECKED_IN') {
                      <button class="btn ghost sm" (click)="startCharge(r)">Add charge</button>
                      <a class="btn ghost sm" [routerLink]="['/pay', r.id]">Settle bill</a>
                      <button class="btn sm" (click)="act(r, 'out')" [disabled]="busy()">Check out</button>
                    }
                    <a class="btn ghost sm" [routerLink]="['/invoice', r.id]">Invoice</a>
                    @if (r.status === 'PENDING_PAYMENT' || r.status === 'CONFIRMED') {
                      <button class="btn danger sm" (click)="act(r, 'cancel')" [disabled]="busy()">Cancel</button>
                    }
                  </div>
                </td>
              </tr>
            } @empty { <tr><td colspan="6" class="empty">Nothing to show here.</td></tr> }
          </tbody>
        </table>
      </div>
    </div>
  `,
  styles: `
    .filter { margin-bottom: 14px; align-items: flex-end; }
    .filter .field { min-width: 180px; }
    .filter .grow { flex: 1; }
    .end { justify-content: flex-end; }
    .charge { margin-bottom: 16px; border-color: var(--brass); }
  `,
})
export class DeskPage implements OnInit {
  private api = inject(Api);
  statuses: ReservationStatus[] = ['PENDING_PAYMENT', 'CONFIRMED', 'CHECKED_IN', 'CHECKED_OUT', 'CANCELLED'];

  tab = signal<Tab>('arrivals');
  status = signal<ReservationStatus | ''>('');
  q = signal('');
  list = signal<Reservation[]>([]);
  busy = signal(false);
  error = signal('');
  message = signal('');
  charging = signal<Reservation | null>(null);
  chargeText = '';
  chargeAmount: number | null = null;

  filtered = computed(() => {
    const q = this.q().trim().toLowerCase();
    if (!q) return this.list();
    return this.list().filter(r => [r.bookingRef, r.guest.fullName, r.guest.email, r.room.roomNumber].some(v => v.toLowerCase().includes(q)));
  });

  ngOnInit() { this.load(); }

  show(t: Tab) { this.tab.set(t); this.message.set(''); this.load(); }

  load() {
    const source: Observable<Reservation[]> =
      this.tab() === 'arrivals' ? this.api.arrivals()
      : this.tab() === 'departures' ? this.api.departures()
      : this.tab() === 'inhouse' ? this.api.reservations('CHECKED_IN')
      : this.api.reservations(this.status());
    source.subscribe({ next: l => this.list.set(l), error: e => this.error.set(errorMessage(e)) });
  }

  act(r: Reservation, what: 'in' | 'out' | 'cancel') {
    if (what === 'cancel' && !confirm(`Cancel ${r.bookingRef}? Any payment will be refunded.`)) return;
    const call = what === 'in' ? this.api.checkIn(r.id) : what === 'out' ? this.api.checkOut(r.id) : this.api.cancel(r.id);
    const done = what === 'in' ? 'checked in' : what === 'out' ? 'checked out; the room has been sent for cleaning' : 'cancelled';
    this.busy.set(true);
    this.error.set('');
    call.subscribe({
      next: () => { this.message.set(`${r.guest.fullName} (${r.bookingRef}) ${done}.`); this.busy.set(false); this.load(); },
      error: e => { this.error.set(errorMessage(e)); this.busy.set(false); },
    });
  }

  startCharge(r: Reservation) { this.charging.set(r); this.chargeText = ''; this.chargeAmount = null; }

  addCharge(r: Reservation) {
    if (!this.chargeText.trim() || !this.chargeAmount || this.chargeAmount < 1) { this.error.set('Enter a description and an amount of at least ₹1.'); return; }
    this.api.addCharge(r.id, this.chargeText.trim(), this.chargeAmount).subscribe({
      next: c => { this.message.set(`Added ${c.description} to ${r.bookingRef}.`); this.charging.set(null); this.error.set(''); },
      error: e => this.error.set(errorMessage(e)),
    });
  }
}
