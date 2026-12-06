import { describe, expect, it } from 'vitest';
import {
  buildWhatsAppUrl,
  formatINR,
  generateOrderNumber,
  slugify,
} from '@/lib/utils/format';
import { isValidIndianPin } from '@/lib/shipping/shiprocket';

describe('MONSTER ARTIST 444 utilities', () => {
  it('formats paise into INR currency', () => {
    expect(formatINR(0)).toBe('₹0');
    expect(formatINR(149900)).toBe('₹1,499');
    expect(formatINR(299950)).toBe('₹2,999.50');
  });

  it('validates Indian 6-digit PIN codes', () => {
    expect(isValidIndianPin('400001')).toBe(true);
    expect(isValidIndianPin('110001')).toBe(true);
    expect(isValidIndianPin('012345')).toBe(false);
    expect(isValidIndianPin('40001')).toBe(false);
    expect(isValidIndianPin('abcdef')).toBe(false);
  });

  it('builds WhatsApp URLs only when phone is configured', () => {
    expect(buildWhatsAppUrl('', 'Hello')).toBeNull();
    expect(buildWhatsAppUrl('919876543210', 'Hi 444')).toBe(
      'https://wa.me/919876543210?text=Hi%20444'
    );
  });

  it('generates slugs and unique order numbers', () => {
    expect(slugify('Monster Electric Blue Can Art')).toBe(
      'monster-electric-blue-can-art'
    );
    const num = generateOrderNumber('MA444');
    expect(num.startsWith('MA444-')).toBe(true);
  });
});
