import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { errorMessage } from '../core/api';
import { Auth } from '../core/auth';

@Component({
  selector: 'app-register',
  imports: [FormsModule, RouterLink],
  template: `
    <div class="auth card">
      <div class="eyebrow">Guest account</div>
      <h1>Create an account</h1>
      <p class="muted">Book rooms, pay online and keep track of your stays.</p>
      @if (error()) { <div class="alert error" role="alert">{{ error() }}</div> }
      <form (ngSubmit)="submit()" class="stack">
        <label class="field">Full name <input name="fullName" [(ngModel)]="fullName" required maxlength="100" /></label>
        <label class="field">Email <input name="email" type="email" [(ngModel)]="email" required autocomplete="email" /></label>
        <label class="field"><span>Phone <span class="hint">(optional)</span></span>
          <input name="phone" type="tel" [(ngModel)]="phone" placeholder="98765 43210" />
        </label>
        <label class="field"><span>Password <span class="hint">(at least 8 characters)</span></span>
          <input name="password" type="password" [(ngModel)]="password" required minlength="8" autocomplete="new-password" />
        </label>
        <button class="btn block" [disabled]="busy()">{{ busy() ? 'Creating account…' : 'Create account' }}</button>
      </form>
      <p class="small muted foot">Already registered? <a routerLink="/login">Sign in</a></p>
    </div>
  `,
  styles: `.auth { max-width: 460px; margin: 48px auto; } .foot { margin: 14px 0 0; }`,
})
export class RegisterPage {
  private auth = inject(Auth);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  fullName = '';
  email = '';
  phone = '';
  password = '';
  busy = signal(false);
  error = signal('');

  submit() {
    if (!this.fullName.trim() || !this.email.trim()) { this.error.set('Name and email are required.'); return; }
    if (this.password.length < 8) { this.error.set('Password must be at least 8 characters.'); return; }
    this.busy.set(true);
    this.error.set('');
    this.auth.register({ fullName: this.fullName, email: this.email, password: this.password, phone: this.phone || undefined }).subscribe({
      next: () => {
        const next = this.route.snapshot.queryParamMap.get('next');
        this.router.navigateByUrl(next && next.startsWith('/') ? next : '/');
      },
      error: e => { this.error.set(errorMessage(e)); this.busy.set(false); },
    });
  }
}
