import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Auth } from './core/auth';
import { LabelPipe } from './core/ui';
import { Role } from './core/models';

interface NavItem { path: string; text: string; roles: Role[] | 'all'; }

const NAV: NavItem[] = [
  { path: '/', text: 'Book a room', roles: ['GUEST'] },
  { path: '/my-bookings', text: 'My bookings', roles: ['GUEST'] },
  { path: '/dashboard', text: 'Dashboard', roles: ['ADMIN'] },
  { path: '/desk', text: 'Front desk', roles: ['ADMIN', 'RECEPTIONIST'] },
  { path: '/housekeeping', text: 'Housekeeping', roles: ['ADMIN', 'RECEPTIONIST', 'HOUSEKEEPING'] },
  { path: '/admin/rooms', text: 'Rooms', roles: ['ADMIN'] },
  { path: '/admin/users', text: 'Users', roles: ['ADMIN'] },
  { path: '/admin/reports', text: 'Reports', roles: ['ADMIN'] },
];

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, LabelPipe],
  template: `
    <header class="top no-print">
      <div class="bar">
        <a class="brand" routerLink="/">
          <span class="mark">H</span>
          <span><strong>Hotel Management</strong><small>System</small></span>
        </a>
        <nav>
          @for (item of nav(); track item.path) {
            <a [routerLink]="item.path" routerLinkActive="on" [routerLinkActiveOptions]="{ exact: item.path === '/' }">{{ item.text }}</a>
          }
        </nav>
        <div class="who">
          @if (auth.user(); as u) {
            <span class="name">{{ u.fullName }} <small>{{ u.role | label }}</small></span>
            <button class="btn ghost sm" (click)="auth.logout()">Sign out</button>
          } @else {
            <a class="btn ghost sm" routerLink="/login">Sign in</a>
            <a class="btn sm" routerLink="/register">Create account</a>
          }
        </div>
      </div>
    </header>
    <main><router-outlet /></main>
  `,
  styles: `
    .top { background: var(--navy); color: #fff; position: sticky; top: 0; z-index: 10; }
    .bar { max-width: 1180px; margin: 0 auto; padding: 10px 24px; display: flex; align-items: center; gap: 24px; flex-wrap: wrap; }
    .brand { display: flex; align-items: center; gap: 10px; color: #fff; text-decoration: none; }
    .brand strong { display: block; font-family: var(--serif); font-size: 17px; font-weight: 600; line-height: 1.1; }
    .brand small { display: block; font-size: 11px; letter-spacing: .14em; text-transform: uppercase; color: #c9b48f; }
    .mark { width: 34px; height: 34px; border-radius: 8px; border: 1px solid #c9b48f; color: #e3cfa9; display: grid; place-items: center; font-family: var(--serif); font-size: 18px; }
    nav { display: flex; gap: 2px; flex: 1; flex-wrap: wrap; }
    nav a { color: #c8cede; text-decoration: none; font-size: 14px; font-weight: 500; padding: 7px 11px; border-radius: 6px; }
    nav a:hover { color: #fff; background: rgba(255,255,255,.07); }
    nav a.on { color: #fff; background: rgba(255,255,255,.12); }
    .who { display: flex; align-items: center; gap: 10px; }
    .name { font-size: 14px; text-align: right; line-height: 1.2; }
    .name small { display: block; color: #c9b48f; font-size: 11px; }
    .who .btn.ghost { background: transparent; color: #fff; border-color: rgba(255,255,255,.3); }
    .who .btn:not(.ghost) { background: var(--brass); border-color: var(--brass); }
  `,
})
export class App {
  protected auth = inject(Auth);
  protected nav = computed(() => {
    const u = this.auth.user();
    if (!u) return NAV.filter(n => n.path === '/');
    return NAV.filter(n => n.roles === 'all' || n.roles.includes(u.role));
  });
}
