import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Api, errorMessage } from '../core/api';
import { Room, RoomType } from '../core/models';
import { UI } from '../core/ui';

@Component({
  selector: 'app-admin-rooms',
  imports: [FormsModule, ...UI],
  template: `
    <div class="page">
      <div class="page-head"><div><div class="eyebrow">Administration</div><h1>Rooms and pricing</h1></div></div>
      @if (error()) { <div class="alert error" role="alert">{{ error() }}</div> }
      @if (message()) { <div class="alert success">{{ message() }}</div> }

      <div class="card">
        <div class="card-head"><h2>Room types</h2></div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Name</th><th>Price / night</th><th>Sleeps</th><th>Amenities</th><th></th></tr></thead>
            <tbody>
              @for (t of types(); track t.id) {
                <tr>
                  <td><strong>{{ t.name }}</strong><div class="small muted">{{ t.description }}</div></td>
                  <td class="num">{{ t.basePrice | money }}</td><td>{{ t.capacity }}</td><td class="small">{{ t.amenities }}</td>
                  <td class="right"><div class="row end">
                    <button class="btn ghost sm" (click)="editType(t)">Edit</button>
                    <button class="btn danger sm" (click)="deleteType(t)">Delete</button>
                  </div></td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <form class="sub" (ngSubmit)="saveType()">
          <h3>{{ typeForm.id ? 'Edit ' + typeForm.name : 'Add a room type' }}</h3>
          <div class="form-grid">
            <label class="field">Name <input name="n" [(ngModel)]="typeForm.name" required /></label>
            <label class="field">Price per night (₹) <input name="p" type="number" min="1" [(ngModel)]="typeForm.basePrice" required /></label>
            <label class="field">Sleeps <input name="c" type="number" min="1" max="10" [(ngModel)]="typeForm.capacity" required /></label>
            <label class="field">Amenities <input name="a" [(ngModel)]="typeForm.amenities" /></label>
          </div>
          <label class="field desc">Description <input name="d" [(ngModel)]="typeForm.description" /></label>
          <div class="row"><button class="btn">{{ typeForm.id ? 'Save changes' : 'Add room type' }}</button>
            @if (typeForm.id) { <button type="button" class="btn ghost" (click)="resetType()">Cancel</button> }</div>
        </form>
      </div>

      <div class="card">
        <div class="card-head"><h2>Rooms ({{ rooms().length }})</h2></div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Room</th><th>Floor</th><th>Type</th><th>Status</th><th></th></tr></thead>
            <tbody>
              @for (r of rooms(); track r.id) {
                <tr>
                  <td><strong>{{ r.roomNumber }}</strong></td><td>{{ r.floor }}</td><td>{{ r.roomType.name }}</td>
                  <td><app-status [value]="r.status" /></td>
                  <td class="right"><div class="row end">
                    <button class="btn ghost sm" (click)="editRoom(r)">Edit</button>
                    <button class="btn danger sm" (click)="deleteRoom(r)">Delete</button>
                  </div></td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <form class="sub" (ngSubmit)="saveRoom()">
          <h3>{{ roomEditId ? 'Edit room ' + roomForm.roomNumber : 'Add a room' }}</h3>
          <div class="form-grid">
            <label class="field">Room number <input name="rn" [(ngModel)]="roomForm.roomNumber" required maxlength="10" /></label>
            <label class="field">Floor <input name="fl" type="number" min="0" [(ngModel)]="roomForm.floor" required /></label>
            <label class="field">Type
              <select name="rt" [(ngModel)]="roomForm.roomTypeId" required>
                @for (t of types(); track t.id) { <option [ngValue]="t.id">{{ t.name }}</option> }
              </select>
            </label>
            <div class="row"><button class="btn">{{ roomEditId ? 'Save' : 'Add room' }}</button>
              @if (roomEditId) { <button type="button" class="btn ghost" (click)="resetRoom()">Cancel</button> }</div>
          </div>
        </form>
      </div>
    </div>
  `,
  styles: `
    .sub { border-top: 1px solid var(--line); margin-top: 16px; padding-top: 16px; }
    .desc { margin: 12px 0; }
    .end { justify-content: flex-end; }
  `,
})
export class AdminRoomsPage implements OnInit {
  private api = inject(Api);
  types = signal<RoomType[]>([]);
  rooms = signal<Room[]>([]);
  error = signal('');
  message = signal('');

  typeForm: Partial<RoomType> = this.blankType();
  roomEditId: number | null = null;
  roomForm = { roomNumber: '', floor: 1, roomTypeId: 0 };

  ngOnInit() { this.load(); }

  load() {
    this.api.roomTypes().subscribe({
      next: t => { this.types.set(t); if (!this.roomForm.roomTypeId && t.length) this.roomForm.roomTypeId = t[0].id; },
      error: e => this.error.set(errorMessage(e)),
    });
    this.api.rooms().subscribe({ next: r => this.rooms.set(r) });
  }

  private done(msg: string) { this.message.set(msg); this.error.set(''); this.load(); }
  private fail(e: unknown) { this.error.set(errorMessage(e)); this.message.set(''); }

  blankType(): Partial<RoomType> { return { name: '', description: '', basePrice: 3000, capacity: 2, amenities: 'Wi-Fi, TV, AC' }; }
  resetType() { this.typeForm = this.blankType(); }
  editType(t: RoomType) { this.typeForm = { ...t }; }
  saveType() {
    this.api.saveRoomType(this.typeForm).subscribe({ next: t => { this.resetType(); this.done(`Saved room type ${t.name}.`); }, error: e => this.fail(e) });
  }
  deleteType(t: RoomType) {
    if (!confirm(`Delete room type ${t.name}?`)) return;
    this.api.deleteRoomType(t.id).subscribe({ next: () => this.done(`Deleted ${t.name}.`), error: e => this.fail(e) });
  }

  resetRoom() { this.roomEditId = null; this.roomForm = { roomNumber: '', floor: 1, roomTypeId: this.types()[0]?.id ?? 0 }; }
  editRoom(r: Room) { this.roomEditId = r.id; this.roomForm = { roomNumber: r.roomNumber, floor: r.floor, roomTypeId: r.roomType.id }; }
  saveRoom() {
    this.api.saveRoom(this.roomEditId, this.roomForm).subscribe({ next: r => { this.resetRoom(); this.done(`Saved room ${r.roomNumber}.`); }, error: e => this.fail(e) });
  }
  deleteRoom(r: Room) {
    if (!confirm(`Delete room ${r.roomNumber}?`)) return;
    this.api.deleteRoom(r.id).subscribe({ next: () => this.done(`Deleted room ${r.roomNumber}.`), error: e => this.fail(e) });
  }
}
