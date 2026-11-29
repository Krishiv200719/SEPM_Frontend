import { Routes } from '@angular/router';
import { authGuard, roleGuard } from './core/auth';

export const routes: Routes = [
  { path: '', loadComponent: () => import('./pages/search').then(m => m.SearchPage), title: 'Book a room' },
  { path: 'login', loadComponent: () => import('./pages/login').then(m => m.LoginPage), title: 'Sign in' },
  { path: 'register', loadComponent: () => import('./pages/register').then(m => m.RegisterPage), title: 'Create account' },
  { path: 'book/:roomId', canActivate: [authGuard], loadComponent: () => import('./pages/book').then(m => m.BookPage), title: 'Confirm booking' },
  { path: 'pay/:id', canActivate: [authGuard], loadComponent: () => import('./pages/pay').then(m => m.PayPage), title: 'Payment' },
  { path: 'my-bookings', canActivate: [authGuard], loadComponent: () => import('./pages/my-bookings').then(m => m.MyBookingsPage), title: 'My bookings' },
  { path: 'invoice/:id', canActivate: [authGuard], loadComponent: () => import('./pages/invoice').then(m => m.InvoicePage), title: 'Invoice' },
  { path: 'dashboard', canActivate: [roleGuard('ADMIN')], loadComponent: () => import('./pages/dashboard').then(m => m.DashboardPage), title: 'Dashboard' },
  { path: 'desk', canActivate: [roleGuard('ADMIN', 'RECEPTIONIST')], loadComponent: () => import('./pages/desk').then(m => m.DeskPage), title: 'Front desk' },
  { path: 'housekeeping', canActivate: [roleGuard('ADMIN', 'RECEPTIONIST', 'HOUSEKEEPING')], loadComponent: () => import('./pages/housekeeping').then(m => m.HousekeepingPage), title: 'Housekeeping' },
  { path: 'admin/rooms', canActivate: [roleGuard('ADMIN')], loadComponent: () => import('./pages/admin-rooms').then(m => m.AdminRoomsPage), title: 'Rooms' },
  { path: 'admin/users', canActivate: [roleGuard('ADMIN')], loadComponent: () => import('./pages/admin-users').then(m => m.AdminUsersPage), title: 'Users' },
  { path: 'admin/reports', canActivate: [roleGuard('ADMIN')], loadComponent: () => import('./pages/reports').then(m => m.ReportsPage), title: 'Reports' },
  { path: '**', redirectTo: '' },
];
