const { normalizePhone, whatsappNumber } = require('../src/utils/phone.util');

describe('phone normalization', () => {
  test('regroups an Indian number that was split as if +919 were the country code', () => {
    const result = normalizePhone('+919 000 012 345');

    expect(result.phoneValid).toBe(true);
    expect(result.phoneE164).toBe('+919000012345');
    expect(result.phoneDisplay).toBe('+91 90000 12345');
    expect(result.phoneCountry).toBe('IN');
  });

  test('rejects a number that is not valid anywhere', () => {
    const result = normalizePhone('+1 100 000 0000');

    expect(result.phoneValid).toBe(false);
    expect(result.phoneE164).toBeNull();
    // The raw value survives — a mistyped number is still worth showing.
    expect(result.phone).toBe('+1 100 000 0000');
  });

  test('assumes the default region for a bare local number', () => {
    expect(normalizePhone('9000012345').phoneE164).toBe('+919000012345');
  });

  test('the same person typed three ways collapses to one canonical form', () => {
    const forms = ['+91 90000 12345', '9000012345', '+919000012345'];
    const canonical = forms.map((f) => normalizePhone(f).phoneE164);

    expect(new Set(canonical).size).toBe(1);
  });

  test('offers WhatsApp for a mobile but not for an unvalidated number', () => {
    expect(whatsappNumber(normalizePhone('+91 90000 12345'))).toBe('919000012345');
    expect(whatsappNumber(normalizePhone('+1 100 000 0000'))).toBeNull();
  });

  test('handles an empty value without throwing', () => {
    expect(normalizePhone('').phoneValid).toBe(false);
    expect(normalizePhone(undefined).phone).toBe('');
  });
});
