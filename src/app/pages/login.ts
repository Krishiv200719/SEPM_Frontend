import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { errorMessage } from '../core/api';
import { Auth } from '../core/auth';

@Component({
  selector: 'app-login',
  imports: [FormsModule, RouterLink],
  template: `
    <div class="auth">
      <div class="card">
        <div class="eyebrow">Welcome back</div>
        <h1>Sign in</h1>
        <p class="muted">Guests, front desk, housekeeping and administrators all sign in here.</p>
        @if (error()) { <div class="alert error" role="alert">{{ error() }}</div> }
        <form (ngSubmit)="submit()" class="stack">
          <label class="field">Email
            <input name="email" type="email" [(ngModel)]="email" required autocomplete="username" />
          </label>
          <label class="field">Password
            <input name="password" type="password" [(ngModel)]="password" required autocomplete="current-password" />
          </label>
          <button class="btn block" [disabled]="busy()">{{ busy() ? 'Signing in…' : 'Sign in' }}</button>
        </form>
        <p class="small muted foot">New guest? <a routerLink="/register">Create an account</a></p>
      </div>
      <div class="card demo">
        <h3>Demo accounts</h3>
        <p class="small muted">Password for every demo account: <span class="mono">Hotel&#64;123</span></p>
        @for (d of demo; track d.email) {
          <button class="btn ghost sm block" type="button" (click)="fill(d.email)">{{ d.role }} · {{ d.email }}</button>
        }
      </div>
    </div>
  `,
  styles: `
    .auth { max-width: 860px; margin: 48px auto; padding: 0 16px; display: grid; grid-template-columns: 1.3fr 1fr; gap: 16px; align-items: start; }
    .foot { margin: 14px 0 0; }
    .demo .btn { justify-content: flex-start; margin-top: 8px; }
    @media (max-width: 720px) { .auth { grid-template-columns: 1fr; margin-top: 24px; } }
  `,
})
export class LoginPage {
  private auth = inject(Auth);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  email = '';
  password = '';
  busy = signal(false);
  error = signal('');
  demo = [
    { role: 'Admin', email: 'admin@hotel.com' },
    { role: 'Front desk', email: 'reception@hotel.com' },
    { role: 'Housekeeping', email: 'housekeeping@hotel.com' },
    { role: 'Guest', email: 'guest@hotel.com' },
  ];

  fill(email: string) {
    this.email = email;
    this.password = 'Hotel@123';
  }

  submit() {
    if (!this.email || !this.password) { this.error.set('Enter your email and password.'); return; }
    this.busy.set(true);
    this.error.set('');
    this.auth.login(this.email, this.password).subscribe({
      next: r => {
        const next = this.route.snapshot.queryParamMap.get('next');
        this.router.navigateByUrl(next && next.startsWith('/') ? next : this.auth.homeFor(r.user.role));
      },
      error: e => { this.error.set(errorMessage(e)); this.busy.set(false); },
    });
  }
}
