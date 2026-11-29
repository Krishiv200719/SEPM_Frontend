import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Api, errorMessage } from '../core/api';
import { Auth } from '../core/auth';
import { Role, User } from '../core/models';
import { UI } from '../core/ui';

@Component({
  selector: 'app-admin-users',
  imports: [FormsModule, ...UI],
  template: `
    <div class="page">
      <div class="page-head"><div><div class="eyebrow">Administration</div><h1>Users and staff</h1></div></div>
      @if (error()) { <div class="alert error" role="alert">{{ error() }}</div> }
      @if (message()) { <div class="alert success">{{ message() }}</div> }
      <div class="layout">
        <div class="card table-wrap">
          <div class="card-head">
            <h2>Accounts</h2>
            <select [ngModel]="filter()" (ngModelChange)="filter.set($event); load()" class="narrow">
              <option value="">All roles</option>
              @for (r of roles; track r) { <option [value]="r">{{ r | label }}</option> }
            </select>
          </div>
          <table>
            <thead><tr><th>Name</th><th>Role</th><th>Joined</th><th>Status</th><th></th></tr></thead>
            <tbody>
              @for (u of users(); track u.id) {
                <tr>
                  <td>{{ u.fullName }}<div class="small muted">{{ u.email }}</div></td>
                  <td>{{ u.role | label }}</td>
                  <td class="small">{{ u.createdAt | day }}</td>
                  <td>@if (u.active) { <span class="badge ok">Active</span> } @else { <span class="badge bad">Deactivated</span> }</td>
                  <td class="right">
                    @if (u.id !== me()?.id) {
                      <button class="btn sm" [class.danger]="u.active" [class.ghost]="!u.active" (click)="toggle(u)">{{ u.active ? 'Deactivate' : 'Reactivate' }}</button>
                    }
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <form class="card stack" (ngSubmit)="create()">
          <h3>Add a staff account</h3>
          <label class="field">Full name <input name="n" [(ngModel)]="form.fullName" required /></label>
          <label class="field">Email <input name="e" type="email" [(ngModel)]="form.email" required /></label>
          <label class="field">Phone <input name="p" [(ngModel)]="form.phone" /></label>
          <label class="field">Role
            <select name="r" [(ngModel)]="form.role">
              @for (r of roles; track r) { <option [value]="r">{{ r | label }}</option> }
            </select>
          </label>
          <label class="field">Temporary password <input name="pw" type="password" [(ngModel)]="form.password" minlength="8" required /></label>
          <button class="btn">Create account</button>
        </form>
      </div>
    </div>
  `,
  styles: `
    .layout { display: grid; grid-template-columns: 2fr 1fr; gap: 16px; align-items: start; }
    .narrow { width: auto; }
    @media (max-width: 960px) { .layout { grid-template-columns: 1fr; } }
  `,
})
export class AdminUsersPage implements OnInit {
  private api = inject(Api);
  me = inject(Auth).user;
  roles: Role[] = ['ADMIN', 'RECEPTIONIST', 'HOUSEKEEPING', 'GUEST'];
  users = signal<User[]>([]);
  filter = signal<Role | ''>('');
  error = signal('');
  message = signal('');
  form = { fullName: '', email: '', phone: '', role: 'RECEPTIONIST' as Role, password: '' };

  ngOnInit() { this.load(); }

  load() {
    this.api.users(this.filter() || undefined).subscribe({ next: u => this.users.set(u), error: e => this.error.set(errorMessage(e)) });
  }

  toggle(u: User) {
    this.api.setUserActive(u.id, !u.active).subscribe({
      next: x => { this.message.set(`${x.fullName} is now ${x.active ? 'active' : 'deactivated'}.`); this.error.set(''); this.load(); },
      error: e => this.error.set(errorMessage(e)),
    });
  }

  create() {
    if (this.form.password.length < 8) { this.error.set('The password must be at least 8 characters.'); return; }
    this.api.createUser({ ...this.form, phone: this.form.phone || undefined }).subscribe({
      next: u => {
        this.message.set(`Created ${u.role.toLowerCase()} account for ${u.fullName}.`);
        this.error.set('');
        this.form = { fullName: '', email: '', phone: '', role: 'RECEPTIONIST', password: '' };
        this.load();
      },
      error: e => this.error.set(errorMessage(e)),
    });
  }
}
