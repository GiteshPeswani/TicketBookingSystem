import {
  formatCardNumber,
  isValidCvv,
  isValidExpiry,
  isValidLuhn,
  isValidUpi,
} from './payment-validators';

describe('payment-validators', () => {
  describe('isValidLuhn', () => {
    it('accepts valid Luhn numbers with or without spaces', () => {
      expect(isValidLuhn('4242 4242 4242 4242')).toBeTrue();
      expect(isValidLuhn('4000000000000002')).toBeTrue();
    });

    it('rejects invalid Luhn numbers, short numbers, or non-digits', () => {
      expect(isValidLuhn('4242 4242 4242 4243')).toBeFalse();
      expect(isValidLuhn('1234')).toBeFalse();
      expect(isValidLuhn('abcd 4242 4242 4242')).toBeFalse();
    });
  });

  describe('isValidExpiry', () => {
    const now = new Date(2026, 5, 15); // June 2026 (month index 5)

    it('accepts current month and future months', () => {
      expect(isValidExpiry('06/26', now)).toBeTrue();
      expect(isValidExpiry('07/26', now)).toBeTrue();
      expect(isValidExpiry('01/27', now)).toBeTrue();
    });

    it('rejects past months, invalid months, and malformed strings', () => {
      expect(isValidExpiry('05/26', now)).toBeFalse();
      expect(isValidExpiry('12/25', now)).toBeFalse();
      expect(isValidExpiry('13/27', now)).toBeFalse();
      expect(isValidExpiry('00/27', now)).toBeFalse();
      expect(isValidExpiry('6/26', now)).toBeFalse();
    });
  });

  describe('isValidCvv', () => {
    it('accepts 3-digit numeric CVV and rejects others', () => {
      expect(isValidCvv('123')).toBeTrue();
      expect(isValidCvv('12')).toBeFalse();
      expect(isValidCvv('1234')).toBeFalse();
      expect(isValidCvv('12a')).toBeFalse();
    });
  });

  describe('isValidUpi', () => {
    it('accepts name@handle format and rejects invalid strings', () => {
      expect(isValidUpi('priya@okaxis')).toBeTrue();
      expect(isValidUpi('fail@ybl')).toBeTrue();
      expect(isValidUpi('invalidupi')).toBeFalse();
      expect(isValidUpi('@bank')).toBeFalse();
      expect(isValidUpi('user@')).toBeFalse();
    });
  });

  describe('formatCardNumber', () => {
    it('groups digits in 4s and strips non-digits', () => {
      expect(formatCardNumber('4242424242424242')).toBe('4242 4242 4242 4242');
      expect(formatCardNumber('4242-4242a')).toBe('4242 4242');
    });
  });
});
