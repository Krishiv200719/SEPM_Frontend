import { Component, OnInit, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Api, errorMessage } from '../core/api';
import { Auth } from '../core/auth';
import { AvailableRoom } from '../core/models';
import { UI } from '../core/ui';

@Component({
  selector: 'app-book',
  imports: [FormsModule, RouterLink, ...UI],
  template: `
    <div class="page narrow">
      <div class="eyebrow">Step 2 of 3</div>
      <h1>Confirm your booking</h1>
      @if (error()) { <div class="alert error" role="alert">{{ error() }}</div> }
      @if (option(); as o) {
        <div class="card">
          <div class="card-head"><h2>Room {{ o.room.roomNumber }} · {{ o.room.roomType.name }}</h2></div>
          <dl class="kv">
            <dt>Check-in</dt><dd>{{ checkIn() | day }} (from 2:00 PM)</dd>
            <dt>Check-out</dt><dd>{{ checkOut() | day }} (by 11:00 AM)</dd>
            <dt>Guests</dt><dd>{{ guests() }}</dd>
            <dt>Nights</dt><dd>{{ o.nights }}</dd>
            <dt>Room charges</dt><dd><strong>{{ o.totalPrice | money }}</strong> <span class="muted small">+ 12% tax</span></dd>
          </dl>
        </div>
        <form class="card stack" (ngSubmit)="confirm(o)">
          @if (auth.isStaff()) {
            <label class="field"><span>Guest email <span class="hint">(the guest must already have an account)</span></span>
              <input name="guestEmail" type="email" [(ngModel)]="guestEmail" required />
            </label>
          }
          <label class="field"><span>Special requests <span class="hint">(optional)</span></span>
            <textarea name="requests" [(ngModel)]="requests" maxlength="500" placeholder="Late arrival, extra pillows, high floor…"></textarea>
          </label>
          <p class="small muted">Your room is held for 30 minutes while you complete payment.</p>
          <div class="row">
            <a class="btn ghost" routerLink="/">Back to search</a>
            <span class="spacer"></span>
            <button class="btn brass" [disabled]="busy()">{{ busy() ? 'Reserving…' : 'Reserve and continue to payment' }}</button>
          </div>
        </form>
      } @else if (!error()) {
        <div class="card empty">Checking availability…</div>
      }
    </div>
  `,
  styles: `.narrow { max-width: 720px; }`,
})
export class BookPage implements OnInit {
  private api = inject(Api);
  private router = inject(Router);
  protected auth = inject(Auth);

  readonly roomId = input.required<string>();
  readonly checkIn = input('');
  readonly checkOut = input('');
  readonly guests = input('1');

  option = signal<AvailableRoom | null>(null);
  busy = signal(false);
  error = signal('');
  requests = '';
  guestEmail = '';

  ngOnInit() {
    // re-check that the room is still free for these dates before showing the summary
    this.api.available(this.checkIn(), this.checkOut(), Number(this.guests())).subscribe({
      next: list => {
        const match = list.find(a => a.room.id === Number(this.roomId()));
        if (match) this.option.set(match);
        else this.error.set('Sorry, this room is no longer available for those dates. Please search again.');
      },
      error: e => this.error.set(errorMessage(e)),
    });
  }

  confirm(o: AvailableRoom) {
    this.busy.set(true);
    this.error.set('');
    this.api.book({
      roomId: o.room.id, checkIn: this.checkIn(), checkOut: this.checkOut(), guests: Number(this.guests()),
      specialRequests: this.requests || undefined, guestEmail: this.auth.isStaff() ? this.guestEmail : undefined,
    }).subscribe({
      next: r => this.router.navigate(['/pay', r.id]),
      error: e => { this.error.set(errorMessage(e)); this.busy.set(false); },
    });
  }
}
