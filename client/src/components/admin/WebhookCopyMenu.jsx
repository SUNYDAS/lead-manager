import { Check, Copy, KeyRound, Link2 } from 'lucide-react'
import { AnchoredMenu, MenuItem } from '../ui/AnchoredMenu'

// The API key is never rendered — both options unlock it behind the access key
// prompt and go straight to the clipboard.
export function WebhookCopyMenu({ copied, onCopyUrl, onCopyKey }) {
  return (
    <AnchoredMenu
      width={196}
      renderTrigger={({ toggle }) => (
        <button
          type="button"
          onClick={toggle}
          aria-label="Copy webhook URL or API key"
          title="Copy webhook URL or API key"
        >
          {copied ? (
            <Check className="h-3.5 w-3.5 text-emerald-600" />
          ) : (
            <Copy className="h-3.5 w-3.5 text-slate-400 hover:text-slate-600" />
          )}
        </button>
      )}
    >
      {(close) => (
        <>
          <MenuItem icon={Link2} onClick={() => { close(); onCopyUrl() }}>
            Copy webhook URL
          </MenuItem>
          <MenuItem icon={KeyRound} onClick={() => { close(); onCopyKey() }}>
            Copy API key
          </MenuItem>
        </>
      )}
    </AnchoredMenu>
  )
}
