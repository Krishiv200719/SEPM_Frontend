export type Role = 'ADMIN' | 'RECEPTIONIST' | 'HOUSEKEEPING' | 'GUEST';
export type RoomStatus = 'AVAILABLE' | 'OCCUPIED' | 'CLEANING' | 'MAINTENANCE';
export type ReservationStatus = 'PENDING_PAYMENT' | 'CONFIRMED' | 'CHECKED_IN' | 'CHECKED_OUT' | 'CANCELLED';
export type PaymentMethod = 'CARD' | 'UPI' | 'NET_BANKING' | 'CASH';
export type PaymentStatus = 'PENDING' | 'SUCCESS' | 'FAILED' | 'REFUNDED';
export type TaskStatus = 'PENDING' | 'IN_PROGRESS' | 'DONE';

export interface User {
  id: number;
  fullName: string;
  email: string;
  phone: string | null;
  role: Role;
  active: boolean;
  createdAt: string;
}

export interface AuthResponse { token: string; user: User; }

export interface RoomType {
  id: number;
  name: string;
  description: string;
  basePrice: number;
  capacity: number;
  amenities: string;
}

export interface Room {
  id: number;
  roomNumber: string;
  floor: number;
  status: RoomStatus;
  roomType: RoomType;
}

export interface AvailableRoom { room: Room; nights: number; totalPrice: number; }

export interface Reservation {
  id: number;
  bookingRef: string;
  guest: User;
  room: Room;
  checkIn: string;
  checkOut: string;
  nights: number;
  guests: number;
  status: ReservationStatus;
  roomCharges: number;
  specialRequests: string | null;
  createdAt: string;
  checkedInAt: string | null;
  checkedOutAt: string | null;
}

export interface Charge { id: number; description: string; amount: number; createdAt: string; }

export interface Payment {
  id: number;
  reservationId: number;
  bookingRef: string;
  amount: number;
  method: PaymentMethod;
  status: PaymentStatus;
  transactionId: string | null;
  createdAt: string;
}

export interface Invoice {
  reservation: Reservation;
  roomCharges: number;
  serviceCharges: Charge[];
  subtotal: number;
  taxRate: number;
  tax: number;
  total: number;
  paid: number;
  balanceDue: number;
  payments: Payment[];
}

export interface Task {
  id: number;
  room: Room;
  assignedTo: User | null;
  status: TaskStatus;
  notes: string | null;
  createdAt: string;
  completedAt: string | null;
}

export interface Notification { id: number; channel: string; subject: string; message: string; createdAt: string; }
export interface AuditEntry { id: number; actor: string; action: string; details: string; createdAt: string; }

export interface Dashboard {
  totalRooms: number;
  available: number;
  occupied: number;
  cleaning: number;
  maintenance: number;
  occupancyRate: number;
  arrivalsToday: number;
  departuresToday: number;
  inHouse: number;
  pendingPayments: number;
  openTasks: number;
  revenueThisMonth: number;
}

export interface OccupancyRow { date: string; occupiedRooms: number; totalRooms: number; rate: number; }
export interface RevenueRow { date: string; payments: number; amount: number; }
export interface StatusCount { status: ReservationStatus; count: number; }
export interface GuestHistoryRow { guestId: number; fullName: string; email: string; stays: number; nights: number; totalPaid: number; }

export interface ApiError { status: number; message: string; fields?: Record<string, string>; }
