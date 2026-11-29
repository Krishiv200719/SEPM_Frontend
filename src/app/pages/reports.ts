import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Api, errorMessage } from '../core/api';
import { addDays, downloadBlob, today } from '../core/format';
import { AuditEntry, GuestHistoryRow, OccupancyRow, Payment, RevenueRow, StatusCount, Task } from '../core/models';
import { UI } from '../core/ui';

type Tab = 'occupancy' | 'revenue' | 'reservations' | 'housekeeping' | 'guests' | 'payments' | 'audit';

@Component({
  selector: 'app-reports',
  imports: [FormsModule, ...UI],
  template: `
    <div class="page">
      <div class="page-head">
        <div><div class="eyebrow">Administration</div><h1>Reports</h1><p>Every report can be downloaded as CSV for Excel or Google Sheets.</p></div>
      </div>
      @if (error()) { <div class="alert error" role="alert">{{ error() }}</div> }
      <div class="tabs">
        @for (t of tabs; track t.id) { <button [class.on]="tab() === t.id" (click)="open(t.id)">{{ t.text }}</button> }
      </div>

      @if (tab() === 'occupancy' || tab() === 'revenue') {
        <div class="row range">
          <label class="field">From <input type="date" [(ngModel)]="from" /></label>
          <label class="field">To <input type="date" [(ngModel)]="to" /></label>
          <button class="btn ghost" (click)="open(tab())">Update</button>
          <span class="spacer"></span>
          <button class="btn" (click)="csv(tab())">Download CSV</button>
        </div>
      } @else if (tab() !== 'payments' && tab() !== 'audit') {
        <div class="row range"><span class="spacer"></span><button class="btn" (click)="csv(tab())">Download CSV</button></div>
      }

      <div class="card">
        @switch (tab()) {
          @case ('occupancy') {
            <h2>Occupancy by night</h2>
            <p class="muted small">Average {{ avgOcc() }}% across {{ occ().length }} nights</p>
            <div class="chart">
              @for (r of occ(); track r.date) {
                <div class="col" [title]="r.date + ': ' + r.occupiedRooms + '/' + r.totalRooms + ' rooms (' + r.rate + '%)'">
                  <div class="fill" [style.height.%]="r.rate"></div>
                </div>
              }
            </div>
            <div class="axis small muted"><span>{{ from | day }}</span><span>{{ to | day }}</span></div>
            <table class="mt">
              <thead><tr><th>Date</th><th class="right">Rooms sold</th><th class="right">Total rooms</th><th class="right">Occupancy</th></tr></thead>
              <tbody>@for (r of occ(); track r.date) {
                <tr><td>{{ r.date | day }}</td><td class="right num">{{ r.occupiedRooms }}</td><td class="right num">{{ r.totalRooms }}</td><td class="right num">{{ r.rate }}%</td></tr>
              }</tbody>
            </table>
          }
          @case ('revenue') {
            <h2>Revenue (successful payments)</h2>
            <p class="muted small">Total {{ revTotal() | money }} from {{ revCount() }} payments</p>
            <div class="chart">
              @for (r of rev(); track r.date) {
                <div class="col" [title]="r.date + ': ' + r.amount"><div class="fill brass" [style.height.%]="revMax() ? (r.amount / revMax()) * 100 : 0"></div></div>
              }
            </div>
            <div class="axis small muted"><span>{{ from | day }}</span><span>{{ to | day }}</span></div>
            <table class="mt">
              <thead><tr><th>Date</th><th class="right">Payments</th><th class="right">Amount</th></tr></thead>
              <tbody>@for (r of rev(); track r.date) { @if (r.payments > 0) {
                <tr><td>{{ r.date | day }}</td><td class="right num">{{ r.payments }}</td><td class="right num">{{ r.amount | money }}</td></tr>
              } }</tbody>
            </table>
          }
          @case ('reservations') {
            <h2>Reservations by status</h2>
            <div class="grid grid-4 mt">
              @for (s of summary(); track s.status) {
                <div class="stat"><div class="k">{{ s.status | label }}</div><div class="v">{{ s.count }}</div></div>
              }
            </div>
          }
          @case ('housekeeping') {
            <h2>Housekeeping status</h2>
            <table>
              <thead><tr><th>Room</th><th>Task</th><th>Assigned to</th><th>Status</th><th>Created</th><th>Finished</th></tr></thead>
              <tbody>@for (t of tasks(); track t.id) {
                <tr><td>{{ t.room.roomNumber }}</td><td>{{ t.notes }}</td><td>{{ t.assignedTo?.fullName ?? '—' }}</td>
                  <td><app-status [value]="t.status" /></td><td class="small">{{ t.createdAt | when }}</td><td class="small">{{ t.completedAt | when }}</td></tr>
              }</tbody>
            </table>
          }
          @case ('guests') {
            <h2>Guest history</h2>
            <table>
              <thead><tr><th>Guest</th><th class="right">Stays</th><th class="right">Nights</th><th class="right">Total paid</th></tr></thead>
              <tbody>@for (g of guests(); track g.guestId) {
                <tr><td>{{ g.fullName }}<div class="small muted">{{ g.email }}</div></td><td class="right num">{{ g.stays }}</td>
                  <td class="right num">{{ g.nights }}</td><td class="right num">{{ g.totalPaid | money }}</td></tr>
              }</tbody>
            </table>
          }
          @case ('payments') {
            <h2>Payments</h2>
            <table>
              <thead><tr><th>Date</th><th>Booking</th><th>Method</th><th>Reference</th><th>Status</th><th class="right">Amount</th><th></th></tr></thead>
              <tbody>@for (p of payments(); track p.id) {
                <tr><td class="small">{{ p.createdAt | when }}</td><td class="mono">{{ p.bookingRef }}</td><td>{{ p.method | label }}</td>
                  <td class="mono">{{ p.transactionId ?? '—' }}</td><td><app-status [value]="p.status" /></td>
                  <td class="right num">{{ p.amount | money }}</td>
                  <td class="right">@if (p.status === 'SUCCESS') { <button class="btn danger sm" (click)="refund(p)">Refund</button> }</td></tr>
              }</tbody>
            </table>
          }
          @case ('audit') {
            <h2>Audit trail</h2>
            <p class="muted small">The latest 200 actions recorded by the system.</p>
            <table>
              <thead><tr><th>When</th><th>Who</th><th>Action</th><th>Details</th></tr></thead>
              <tbody>@for (a of audit(); track a.id) {
                <tr><td class="small">{{ a.createdAt | when }}</td><td class="small">{{ a.actor }}</td><td><span class="badge">{{ a.action | label }}</span></td><td class="small">{{ a.details }}</td></tr>
              }</tbody>
            </table>
          }
        }
      </div>
    </div>
  `,
  styles: `
    .range { margin-bottom: 14px; align-items: flex-end; }
    .range .field { width: 170px; }
    .mt { margin-top: 16px; }
    .chart { display: flex; align-items: flex-end; gap: 3px; height: 180px; padding: 8px 0; border-bottom: 1px solid var(--line); margin-top: 12px; }
    .col { flex: 1; height: 100%; display: flex; align-items: flex-end; }
    .fill { width: 100%; background: var(--navy-2); border-radius: 3px 3px 0 0; min-height: 1px; }
    .fill.brass { background: var(--brass); }
    .axis { display: flex; justify-content: space-between; margin-top: 4px; }
  `,
})
export class ReportsPage implements OnInit {
  private api = inject(Api);
  tabs: { id: Tab; text: string }[] = [
    { id: 'occupancy', text: 'Occupancy' }, { id: 'revenue', text: 'Revenue' }, { id: 'reservations', text: 'Reservations' },
    { id: 'housekeeping', text: 'Housekeeping' }, { id: 'guests', text: 'Guest history' }, { id: 'payments', text: 'Payments' },
    { id: 'audit', text: 'Audit trail' },
  ];
  tab = signal<Tab>('occupancy');
  from = addDays(today(), -29);
  to = today();
  error = signal('');

