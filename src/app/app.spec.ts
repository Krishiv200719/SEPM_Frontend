import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { App } from './app';
import { Auth } from './core/auth';

describe('App shell', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([]), provideHttpClient()],
    }).compileComponents();
  });

  it('shows sign-in links when nobody is signed in', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Sign in');
    expect(text).toContain('Create account');
    expect(text).not.toContain('Reports');
  });

  it('shows the admin menu to an administrator', async () => {
    const auth = TestBed.inject(Auth);
    auth.user.set({ id: 1, fullName: 'Hotel Administrator', email: 'admin@hotel.com', phone: null, role: 'ADMIN', active: true, createdAt: '' });
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const links = [...(fixture.nativeElement as HTMLElement).querySelectorAll('nav a')].map(a => a.textContent?.trim());
    expect(links).toEqual(['Dashboard', 'Front desk', 'Housekeeping', 'Rooms', 'Users', 'Reports']);
  });

  it('shows only guest links to a guest', async () => {
    TestBed.inject(Auth).user.set({ id: 4, fullName: 'Demo Guest', email: 'guest@hotel.com', phone: null, role: 'GUEST', active: true, createdAt: '' });
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const links = [...(fixture.nativeElement as HTMLElement).querySelectorAll('nav a')].map(a => a.textContent?.trim());
    expect(links).toEqual(['Book a room', 'My bookings']);
  });
});
