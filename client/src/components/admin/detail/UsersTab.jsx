import { useState } from 'react'
import { KeyRound, Plus } from 'lucide-react'
import { useClientUsers, useCreateClientUser, useResetUserPassword } from '../../../hooks/useClients'
import { formatExactDateTime } from '../../../lib/format'
import { Button } from '../../ui/Button'
import { Input } from '../../ui/Input'
import { PasswordInput } from '../../ui/PasswordInput'
import { Modal } from '../../ui/Modal'
import { SecretField } from './SecretField'

// Passwords are bcrypt hashes, so an existing one can never be displayed — the
// closest an admin can get is setting a new one and reading it back once, which
// is what this tab does.
export function UsersTab({ clientId, accessKey }) {
  const { data: users, isLoading, refetch } = useClientUsers(clientId)
  const createUser = useCreateClientUser()
  const resetPassword = useResetUserPassword(clientId)

  const [addOpen, setAddOpen] = useState(false)
  const [form, setForm] = useState({ email: '', password: '', fullName: '' })
  const [addError, setAddError] = useState('')

  const [resetFor, setResetFor] = useState(null)
  const [newPassword, setNewPassword] = useState('')
  const [resetError, setResetError] = useState('')
  const [issued, setIssued] = useState(null)

  async function handleAdd(e) {
    e.preventDefault()
    setAddError('')
    try {
      await createUser.mutateAsync({ ...form, clientId })
      setForm({ email: '', password: '', fullName: '' })
      setAddOpen(false)
      refetch()
    } catch (err) {
      setAddError(err.body?.error || 'Could not create user')
    }
  }

  async function handleReset(e) {
    e.preventDefault()
    setResetError('')
    try {
      const result = await resetPassword.mutateAsync({
        userId: resetFor._id,
        accessKey,
        newPassword: newPassword || undefined,
      })
      setResetFor(null)
      setNewPassword('')
      setIssued(result)
    } catch (err) {
      setResetError(err.body?.error || 'Could not reset the password')
    }
  }

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-900">Client logins</h3>
        <Button onClick={() => setAddOpen(true)}>
          <Plus className="h-4 w-4" />
          Add user
        </Button>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full min-w-[560px] text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3">Username (email)</th>
              <th className="px-4 py-3">Full name</th>
              <th className="px-4 py-3">Password</th>
              <th className="px-4 py-3">Created</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {isLoading && (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-slate-400">
                  Loading…
                </td>
              </tr>
            )}
            {!isLoading && users?.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-slate-400">
                  No logins for this client yet
                </td>
              </tr>
            )}
            {users?.map((user) => (
              <tr key={user._id}>
                <td className="px-4 py-3 font-medium text-slate-900">{user.email}</td>
                <td className="px-4 py-3 text-slate-600">{user.fullName || '—'}</td>
                <td className="px-4 py-3 text-slate-400" title="Stored as a bcrypt hash — it cannot be read back">
                  Not retrievable
                </td>
                <td className="px-4 py-3 text-slate-500">{formatExactDateTime(user.createdAt)}</td>
                <td className="px-4 py-3">
                  <div className="flex justify-end">
                    <Button variant="secondary" onClick={() => setResetFor(user)}>
                      <KeyRound className="h-4 w-4" />
                      Reset password
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="mt-2 text-xs text-slate-400">
        Passwords are stored as bcrypt hashes and cannot be displayed, here or anywhere else. Reset one to set a
        new password you can pass on.
      </p>

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add user">
        <form onSubmit={handleAdd}>
          <label className="mb-1 block text-sm font-medium text-slate-700">Full name</label>
          <Input
            value={form.fullName}
            onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))}
            className="mb-4"
          />
          <label className="mb-1 block text-sm font-medium text-slate-700">Email</label>
          <Input
            type="email"
            required
            value={form.email}
            onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
            className="mb-4"
          />
          <label className="mb-1 block text-sm font-medium text-slate-700">Temporary password</label>
          <PasswordInput
            required
            value={form.password}
            onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
            className="mb-4"
          />
          {addError && <p className="mb-4 text-sm text-red-600">{addError}</p>}
          <Button type="submit" disabled={createUser.isPending} className="w-full">
            {createUser.isPending ? 'Creating…' : 'Create user'}
          </Button>
        </form>
      </Modal>

      <Modal
        open={Boolean(resetFor)}
        onClose={() => {
          setResetFor(null)
          setNewPassword('')
          setResetError('')
        }}
        title={`Reset password for ${resetFor?.email}`}
      >
        <form onSubmit={handleReset}>
          <p className="mb-4 text-sm text-slate-600">
            The current password stops working immediately. Leave the field blank to have a strong one generated.
          </p>
          <label className="mb-1 block text-sm font-medium text-slate-700">New password (optional)</label>
          <PasswordInput
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="mb-4"
            placeholder="Generate one for me"
          />
          {resetError && <p className="mb-4 text-sm text-red-600">{resetError}</p>}
          <Button type="submit" variant="danger" disabled={resetPassword.isPending} className="w-full">
            {resetPassword.isPending ? 'Resetting…' : 'Reset password'}
          </Button>
        </form>
      </Modal>

      <Modal open={Boolean(issued)} onClose={() => setIssued(null)} title="New password">
        <p className="mb-4 text-sm text-slate-600">
          Copy this now — it is hashed the moment this dialog closes and cannot be shown again.
        </p>
        <SecretField label={issued?.email} value={issued?.password} revealDefault />
        <Button onClick={() => setIssued(null)} className="w-full">
          Done
        </Button>
      </Modal>
    </div>
  )
}
