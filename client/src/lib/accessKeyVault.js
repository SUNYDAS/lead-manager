// Holds verified access keys for the current tab, in memory only.
//
// The detail page shows the API key and webhook URL outright, which means it
// has to re-present the access key to the server on every reveal. Asking the
// admin to retype it per tab would be unusable, so the key they entered at the
// door is kept here for the rest of the visit.
//
// Deliberately not sessionStorage or localStorage: this is a live secret, and
// a plain module-level Map dies with the page. A reload therefore re-prompts,
// which is the intended trade.
const keys = new Map()

export function rememberAccessKey(clientId, accessKey) {
  keys.set(String(clientId), accessKey)
}

export function getAccessKey(clientId) {
  return keys.get(String(clientId)) || null
}

export function forgetAccessKey(clientId) {
  keys.delete(String(clientId))
}

export function forgetAllAccessKeys() {
  keys.clear()
}
