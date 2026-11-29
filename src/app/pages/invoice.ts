import { Component, OnInit, inject, input, signal } from '@angular/core';
import { Api, errorMessage } from '../core/api';
import { Invoice } from '../core/models';
import { UI } from '../core/ui';

@Component({
  selector: 'app-invoice',
  imports: [...UI],
  template: `
    <div class="page narrow">
      @if (error()) { <div class="alert error" role="alert">{{ error() }}</div> }
      @if (inv(); as i) {
        <div class="card invoice">
          <div class="card-head">
            <div><div class="eyebrow">Invoice</div><h1>{{ i.reservation.bookingRef }}</h1></div>
            <button class="btn ghost no-print" (click)="print()">Print</button>
          </div>
          <div class="grid grid-2">
            <dl class="kv">
              <dt>Guest</dt><dd>{{ i.reservation.guest.fullName }}</dd>
              <dt>Email</dt><dd>{{ i.reservation.guest.email }}</dd>
              <dt>Status</dt><dd><app-status [value]="i.reservation.status" /></dd>
            </dl>
            <dl class="kv">
              <dt>Room</dt><dd>{{ i.reservation.room.roomNumber }} ({{ i.reservation.room.roomType.name }})</dd>
              <dt>Stay</dt><dd>{{ i.reservation.checkIn | day }} → {{ i.reservation.checkOut | day }}</dd>
              <dt>Nights</dt><dd>{{ i.reservation.nights }}</dd>
            </dl>
          </div>
          <h3 class="sec">Charges</h3>
          <table>
            <thead><tr><th>Item</th><th class="right">Amount</th></tr></thead>
            <tbody>
              <tr><td>Room: {{ i.reservation.nights }} × {{ i.reservation.room.roomType.basePrice | money }}</td><td class="right num">{{ i.roomCharges | money }}</td></tr>
              @for (c of i.serviceCharges; track c.id) { <tr><td>{{ c.description }}</td><td class="right num">{{ c.amount | money }}</td></tr> }
              <tr><td>Subtotal</td><td class="right num">{{ i.subtotal | money }}</td></tr>
              <tr><td>Tax ({{ i.taxRate * 100 }}%)</td><td class="right num">{{ i.tax | money }}</td></tr>
              <tr class="total"><td>Total</td><td class="right num">{{ i.total | money }}</td></tr>
              <tr><td>Paid</td><td class="right num">{{ i.paid | money }}</td></tr>
              <tr class="total"><td>Balance due</td><td class="right num">{{ i.balanceDue | money }}</td></tr>
            </tbody>
          </table>
          <h3 class="sec">Payments</h3>
          <table>
            <thead><tr><th>Date</th><th>Method</th><th>Reference</th><th>Status</th><th class="right">Amount</th></tr></thead>
            <tbody>
              @for (p of i.payments; track p.id) {
                <tr><td>{{ p.createdAt | when }}</td><td>{{ p.method | label }}</td><td class="mono">{{ p.transactionId ?? '—' }}</td>
                  <td><app-status [value]="p.status" /></td><td class="right num">{{ p.amount | money }}</td></tr>
              } @empty { <tr><td colspan="5" class="muted">No payments yet.</td></tr> }
            </tbody>
          </table>
        </div>
      }
    </div>
  `,
  styles: `
    .narrow { max-width: 820px; }
    .sec { margin-top: 24px; }
    .total td { font-weight: 700; border-top: 1px solid var(--line); }
  `,
})
export class InvoicePage implements OnInit {
  private api = inject(Api);
  readonly id = input.required<string>();
  inv = signal<Invoice | null>(null);
  error = signal('');

  ngOnInit() {
    this.api.invoice(Number(this.id())).subscribe({ next: i => this.inv.set(i), error: e => this.error.set(errorMessage(e)) });
  }

  print() { window.print(); }
}
