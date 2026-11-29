import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Api, errorMessage } from '../core/api';
import { Auth } from '../core/auth';
import { addDays, today } from '../core/format';
import { AvailableRoom, RoomType } from '../core/models';
import { UI } from '../core/ui';

@Component({
  selector: 'app-search',
  imports: [FormsModule, ...UI],
  template: `
    <section class="hero">
      <div class="page">
        <div class="eyebrow">{{ auth.isStaff() ? 'Walk-in booking' : 'Stay with us' }}</div>
        <h1>{{ auth.isStaff() ? 'Book a room for a guest' : 'Find a room for your dates' }}</h1>
        <p>Live availability. Prices include every night of your stay; 12% tax is added at checkout.</p>
        <form class="search card" (ngSubmit)="search()">
          <div class="form-grid">
            <label class="field">Check-in <input type="date" name="in" [(ngModel)]="checkIn" [min]="minDate" required /></label>
            <label class="field">Check-out <input type="date" name="out" [(ngModel)]="checkOut" [min]="checkIn" required /></label>
            <label class="field">Guests
              <select name="guests" [(ngModel)]="guests">
                @for (n of [1,2,3,4,5]; track n) { <option [ngValue]="n">{{ n }} {{ n === 1 ? 'guest' : 'guests' }}</option> }
              </select>
            </label>
            <label class="field">Room type
              <select name="type" [(ngModel)]="typeId">
                <option [ngValue]="null">Any type</option>
                @for (t of types(); track t.id) { <option [ngValue]="t.id">{{ t.name }}</option> }
              </select>
            </label>
            <button class="btn brass" [disabled]="busy()">{{ busy() ? 'Searching…' : 'Search rooms' }}</button>
          </div>
        </form>
      </div>
    </section>

    <div class="page results">
      @if (error()) { <div class="alert error" role="alert">{{ error() }}</div> }
      @if (searched() && !busy()) {
        <div class="page-head">
          <div>
            <h2>{{ results().length }} {{ results().length === 1 ? 'room' : 'rooms' }} available</h2>
            <p>{{ checkIn | day }} → {{ checkOut | day }} · {{ guests }} {{ guests === 1 ? 'guest' : 'guests' }}</p>
          </div>
        </div>
        @if (results().length === 0) {
          <div class="card empty">No rooms are free for these dates. Try different dates or fewer guests.</div>
        }
        <div class="grid grid-3">
          @for (r of results(); track r.room.id) {
            <article class="card room">
              <div class="row">
                <span class="badge brass">{{ r.room.roomType.name }}</span>
                <span class="spacer"></span>
                <span class="muted small">Room {{ r.room.roomNumber }} · Floor {{ r.room.floor }}</span>
              </div>
              <h3>{{ r.room.roomType.name }} room</h3>
              <p class="muted small">{{ r.room.roomType.description }}</p>
              <p class="small"><strong>Sleeps {{ r.room.roomType.capacity }}</strong> · {{ r.room.roomType.amenities }}</p>
              <div class="price">
                <div><span class="big">{{ r.room.roomType.basePrice | money }}</span> <span class="muted small">/ night</span></div>
                <div class="muted small">{{ r.totalPrice | money }} for {{ r.nights }} {{ r.nights === 1 ? 'night' : 'nights' }}</div>
              </div>
              <button class="btn block" (click)="choose(r)">Select room</button>
            </article>
          }
        </div>
      } @else if (!searched()) {
        <div class="grid grid-4">
          @for (t of types(); track t.id) {
            <div class="card type">
              <h3>{{ t.name }}</h3>
              <p class="muted small">{{ t.description }}</p>
              <p class="small">From <strong>{{ t.basePrice | money }}</strong> / night · sleeps {{ t.capacity }}</p>
            </div>
          }
        </div>
      }
    </div>
  `,
  styles: `
    .hero { background: linear-gradient(180deg, #e9e3d7 0%, var(--paper) 100%); border-bottom: 1px solid var(--line); }
    .hero .page { padding-bottom: 32px; }
    .hero h1 { font-size: 36px; max-width: 640px; }
    .hero p { color: var(--ink-2); max-width: 560px; }
    .search { margin-top: 20px; }
    .results { padding-top: 24px; }
    .room { display: flex; flex-direction: column; gap: 6px; }
    .room h3 { margin-top: 8px; }
    .price { margin: auto 0 10px; padding-top: 10px; border-top: 1px solid var(--line-2); }
    .big { font-family: var(--serif); font-size: 22px; color: var(--navy); }
    .type p:last-child { margin: 0; }
  `,
})
export class SearchPage implements OnInit {
  private api = inject(Api);
  private router = inject(Router);
  protected auth = inject(Auth);

  minDate = today();
  checkIn = today();
  checkOut = addDays(today(), 1);
  guests = 2;
  typeId: number | null = null;

  types = signal<RoomType[]>([]);
  results = signal<AvailableRoom[]>([]);
  busy = signal(false);
  searched = signal(false);
  error = signal('');

  ngOnInit() {
    this.api.roomTypes().subscribe({ next: t => this.types.set(t), error: e => this.error.set(errorMessage(e)) });
  }

  search() {
    if (!this.checkIn || !this.checkOut || this.checkOut <= this.checkIn) {
      this.error.set('Choose a check-out date after the check-in date.');
      return;
    }
    this.busy.set(true);
    this.error.set('');
    this.api.available(this.checkIn, this.checkOut, this.guests, this.typeId).subscribe({
      next: r => { this.results.set(r); this.searched.set(true); this.busy.set(false); },
      error: e => { this.error.set(errorMessage(e)); this.busy.set(false); },
    });
  }

  choose(r: AvailableRoom) {
    this.router.navigate(['/book', r.room.id], { queryParams: { checkIn: this.checkIn, checkOut: this.checkOut, guests: this.guests } });
  }
}
