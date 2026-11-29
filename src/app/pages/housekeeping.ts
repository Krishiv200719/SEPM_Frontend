import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Api, errorMessage } from '../core/api';
import { Auth } from '../core/auth';
import { Room, RoomStatus, Task, TaskStatus, User } from '../core/models';
import { UI } from '../core/ui';

@Component({
  selector: 'app-housekeeping',
  imports: [FormsModule, ...UI],
  template: `
    <div class="page">
      <div class="page-head">
        <div><div class="eyebrow">Operations</div><h1>Housekeeping</h1><p>Cleaning tasks are created automatically at check-out. Finishing a task puts the room back on sale.</p></div>
      </div>
      @if (error()) { <div class="alert error" role="alert">{{ error() }}</div> }
      @if (message()) { <div class="alert success">{{ message() }}</div> }

      <div class="layout">
        <div class="card table-wrap">
          <div class="card-head">
            <h2>Tasks</h2>
            <label class="check"><input type="checkbox" [ngModel]="showDone()" (ngModelChange)="showDone.set($event)" /> Show finished</label>
          </div>
          <table>
            <thead><tr><th>Room</th><th>Task</th><th>Assigned to</th><th>Status</th><th class="right">Update</th></tr></thead>
            <tbody>
              @for (t of visibleTasks(); track t.id) {
                <tr>
                  <td><strong>{{ t.room.roomNumber }}</strong><div class="small muted">{{ t.room.roomType.name }}</div></td>
                  <td>{{ t.notes || 'Clean room' }}<div class="small muted">{{ t.createdAt | when }}</div></td>
                  <td>
                    @if (canManage() && t.status !== 'DONE') {
                      <select [ngModel]="t.assignedTo?.id ?? null" (ngModelChange)="assign(t, $event)">
                        <option [ngValue]="null">Unassigned</option>
                        @for (s of staff(); track s.id) { <option [ngValue]="s.id">{{ s.fullName }}</option> }
                      </select>
                    } @else { {{ t.assignedTo?.fullName ?? 'Unassigned' }} }
                  </td>
                  <td><app-status [value]="t.status" /></td>
                  <td class="right">
                    <div class="row end">
                      @if (t.status === 'PENDING') { <button class="btn ghost sm" (click)="setStatus(t, 'IN_PROGRESS')">Start</button> }
                      @if (t.status !== 'DONE') { <button class="btn sm" (click)="setStatus(t, 'DONE')">Mark done</button> }
                    </div>
                  </td>
                </tr>
              } @empty { <tr><td colspan="5" class="empty">No open tasks. Nice work.</td></tr> }
            </tbody>
          </table>
        </div>

        <div class="stack">
          @if (canManage()) {
            <form class="card stack" (ngSubmit)="createTask()">
              <h3>New task</h3>
              <label class="field">Room
                <select name="room" [(ngModel)]="newRoomId" required>
                  <option [ngValue]="null" disabled>Choose a room</option>
                  @for (r of rooms(); track r.id) { <option [ngValue]="r.id">{{ r.roomNumber }} · {{ r.status | label }}</option> }
                </select>
              </label>
              <label class="field">Assign to
                <select name="who" [(ngModel)]="newAssignee">
                  <option [ngValue]="null">Unassigned</option>
                  @for (s of staff(); track s.id) { <option [ngValue]="s.id">{{ s.fullName }}</option> }
                </select>
              </label>
              <label class="field">Notes <input name="notes" [(ngModel)]="newNotes" maxlength="300" placeholder="e.g. Replace towels" /></label>
              <button class="btn">Create task</button>
            </form>
          }
          <div class="card">
            <h3>Room status</h3>
            <table>
              @for (r of rooms(); track r.id) {
                <tr>
                  <td><strong>{{ r.roomNumber }}</strong></td>
                  <td>
                    @if (r.status === 'OCCUPIED') { <app-status value="OCCUPIED" /> }
                    @else {
                      <select [ngModel]="r.status" (ngModelChange)="setRoom(r, $event)">
                        @for (s of roomStatuses; track s) { <option [value]="s">{{ s | label }}</option> }
                      </select>
                    }
                  </td>
                </tr>
              }
            </table>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: `
    .layout { display: grid; grid-template-columns: 2fr 1fr; gap: 16px; align-items: start; }
    .end { justify-content: flex-end; }
    td select { min-height: 32px; padding: 4px 8px; }
    @media (max-width: 960px) { .layout { grid-template-columns: 1fr; } }
  `,
})
export class HousekeepingPage implements OnInit {
  private api = inject(Api);
  private auth = inject(Auth);
  roomStatuses: RoomStatus[] = ['AVAILABLE', 'CLEANING', 'MAINTENANCE'];

  tasks = signal<Task[]>([]);
  rooms = signal<Room[]>([]);
  staff = signal<User[]>([]);
  showDone = signal(false);
  error = signal('');
  message = signal('');
  canManage = computed(() => this.auth.hasRole('ADMIN', 'RECEPTIONIST'));
  visibleTasks = computed(() => this.tasks().filter(t => this.showDone() || t.status !== 'DONE'));

  newRoomId: number | null = null;
  newAssignee: number | null = null;
  newNotes = '';

  ngOnInit() {
    this.load();
    if (this.canManage()) this.api.users('HOUSEKEEPING').subscribe({ next: s => this.staff.set(s.filter(u => u.active)) });
  }

  load() {
    this.api.tasks().subscribe({ next: t => this.tasks.set(t), error: e => this.error.set(errorMessage(e)) });
    this.api.rooms().subscribe({ next: r => this.rooms.set(r) });
  }

  private ok(msg: string) { this.message.set(msg); this.error.set(''); this.load(); }
  private fail(e: unknown) { this.error.set(errorMessage(e)); this.message.set(''); this.load(); }

  setStatus(t: Task, s: TaskStatus) {
    this.api.setTaskStatus(t.id, s).subscribe({
      next: () => this.ok(s === 'DONE' ? `Room ${t.room.roomNumber} is clean and available again.` : `Started work on room ${t.room.roomNumber}.`),
      error: e => this.fail(e),
    });
  }

  assign(t: Task, staffId: number | null) {
    this.api.assignTask(t.id, staffId).subscribe({ next: () => this.ok(`Task for room ${t.room.roomNumber} updated.`), error: e => this.fail(e) });
  }

  setRoom(r: Room, s: RoomStatus) {
    this.api.setRoomStatus(r.id, s).subscribe({ next: () => this.ok(`Room ${r.roomNumber} set to ${s.toLowerCase()}.`), error: e => this.fail(e) });
  }

  createTask() {
    if (!this.newRoomId) { this.error.set('Choose a room.'); return; }
    this.api.createTask(this.newRoomId, this.newAssignee, this.newNotes).subscribe({
      next: t => { this.newNotes = ''; this.newRoomId = null; this.ok(`Task created for room ${t.room.roomNumber}.`); },
      error: e => this.fail(e),
    });
  }
}
