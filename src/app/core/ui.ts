import { Component, Pipe, PipeTransform, computed, input } from '@angular/core';
import { label, money, niceDate, niceDateTime } from './format';

@Pipe({ name: 'money' })
export class MoneyPipe implements PipeTransform { transform(v: number | null | undefined) { return money(v); } }

@Pipe({ name: 'label' })
export class LabelPipe implements PipeTransform { transform(v: string | null | undefined) { return label(v); } }

@Pipe({ name: 'day' })
export class DayPipe implements PipeTransform { transform(v: string | null | undefined) { return niceDate(v); } }

@Pipe({ name: 'when' })
export class WhenPipe implements PipeTransform { transform(v: string | null | undefined) { return niceDateTime(v); } }

const TONES: Record<string, string> = {
  AVAILABLE: 'ok', CONFIRMED: 'ok', SUCCESS: 'ok', DONE: 'ok',
  OCCUPIED: 'info', CHECKED_IN: 'info', IN_PROGRESS: 'info',
  CLEANING: 'warn', PENDING_PAYMENT: 'warn', PENDING: 'warn',
  MAINTENANCE: 'bad', CANCELLED: 'bad', FAILED: 'bad',
  CHECKED_OUT: '', REFUNDED: 'brass',
};

/** Coloured pill for any status value. */
@Component({
  selector: 'app-status',
  template: `<span class="badge" [class]="'badge ' + tone()">{{ text() }}</span>`,
})
export class StatusBadge {
  readonly value = input.required<string>();
  protected tone = computed(() => TONES[this.value()] ?? '');
  protected text = computed(() => label(this.value()));
}

export const UI = [MoneyPipe, LabelPipe, DayPipe, WhenPipe, StatusBadge];
