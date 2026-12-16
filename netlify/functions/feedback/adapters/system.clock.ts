import { IClock } from '../../../../src/features/feedback/domain/interfaces/clock.interface';

export class SystemClock implements IClock {
  public now(): Date {
    return new Date();
  }

  public nowMs(): number {
    return Date.now();
  }

  public todayUtcDate(): string {
    return new Date().toISOString().slice(0, 10);
  }
}
