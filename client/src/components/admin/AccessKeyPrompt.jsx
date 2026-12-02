import { useEffect, useState } from 'react'
import { Modal } from '../ui/Modal'
import { Button } from '../ui/Button'
import { PasswordInput } from '../ui/PasswordInput'

// Single gate in front of every sensitive client action. Doubles as the setup
// step for clients created before access keys existed: those have no key to
// check, so the admin picks one here and the action continues with it.
export function AccessKeyPrompt({ open, client, title, description, onSubmit, onClose }) {
  const [accessKey, setAccessKey] = useState('')
  const [confirmKey, setConfirmKey] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  const needsSetup = Boolean(client) && !client.hasAccessKey

  useEffect(() => {
    if (!open) return
    setAccessKey('')
    setConfirmKey('')
    setError('')
    setPending(false)
  }, [open, client?._id])

  async function handleSubmit(e) {
    e.preventDefault()
    if (needsSetup && accessKey !== confirmKey) {
      setError('The two access keys do not match')
      return
    }

    setError('')
    setPending(true)
    try {
      await onSubmit(accessKey)
    } catch (err) {
      setError(err.body?.error || 'Could not verify the access key')
      setPending(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={needsSetup ? `Set an access key for ${client?.name}` : title || 'Enter access key'}
    >
      <form onSubmit={handleSubmit}>
        <p className="mb-4 text-sm text-slate-600">
          {needsSetup
            ? `${client?.name} doesn't have an access key yet. Choose one now — you'll be asked for it before every action on this client.`
            : description || `Confirm the access key for ${client?.name} to continue.`}
        </p>

        <label className="mb-1 block text-sm font-medium text-slate-700">Access Key</label>
        <PasswordInput
          required
          autoFocus
          value={accessKey}
          onChange={(e) => setAccessKey(e.target.value)}
          className="mb-4"
          placeholder={needsSetup ? 'At least 6 characters' : ''}
        />

        {needsSetup && (
          <>
            <label className="mb-1 block text-sm font-medium text-slate-700">Confirm access key</label>
            <PasswordInput
              required
              value={confirmKey}
              onChange={(e) => setConfirmKey(e.target.value)}
              className="mb-4"
            />
          </>
        )}

        {error && <p className="mb-4 text-sm text-red-600">{error}</p>}

        <div className="flex gap-2">
          <Button type="button" variant="secondary" onClick={onClose} className="flex-1">
            Cancel
          </Button>
          <Button type="submit" disabled={pending || !accessKey} className="flex-1">
            {pending ? 'Checking…' : needsSetup ? 'Save & continue' : 'Continue'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
