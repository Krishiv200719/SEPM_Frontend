import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Api, errorMessage } from '../core/api';
import { Dashboard, Reservation, Room } from '../core/models';
import { UI } from '../core/ui';

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, ...UI],
  template: `
    <div class="page">
      <div class="page-head">
        <div><div class="eyebrow">Today</div><h1>Hotel overview</h1></div>
        <div class="row"><a class="btn ghost" routerLink="/admin/reports">Reports</a><a class="btn" routerLink="/desk">Front desk</a></div>
      </div>
      @if (error()) { <div class="alert error" role="alert">{{ error() }}</div> }
      @if (d(); as d) {
        <div class="grid grid-4">
          <div class="stat"><div class="k">Occupancy</div><div class="v">{{ d.occupancyRate }}%</div><div class="s">{{ d.occupied }} of {{ d.totalRooms }} rooms</div></div>
          <div class="stat"><div class="k">Arrivals today</div><div class="v">{{ d.arrivalsToday }}</div><div class="s">{{ d.inHouse }} guests in house</div></div>
          <div class="stat"><div class="k">Departures today</div><div class="v">{{ d.departuresToday }}</div><div class="s">{{ d.openTasks }} open housekeeping tasks</div></div>
          <div class="stat"><div class="k">Revenue this month</div><div class="v">{{ d.revenueThisMonth | money }}</div><div class="s">{{ d.pendingPayments }} bookings awaiting payment</div></div>
        </div>
        <div class="grid grid-2 mt">
          <div class="card">
            <div class="card-head"><h2>Room status</h2></div>
            <div class="bar">
              <span class="ok" [style.flex]="d.available"></span><span class="info" [style.flex]="d.occupied"></span>
              <span class="warn" [style.flex]="d.cleaning"></span><span class="bad" [style.flex]="d.maintenance"></span>
            </div>
            <div class="legend small">
              <span><i class="ok"></i>Available {{ d.available }}</span><span><i class="info"></i>Occupied {{ d.occupied }}</span>
              <span><i class="warn"></i>Cleaning {{ d.cleaning }}</span><span><i class="bad"></i>Maintenance {{ d.maintenance }}</span>
            </div>
            <div class="rooms">
              @for (r of rooms(); track r.id) {
                <div class="room" [class]="'room ' + r.status.toLowerCase()" [title]="r.roomType.name + ' · ' + r.status">{{ r.roomNumber }}</div>
              }
            </div>
          </div>
          <div class="card">
            <div class="card-head"><h2>Arriving today</h2><a class="small" routerLink="/desk">Open front desk</a></div>
            <table>
              @for (r of arrivals(); track r.id) {
                <tr><td>{{ r.guest.fullName }}<div class="small muted">{{ r.bookingRef }}</div></td><td>Room {{ r.room.roomNumber }}</td><td>{{ r.nights }} nights</td></tr>
              } @empty { <tr><td class="muted">No arrivals today.</td></tr> }
            </table>
          </div>
        </div>
      }
    </div>
  `,
  styles: `
    .mt { margin-top: 16px; }
    .bar { display: flex; height: 12px; border-radius: 6px; overflow: hidden; gap: 2px; background: var(--line-2); }
    .bar span.ok, .legend i.ok, .room.available { background: #9cc9ab; }
    .bar span.info, .legend i.info, .room.occupied { background: #93b3d8; }
    .bar span.warn, .legend i.warn, .room.cleaning { background: #e6c787; }
    .bar span.bad, .legend i.bad, .room.maintenance { background: #dea3a3; }
    .legend { display: flex; gap: 14px; flex-wrap: wrap; margin: 10px 0 14px; color: var(--ink-2); }
    .legend i { display: inline-block; width: 10px; height: 10px; border-radius: 3px; margin-right: 6px; vertical-align: -1px; }
    .rooms { display: grid; grid-template-columns: repeat(auto-fill, minmax(58px, 1fr)); gap: 6px; }
    .room { border-radius: 6px; padding: 10px 0; text-align: center; font-weight: 700; font-size: 13px; color: var(--ink); }
  `,
})
export class DashboardPage implements OnInit {
  private api = inject(Api);
  d = signal<Dashboard | null>(null);
  rooms = signal<Room[]>([]);
  arrivals = signal<Reservation[]>([]);
  error = signal('');

  ngOnInit() {
    this.api.dashboard().subscribe({ next: d => this.d.set(d), error: e => this.error.set(errorMessage(e)) });
    this.api.rooms().subscribe({ next: r => this.rooms.set(r) });
    this.api.arrivals().subscribe({ next: a => this.arrivals.set(a) });
  }
}
