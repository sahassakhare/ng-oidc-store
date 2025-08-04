import { Injectable, NgZone } from '@angular/core';
import { Observable, Subject, timer, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { SilentRenewalConfig, AuthTokens, RenewalError } from '../models/auth.models';

@Injectable({
  providedIn: 'root'
})
export class SilentRenewalService {
  private config!: SilentRenewalConfig;
  private currentIframe: HTMLIFrameElement | null = null;
  private currentPopup: Window | null = null;
  private renewalSubject = new Subject<AuthTokens>();

  constructor(private ngZone: NgZone) {}

  initialize(config: SilentRenewalConfig): void {
    this.config = config;
  }

  attemptSilentRenewal(authorizeUrl: string): Observable<AuthTokens> {
    if (this.config.useIframe) {
      return this.silentRenewalWithIframe(authorizeUrl).pipe(
        catchError((error) => {
          if (this.config.usePopupFallback) {
            return this.silentRenewalWithPopup(authorizeUrl);
          }
          return throwError(() => this.createRenewalError('iframe_failed', error));
        })
      );
    } else if (this.config.usePopupFallback) {
      return this.silentRenewalWithPopup(authorizeUrl);
    } else {
      return throwError(() => this.createRenewalError('no_renewal_method', 'No renewal method configured'));
    }
  }

  private silentRenewalWithIframe(authorizeUrl: string): Observable<AuthTokens> {
    return new Observable<AuthTokens>(observer => {
      this.cleanupIframe();

      const iframe = document.createElement('iframe');
      iframe.style.display = 'none';
      iframe.style.position = 'absolute';
      iframe.style.left = '-1000px';
      iframe.style.top = '-1000px';
      iframe.style.width = '1px';
      iframe.style.height = '1px';

      const timeoutTimer = timer(this.config.iframeTimeoutMs).subscribe(() => {
        this.cleanupIframe();
        observer.error(this.createRenewalError('iframe_timeout', 'Silent renewal iframe timed out'));
      });

      const messageHandler = (event: MessageEvent) => {
        if (!this.isValidOrigin(event.origin)) {
          return;
        }

        try {
          const data = event.data;
          
          if (data.type === 'authorization_response') {
            timeoutTimer.unsubscribe();
            window.removeEventListener('message', messageHandler);
            this.cleanupIframe();

            if (data.error) {
              observer.error(this.createRenewalError('authorization_error', data.error));
            } else if (data.code) {
              // Exchange code for tokens (this would normally be handled by the OIDC client)
              observer.next(data.tokens);
              observer.complete();
            } else {
              observer.error(this.createRenewalError('invalid_response', 'Invalid authorization response'));
            }
          }
        } catch (error) {
          timeoutTimer.unsubscribe();
          window.removeEventListener('message', messageHandler);
          this.cleanupIframe();
          observer.error(this.createRenewalError('message_parsing_error', error));
        }
      };

      window.addEventListener('message', messageHandler);

      iframe.onload = () => {
        // Check if iframe loaded an error page
        try {
          const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;
          if (iframeDoc && iframeDoc.title.toLowerCase().includes('error')) {
            timeoutTimer.unsubscribe();
            window.removeEventListener('message', messageHandler);
            this.cleanupIframe();
            observer.error(this.createRenewalError('iframe_error_page', 'Error page loaded in iframe'));
          }
        } catch (error) {
          // Cross-origin access error is expected - continue with normal flow
        }
      };

      iframe.onerror = () => {
        timeoutTimer.unsubscribe();
        window.removeEventListener('message', messageHandler);
        this.cleanupIframe();
        observer.error(this.createRenewalError('iframe_load_error', 'Failed to load iframe'));
      };

      this.currentIframe = iframe;
      document.body.appendChild(iframe);
      iframe.src = authorizeUrl;
    });
  }

  private silentRenewalWithPopup(authorizeUrl: string): Observable<AuthTokens> {
    return new Observable<AuthTokens>(observer => {
      this.cleanupPopup();

      const popup = window.open(
        authorizeUrl,
        'silent_renewal_popup',
        'width=500,height=600,scrollbars=yes,resizable=yes'
      );

      if (!popup) {
        observer.error(this.createRenewalError('popup_blocked', 'Popup window was blocked'));
        return;
      }

      this.currentPopup = popup;

      const timeoutTimer = timer(this.config.popupTimeoutMs).subscribe(() => {
        this.cleanupPopup();
        observer.error(this.createRenewalError('popup_timeout', 'Silent renewal popup timed out'));
      });

      const messageHandler = (event: MessageEvent) => {
        if (!this.isValidOrigin(event.origin)) {
          return;
        }

        if (event.source === popup) {
          try {
            const data = event.data;
            
            if (data.type === 'authorization_response') {
              timeoutTimer.unsubscribe();
              window.removeEventListener('message', messageHandler);
              this.cleanupPopup();

              if (data.error) {
                observer.error(this.createRenewalError('authorization_error', data.error));
              } else if (data.code) {
                observer.next(data.tokens);
                observer.complete();
              } else {
                observer.error(this.createRenewalError('invalid_response', 'Invalid authorization response'));
              }
            }
          } catch (error) {
            timeoutTimer.unsubscribe();
            window.removeEventListener('message', messageHandler);
            this.cleanupPopup();
            observer.error(this.createRenewalError('message_parsing_error', error));
          }
        }
      };

      window.addEventListener('message', messageHandler);

      // Poll for popup closure
      const pollTimer = timer(0, 1000).subscribe(() => {
        if (popup.closed) {
          timeoutTimer.unsubscribe();
          pollTimer.unsubscribe();
          window.removeEventListener('message', messageHandler);
          observer.error(this.createRenewalError('popup_closed', 'Popup was closed by user'));
        }
      });

      // Cleanup when observable is unsubscribed
      return () => {
        timeoutTimer.unsubscribe();
        pollTimer.unsubscribe();
        window.removeEventListener('message', messageHandler);
        this.cleanupPopup();
      };
    });
  }

  private isValidOrigin(origin: string): boolean {
    // This should be configured based on your OIDC provider's origin
    // For now, we'll accept any HTTPS origin
    return origin.startsWith('https://');
  }

  private cleanupIframe(): void {
    if (this.currentIframe) {
      try {
        document.body.removeChild(this.currentIframe);
      } catch (error) {
        // Iframe might already be removed
      }
      this.currentIframe = null;
    }
  }

  private cleanupPopup(): void {
    if (this.currentPopup && !this.currentPopup.closed) {
      try {
        this.currentPopup.close();
      } catch (error) {
        // Popup might already be closed
      }
    }
    this.currentPopup = null;
  }

  private createRenewalError(type: string, details: any): RenewalError {
    return {
      type: 'silent_renewal',
      message: `Silent renewal failed: ${type}`,
      details,
      timestamp: Date.now(),
      code: type,
      retryCount: 0,
      maxRetries: this.config.maxRetries,
      nextRetryAt: null
    };
  }

  cleanup(): void {
    this.cleanupIframe();
    this.cleanupPopup();
  }
}