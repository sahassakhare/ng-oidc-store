import { Injectable, NgZone } from '@angular/core';
import { BehaviorSubject, Observable, timer } from 'rxjs';
import { takeUntil, filter } from 'rxjs/operators';
import { SilentRenewalConfig } from '../models/auth.models';

@Injectable({
  providedIn: 'root'
})
export class RenewalSchedulerService {
  private config!: SilentRenewalConfig;
  private scheduledRenewal$ = new BehaviorSubject<boolean>(false);
  private stopScheduler$ = new BehaviorSubject<boolean>(false);
  private currentTokenExpiration: number | null = null;
  private renewalCallback: (() => void) | null = null;

  constructor(private ngZone: NgZone) {}

  initialize(config: SilentRenewalConfig): void {
    this.config = config;
  }

  scheduleRenewal(
    tokenExpirationTime: number,
    renewalCallback: () => void
  ): void {
    this.currentTokenExpiration = tokenExpirationTime;
    this.renewalCallback = renewalCallback;
    
    // Stop any existing scheduler
    this.stopScheduler$.next(true);
    
    const now = Date.now();
    const timeUntilExpiration = tokenExpirationTime - now;
    
    // Calculate renewal time with buffer
    const renewalBuffer = this.config.renewalBuffer * 1000; // Convert to milliseconds
    const timeUntilRenewal = Math.max(0, timeUntilExpiration - renewalBuffer);
    
    if (timeUntilRenewal <= 0) {
      // Token is already expired or about to expire, trigger immediate renewal
      this.ngZone.run(() => {
        renewalCallback();
      });
      return;
    }

    this.ngZone.runOutsideAngular(() => {
      timer(timeUntilRenewal)
        .pipe(
          takeUntil(this.stopScheduler$),
          filter(() => !this.stopScheduler$.value)
        )
        .subscribe(() => {
          this.ngZone.run(() => {
            if (this.renewalCallback) {
              this.renewalCallback();
            }
          });
        });
    });

    this.scheduledRenewal$.next(true);
  }

  updateTokenExpiration(newExpirationTime: number): void {
    if (this.currentTokenExpiration !== newExpirationTime && this.renewalCallback) {
      this.scheduleRenewal(newExpirationTime, this.renewalCallback);
    }
  }

  stopScheduledRenewal(): void {
    this.stopScheduler$.next(true);
    this.scheduledRenewal$.next(false);
    this.currentTokenExpiration = null;
    this.renewalCallback = null;
  }

  isRenewalScheduled(): boolean {
    return this.scheduledRenewal$.value;
  }

  getRenewalStatus(): Observable<boolean> {
    return this.scheduledRenewal$.asObservable();
  }

  getTimeUntilRenewal(): number | null {
    if (!this.currentTokenExpiration) {
      return null;
    }

    const now = Date.now();
    const timeUntilExpiration = this.currentTokenExpiration - now;
    const renewalBuffer = this.config.renewalBuffer * 1000;
    const timeUntilRenewal = timeUntilExpiration - renewalBuffer;

    return Math.max(0, timeUntilRenewal);
  }

  shouldRenewNow(tokenExpirationTime: number): boolean {
    const now = Date.now();
    const timeUntilExpiration = tokenExpirationTime - now;
    const renewalBuffer = this.config.renewalBuffer * 1000;

    return timeUntilExpiration <= renewalBuffer;
  }

  calculateOptimalRenewalTime(tokenExpirationTime: number): number {
    const renewalBuffer = this.config.renewalBuffer * 1000;
    return Math.max(0, tokenExpirationTime - renewalBuffer);
  }

  destroy(): void {
    this.stopScheduledRenewal();
    this.stopScheduler$.complete();
    this.scheduledRenewal$.complete();
  }
}