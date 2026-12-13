import { Injectable } from '@angular/core';
import { Observable, delay, of } from 'rxjs';
import { CardPaymentDetails, PaymentMethod, UpiPaymentDetails } from '../models/event.models';

/**
 * In-memory simulated payment tokenizer. Converts client payment inputs into demo gateway tokens
 * after a realistic 1.2-1.8s delay without making any network calls.
 */
@Injectable({ providedIn: 'root' })
export class MockTokenizerService {
  tokenize(method: PaymentMethod, details: CardPaymentDetails | UpiPaymentDetails): Observable<string> {
    const simulatedMs = 1200 + Math.floor(Math.random() * 601);
    let token = 'tok_success';

    if (method === 'CARD') {
      const digits = (details as CardPaymentDetails).cardNumber.replace(/\s+/g, '');
      if (digits === '4000000000000002') {
        token = 'tok_declined';
      }
    } else {
      const upi = (details as UpiPaymentDetails).upiId.trim().toLowerCase();
      if (upi.startsWith('fail@')) {
        token = 'tok_declined';
      }
    }

    return of(token).pipe(delay(simulatedMs));
  }
}
