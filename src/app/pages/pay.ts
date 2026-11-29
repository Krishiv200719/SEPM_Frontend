import { Component, OnInit, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Api, errorMessage } from '../core/api';
import { Auth } from '../core/auth';
import { newKey } from '../core/format';
import { Invoice, Payment, PaymentMethod } from '../core/models';
import { UI } from '../core/ui';

@Component({
  selector: 'app-pay',
  imports: [FormsModule, RouterLink, ...UI],
  template: `
    <div class="page narrow">
      <div class="eyebrow">Step 3 of 3</div>
      <h1>Payment</h1>
      @if (error()) { <div class="alert error" role="alert">{{ error() }}</div> }
      @if (result(); as p) {
        @if (p.status === 'SUCCESS') {
          <div class="alert success">Payment of {{ p.amount | money }} received (ref {{ p.transactionId }}). Your booking is confirmed.</div>
        } @else {
          <div class="alert error">The payment did not go through. No money was taken. You can try again below.</div>
        }
      }
      @if (inv(); as i) {
        <div class="card">
          <div class="card-head">
            <h2>{{ i.reservation.bookingRef }}</h2>
            <app-status [value]="i.reservation.status" />
          </div>
          <p class="muted">Room {{ i.reservation.room.roomNumber }} · {{ i.reservation.room.roomType.name }} ·
            {{ i.reservation.checkIn | day }} → {{ i.reservation.checkOut | day }} ({{ i.reservation.nights }} nights)</p>
          <table>
            <tr><td>Room charges</td><td class="right num">{{ i.roomCharges | money }}</td></tr>
            @for (c of i.serviceCharges; track c.id) { <tr><td>{{ c.description }}</td><td class="right num">{{ c.amount | money }}</td></tr> }
            <tr><td>Tax ({{ i.taxRate * 100 }}%)</td><td class="right num">{{ i.tax | money }}</td></tr>
            <tr><td><strong>Total</strong></td><td class="right num"><strong>{{ i.total | money }}</strong></td></tr>
            <tr><td>Paid</td><td class="right num">{{ i.paid | money }}</td></tr>
            <tr class="due"><td><strong>Balance due</strong></td><td class="right num"><strong>{{ i.balanceDue | money }}</strong></td></tr>
          </table>
        </div>

        @if (i.balanceDue > 0 && canPay(i)) {
          <form class="card stack" (ngSubmit)="pay()">
            <h3>Choose a payment method</h3>
            <div class="methods">
              @for (m of methods(); track m.value) {
                <label class="method" [class.on]="method === m.value">
                  <input type="radio" name="method" [value]="m.value" [(ngModel)]="method" /> {{ m.text }}
                </label>
              }
            </div>
            <p class="small muted">This is a demo payment gateway: no real money moves and no card details are collected.</p>
            <label class="check"><input type="checkbox" name="fail" [(ngModel)]="simulateFailure" /> Simulate a declined payment</label>
            <button class="btn brass block" [disabled]="busy()">{{ busy() ? 'Processing…' : 'Pay ' + (i.balanceDue | money) }}</button>
          </form>
        } @else if (i.balanceDue <= 0) {
          <div class="row"><a class="btn" routerLink="/my-bookings">Go to my bookings</a>
            <a class="btn ghost" [routerLink]="['/invoice', i.reservation.id]">View invoice</a></div>
        }
      }
    </div>
  `,
  styles: `
    .narrow { max-width: 720px; }
    .due td { border-top: 1px solid var(--line); background: var(--brass-soft); }
    .methods { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 8px; }
    .method { border: 1px solid var(--line); border-radius: 8px; padding: 10px 12px; display: flex; gap: 8px; align-items: center; cursor: pointer; font-weight: 600; font-size: 14px; }
    .method.on { border-color: var(--brass); background: var(--brass-soft); }
  `,
})
export class PayPage implements OnInit {
  private api = inject(Api);
  private auth = inject(Auth);
  readonly id = input.required<string>();

  inv = signal<Invoice | null>(null);
  result = signal<Payment | null>(null);
  busy = signal(false);
  error = signal('');
  method: PaymentMethod = 'UPI';
  simulateFailure = false;
  /** One key per attempt: a double-click or retry of the same attempt cannot charge twice. */
  private key = newKey();

  methods() {
    const list: { value: PaymentMethod; text: string }[] = [
      { value: 'UPI', text: 'UPI' }, { value: 'CARD', text: 'Card' }, { value: 'NET_BANKING', text: 'Net banking' },
    ];
    if (this.auth.isStaff()) list.push({ value: 'CASH', text: 'Cash (front desk)' });
    return list;
  }

  canPay(i: Invoice) { return !['CANCELLED', 'CHECKED_OUT'].includes(i.reservation.status); }

  ngOnInit() { this.load(); }

  load() {
    this.api.invoice(Number(this.id())).subscribe({ next: i => this.inv.set(i), error: e => this.error.set(errorMessage(e)) });
  }

  pay() {
    this.busy.set(true);
    this.error.set('');
    this.api.pay(Number(this.id()), this.method, this.key, this.simulateFailure).subscribe({
      next: p => {
        this.result.set(p);
        this.key = newKey();
        this.busy.set(false);
        this.load();
      },
      error: e => { this.error.set(errorMessage(e)); this.busy.set(false); },
    });
  }
}
