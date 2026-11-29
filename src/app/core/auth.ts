import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, tap, throwError } from 'rxjs';
import { Api } from './api';
import { AuthResponse, Role, User } from './models';

const TOKEN_KEY = 'hms.token';
const USER_KEY = 'hms.user';

@Injectable({ providedIn: 'root' })
export class Auth {
  private api = inject(Api);
  private router = inject(Router);

  readonly user = signal<User | null>(readUser());
  readonly isLoggedIn = computed(() => this.user() !== null);
  readonly isStaff = computed(() => !!this.user() && this.user()!.role !== 'GUEST');

  token(): string | null { return localStorage.getItem(TOKEN_KEY); }

  login(email: string, password: string) { return this.api.login(email, password).pipe(tap(r => this.store(r))); }
  register(body: { fullName: string; email: string; password: string; phone?: string }) {
    return this.api.register(body).pipe(tap(r => this.store(r)));
  }

  logout(redirect = true) {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    this.user.set(null);
    if (redirect) this.router.navigateByUrl('/login');
  }

  hasRole(...roles: Role[]) { return !!this.user() && roles.includes(this.user()!.role); }

  /** Where each role lands after signing in. */
  homeFor(role: Role): string {
    switch (role) {
      case 'ADMIN': return '/dashboard';
      case 'RECEPTIONIST': return '/desk';
      case 'HOUSEKEEPING': return '/housekeeping';
      default: return '/';
    }
  }

  private store(r: AuthResponse) {
    localStorage.setItem(TOKEN_KEY, r.token);
    localStorage.setItem(USER_KEY, JSON.stringify(r.user));
    this.user.set(r.user);
  }
}

function readUser(): User | null {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY) ?? 'null');
  } catch {
    return null;
  }
}

/** Adds the bearer token and signs the user out when the server says the session is no longer valid. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(Auth);
  const token = auth.token();
  const authed = token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;
  return next(authed).pipe(
    catchError((err: unknown) => {
      if (err instanceof HttpErrorResponse && err.status === 401 && token && !req.url.endsWith('/auth/login')) {
        auth.logout();
      }
      return throwError(() => err);
    }),
  );
};

export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(Auth);
  if (auth.isLoggedIn()) return true;
  return inject(Router).createUrlTree(['/login'], { queryParams: { next: state.url } });
};

export function roleGuard(...roles: Role[]): CanActivateFn {
  return () => {
    const auth = inject(Auth);
    if (!auth.isLoggedIn()) return inject(Router).createUrlTree(['/login']);
    if (auth.hasRole(...roles)) return true;
    return inject(Router).createUrlTree([auth.homeFor(auth.user()!.role)]);
  };
}
