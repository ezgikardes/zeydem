import { formatAmount, formatDateTime, formatPhone, formatPrice } from './format';

// Display formats from docs/features/product-list/spec.md.
describe('formatPrice', () => {
  it('writes the price the Turkish way, with two decimals and TL', () => {
    expect(formatPrice('450.00')).toBe('450,00 TL');
  });

  // The contract sends the price as a string, so the dot is a decimal point, not a thousands sign.
  it('groups the thousands with a dot', () => {
    expect(formatPrice('1950.00')).toBe('1.950,00 TL');
  });
});

describe('formatAmount', () => {
  it('drops the trailing zeros and joins the unit with a space', () => {
    expect(formatAmount(1, 'L')).toBe('1 L');
    expect(formatAmount(0.5, 'L')).toBe('0,5 L');
    expect(formatAmount(500, 'g')).toBe('500 g');
  });
});

describe('formatDateTime', () => {
  // F35 of docs/features/admin/spec.md: after 21:00 UTC it is already the next day in Turkey
  it('F35: writes the date and time in Turkish time', () => {
    expect(formatDateTime('2026-11-03T22:30:00Z')).toBe('4 Kas 2026 01:30');
  });
});

describe('formatPhone', () => {
  // F49 of docs/features/admin/spec.md
  it('F49: writes a mobile number in groups', () => {
    expect(formatPhone('05321234567')).toBe('0532 123 45 67');
  });
});
