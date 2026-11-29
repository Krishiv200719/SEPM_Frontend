import { TestBed } from '@angular/core/testing';
import { provideHttpClient, withInterceptors, HttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { Component } from '@angular/core';

@Component({ template: '' })
class Blank {}
import { Auth, authInterceptor } from './auth';

describe('Auth', () => {
  let auth: Auth;
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: 'login', component: Blank }]), provideHttpClient(withInterceptors([authInterceptor])), provideHttpClientTesting()],
    });
    auth = TestBed.inject(Auth);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('stores the token and user after login', () => {
    auth.login('guest@hotel.com', 'Hotel@123').subscribe();
    const req = http.expectOne(r => r.url.endsWith('/auth/login'));
    expect(req.request.body).toEqual({ email: 'guest@hotel.com', password: 'Hotel@123' });
    req.flush({ token: 'abc.def.ghi', user: { id: 4, fullName: 'Demo Guest', email: 'guest@hotel.com', role: 'GUEST', active: true } });
    expect(auth.isLoggedIn()).toBe(true);
    expect(auth.isStaff()).toBe(false);
    expect(auth.token()).toBe('abc.def.ghi');
  });

  it('adds the bearer token to API calls', () => {
    localStorage.setItem('hms.token', 'tok-123');
    TestBed.inject(HttpClient).get('/api/reservations/my').subscribe();
    const req = http.expectOne('/api/reservations/my');
    expect(req.request.headers.get('Authorization')).toBe('Bearer tok-123');
    req.flush([]);
  });

  it('signs out when the server rejects the session', () => {
    localStorage.setItem('hms.token', 'expired');
    auth.user.set({ id: 1, fullName: 'X', email: 'x@y.z', phone: null, role: 'GUEST', active: true, createdAt: '' });
    TestBed.inject(HttpClient).get('/api/reservations/my').subscribe({ error: () => {} });
    http.expectOne('/api/reservations/my').flush({}, { status: 401, statusText: 'Unauthorized' });
    expect(auth.isLoggedIn()).toBe(false);
    expect(localStorage.getItem('hms.token')).toBeNull();
  });

  it('sends each role to its own home page', () => {
    expect(auth.homeFor('ADMIN')).toBe('/dashboard');
    expect(auth.homeFor('RECEPTIONIST')).toBe('/desk');
    expect(auth.homeFor('HOUSEKEEPING')).toBe('/housekeeping');
    expect(auth.homeFor('GUEST')).toBe('/');
  });
});
