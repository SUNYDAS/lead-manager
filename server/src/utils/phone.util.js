// The '/max' build, not the default. The default ships 'min' metadata, which
// strips line-type info and validates on length alone — under it the bogus
// "+1 100 000 0000" parses as a valid Indian number, and a real mobile reports
// no type at all. Full metadata rejects the first and identifies the second,
// which is also what decides whether a WhatsApp link is worth offering.
// Server-side only, so the larger metadata costs nothing in the browser.
const { parsePhoneNumberFromString } = require('libphonenumber-js/max');

// Numbers arrive from web forms with no country context — "9000012345" is a
// complete Indian mobile and a meaningless fragment anywhere else. Parsing
// needs a region to assume when the caller didn't type a + prefix.
const DEFAULT_REGION = process.env.DEFAULT_PHONE_REGION || 'IN';

// Normalizes a raw form value into the shape the Lead model stores.
//
// Storage is E.164 ("+919000012345") because it is the only unambiguous form:
// it survives copy-paste, compares correctly for duplicate detection, and is
// what tel: and WhatsApp links want. Display formatting is computed here too
// rather than in the browser, so the frontend doesn't need its own copy of a
// 150KB metadata table to render a phone number.
//
// An unparseable or invalid value is kept verbatim rather than dropped — a lead
// with a typo'd number is still a lead, and the agent may be able to read it.
function normalizePhone(raw, region = DEFAULT_REGION) {
  const trimmed = typeof raw === 'string' ? raw.trim() : '';
  if (!trimmed) {
    return {
      phone: '',
      phoneDisplay: '',
      phoneE164: null,
      phoneCountry: null,
      phoneType: null,
      phoneValid: false,
    };
  }

  const parsed = parsePhoneNumberFromString(trimmed, region);

  if (!parsed || !parsed.isValid()) {
    return {
      phone: trimmed,
      phoneDisplay: trimmed,
      phoneE164: null,
      phoneCountry: parsed?.country ?? null,
      phoneType: null,
      phoneValid: false,
    };
  }

  return {
    phone: parsed.number,
    phoneDisplay: parsed.formatInternational(),
    phoneE164: parsed.number,
    phoneCountry: parsed.country ?? null,
    phoneType: parsed.getType() ?? null,
    phoneValid: true,
  };
}

// WhatsApp's click-to-chat wants the E.164 digits with no punctuation and no
// leading +. Only offered for numbers that actually parsed — linking to a
// malformed one just opens an error page.
function whatsappNumber(lead) {
  if (!lead?.phoneValid || !lead.phoneE164) return null;
  return lead.phoneE164.replace(/\D/g, '');
}

module.exports = { normalizePhone, whatsappNumber, DEFAULT_REGION };
