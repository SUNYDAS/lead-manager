const Lead = require('../models/Lead.model');
const WebhookEvent = require('../models/WebhookEvent.model');
const { normalizePhone } = require('../utils/phone.util');

// Contact Form 7 field names are whatever the site author typed into the form
// builder, so there is no fixed schema to rely on. These are the conventional
// names CF7's own default template and the common tutorials produce; an
// explicit top-level fullName/email/phone in the payload always wins over them.
const NAME_KEYS = ['fullname', 'full-name', 'your-name', 'name', 'yourname', 'fname', 'first-name'];
const EMAIL_KEYS = ['email', 'your-email', 'youremail', 'e-mail', 'email-address'];
// Matching is exact on the normalized key, not by prefix, so a bare 'number'
// is safe to claim as the phone — a field like 'number-of-rooms' won't collide.
const PHONE_KEYS = ['phone', 'your-phone', 'yourphone', 'tel', 'telephone', 'mobile', 'contact-number',
  'number', 'your-number', 'phone-number', 'mobile-number', 'contact', 'whatsapp'];
// Popup and landing-page plugins commonly post the originating page as a field;
// that belongs in sourceUrl rather than sitting among the answers.
// Dedicated page-link names come first; a bare 'url' is only a fallback,
// because on forms like a website audit it's the visitor's own site, typed in
// as an answer. When a dedicated key wins, 'url' stays in customFields.
// '-url' / '-post-url' are CF7 special mail tags (_url, _post_url) after
// normalization.
const URL_KEYS = ['page-url', 'pageurl', 'source-url', 'sourceurl', 'post-url', 'current-url',
  '-url', '-post-url', 'referrer', 'referer', 'url'];

const normalizeKey = (key) => String(key).trim().toLowerCase().replace(/_/g, '-');

// Anything matched into a first-class Lead column shouldn't be duplicated into
// customFields, and CF7 posts internal bookkeeping keys we never want to store.
const IGNORED_KEYS = new Set(['formname', 'form-name', 'fields', 'sourceurl', 'pageurl'].map(normalizeKey));

// CF7's internals all share a prefix (_wpcf7, _wpcf7_unit_tag, _wpcf7cf_*, and
// whatever future releases add), so match the prefix rather than enumerate them.
// Anti-spam honeypot fields are dropped for the same reason: they're plumbing,
// not something an agent should ever see on a lead. A legitimate submission
// leaves the honeypot empty so it's usually filtered by the empty-value check
// anyway, but some implementations seed it with a token, so match it by name.
// 'pum-' is Popup Maker's bookkeeping, which rides along on popup forms.
const INTERNAL_PREFIXES = ['-wpcf7', 'honeypot', 'hp-', '-honeypot', 'pum-'];
const isInternalKey = (normalized) => INTERNAL_PREFIXES.some((prefix) => normalized.startsWith(prefix));

// CF7 sends multi-value inputs (checkboxes, multi-selects) as arrays.
function flattenValue(value) {
  if (Array.isArray(value)) return value.filter((v) => v !== '' && v != null).join(', ');
  if (value === null || value === undefined) return '';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value).trim();
}

// Webhook plugins identify the form by numeric id rather than title, so when
// that's all we get the id is kept — otherwise every form's leads would be
// labelled identically and there'd be no way to tell them apart in the list.
function resolveFormName(payload) {
  const explicit = flattenValue(payload.formName ?? payload.form_name ?? payload.form_title);
  if (explicit) return explicit;

  const id = flattenValue(payload.form_id ?? payload.formId);
  return id ? `Form #${id}` : 'Contact Form 7';
}

// An explicit top-level fullName/email/phone wins over the conventional names,
// but it still has to report which key it came from: on a flat payload that key
// also lives in `fields`, and an unreported one gets swept into customFields as
// a duplicate of the column it just populated.
function pickExplicit(payload, explicitKey) {
  const raw = payload[explicitKey];
  if (raw === undefined || raw === null) return null;

  const value = flattenValue(raw);
  return value ? { value, sourceKey: explicitKey } : null;
}

function pickByConvention(fields, candidates) {
  for (const candidate of candidates) {
    const hit = Object.keys(fields).find((key) => normalizeKey(key) === candidate);
    if (hit) {
      const value = flattenValue(fields[hit]);
      if (value) return { value, sourceKey: hit };
    }
  }
  return { value: '', sourceKey: null };
}

// Everything the mapping didn't claim is still worth keeping — a form asking
// "budget" or "preferred locality" carries the part the agent actually needs.
function collectCustomFields(fields, claimedKeys) {
  const claimed = new Set(claimedKeys.filter(Boolean).map(normalizeKey));
  const custom = {};

  for (const [key, rawValue] of Object.entries(fields)) {
    const normalized = normalizeKey(key);
    if (claimed.has(normalized) || IGNORED_KEYS.has(normalized) || isInternalKey(normalized)) continue;

    const value = flattenValue(rawValue);
    if (value) custom[key] = value;
  }

  return custom;
}

// Express 4 doesn't route a rejected promise to the error handler on its own,
// and a dropped submission here is unrecoverable, so failures are forwarded to
// next() explicitly rather than thrown.
async function receiveLead(req, res, next) {
  const payload = req.body;

  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return res.status(400).json({ error: 'Request body must be a JSON object' });
  }

  // The raw submission is recorded before anything is parsed, so a payload
  // shaped in a way the mapping doesn't expect is inspectable and replayable
  // rather than lost — this is the only copy that ever existed.
  const event = await WebhookEvent.create({
    clientId: req.client._id,
    rawPayload: payload,
    status: 'pending',
  });

  try {
    // `fields` is the CF7 posted_data blob when the WordPress side forwards it
    // wholesale; otherwise fall back to treating the body itself as the fields.
    const fields = payload.fields && typeof payload.fields === 'object' ? payload.fields : payload;

    const name = pickExplicit(payload, 'fullName') || pickByConvention(fields, NAME_KEYS);
    const email = pickExplicit(payload, 'email') || pickByConvention(fields, EMAIL_KEYS);
    const phone = pickExplicit(payload, 'phone') || pickByConvention(fields, PHONE_KEYS);

    // A submission with no way to reach the person back is not a usable lead.
    const normalized = normalizePhone(phone.value);

    if (!email.value && !phone.value) {
      const message = 'Submission contained neither an email nor a phone number';
      await WebhookEvent.findByIdAndUpdate(event._id, { status: 'failed', errorMessage: message });
      return res.status(422).json({ error: message, eventId: event._id });
    }

    const url = pickExplicit(payload, 'sourceUrl') || pickExplicit(payload, 'pageUrl') || pickByConvention(fields, URL_KEYS);

    const lead = await Lead.create({
      clientId: req.client._id,
      formName: resolveFormName(payload),
      fullName: name.value,
      email: email.value,
      ...normalized,
      // Kept only when normalization actually changed the value, so the
      // original is recoverable if the parse was ever wrong.
      phoneRaw: normalized.phone !== phone.value ? phone.value : null,
      sourceUrl: url.value,
      customFields: collectCustomFields(fields, [name.sourceKey, email.sourceKey, phone.sourceKey, url.sourceKey]),
    });

    await WebhookEvent.findByIdAndUpdate(event._id, { status: 'processed' });

    res.status(201).json({ ok: true, leadId: lead._id, eventId: event._id });
  } catch (err) {
    await WebhookEvent.findByIdAndUpdate(event._id, { status: 'failed', errorMessage: err.message });
    next(err);
  }
}

module.exports = { receiveLead };
