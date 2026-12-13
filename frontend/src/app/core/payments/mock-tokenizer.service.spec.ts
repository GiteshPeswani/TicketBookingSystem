import { fakeAsync, TestBed, tick } from '@angular/core/testing';
import { MockTokenizerService } from './mock-tokenizer.service';

describe('MockTokenizerService', () => {
  let service: MockTokenizerService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(MockTokenizerService);
  });

  it('returns tok_declined for card 4000000000000002 after simulated delay', fakeAsync(() => {
    let token: string | undefined;
    service
      .tokenize('CARD', {
        cardNumber: '4000 0000 0000 0002',
        expiry: '12/29',
        cvv: '123',
        cardholderName: 'Test User',
      })
      .subscribe((t) => (token = t));

    expect(token).toBeUndefined();
    tick(1800);
    expect(token).toBe('tok_declined');
  }));

  it('returns tok_success for valid card 4242424242424242 after simulated delay', fakeAsync(() => {
    let token: string | undefined;
    service
      .tokenize('CARD', {
        cardNumber: '4242 4242 4242 4242',
        expiry: '12/29',
        cvv: '123',
        cardholderName: 'Test User',
      })
      .subscribe((t) => (token = t));

    tick(1800);
    expect(token).toBe('tok_success');
  }));

  it('returns tok_declined for UPI starting with fail@ and tok_success otherwise', fakeAsync(() => {
    let declinedToken: string | undefined;
    let okToken: string | undefined;

    service.tokenize('UPI', { upiId: 'fail@okicici' }).subscribe((t) => (declinedToken = t));
    service.tokenize('UPI', { upiId: 'priya@okicici' }).subscribe((t) => (okToken = t));

    tick(1800);
    expect(declinedToken).toBe('tok_declined');
    expect(okToken).toBe('tok_success');
  }));
});