  occ = signal<OccupancyRow[]>([]);
  rev = signal<RevenueRow[]>([]);
  summary = signal<StatusCount[]>([]);
  tasks = signal<Task[]>([]);
  guests = signal<GuestHistoryRow[]>([]);
  payments = signal<Payment[]>([]);
  audit = signal<AuditEntry[]>([]);

  avgOcc = computed(() => {
    const r = this.occ();
    return r.length ? Math.round((r.reduce((s, x) => s + x.rate, 0) / r.length) * 10) / 10 : 0;
  });
  revTotal = computed(() => this.rev().reduce((s, r) => s + r.amount, 0));
  revCount = computed(() => this.rev().reduce((s, r) => s + r.payments, 0));
  revMax = computed(() => Math.max(0, ...this.rev().map(r => r.amount)));

  ngOnInit() { this.open('occupancy'); }

  open(t: Tab) {
    this.tab.set(t);
    this.error.set('');
    const err = (e: unknown) => this.error.set(errorMessage(e));
    switch (t) {
      case 'occupancy': this.api.occupancy(this.from, this.to).subscribe({ next: r => this.occ.set(r), error: err }); break;
      case 'revenue': this.api.revenue(this.from, this.to).subscribe({ next: r => this.rev.set(r), error: err }); break;
      case 'reservations': this.api.reservationSummary().subscribe({ next: r => this.summary.set(r), error: err }); break;
      case 'housekeeping': this.api.tasks().subscribe({ next: r => this.tasks.set(r), error: err }); break;
      case 'guests': this.api.guestHistory().subscribe({ next: r => this.guests.set(r), error: err }); break;
      case 'payments': this.api.payments().subscribe({ next: r => this.payments.set(r), error: err }); break;
      case 'audit': this.api.audit().subscribe({ next: r => this.audit.set(r), error: err }); break;
    }
  }

  csv(t: Tab) {
    const dated = t === 'occupancy' || t === 'revenue';
    this.api.csv(t, dated ? this.from : undefined, dated ? this.to : undefined).subscribe({
      next: b => downloadBlob(b, `${t}-report.csv`),
      error: e => this.error.set(errorMessage(e)),
    });
  }

  refund(p: Payment) {
    if (!confirm(`Refund ${p.amount} for ${p.bookingRef}?`)) return;
    this.api.refund(p.id).subscribe({ next: () => this.open('payments'), error: e => this.error.set(errorMessage(e)) });
  }
}
