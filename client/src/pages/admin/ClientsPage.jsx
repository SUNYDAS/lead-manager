import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus } from 'lucide-react'
import {
  useClients,
  useCreateClient,
  useCreateClientUser,
  useDeleteClient,
  useRegenerateApiKey,
  useRevealApiKey,
  useSetAccessKey,
  useSetClientStatus,
  useStartViewAs,
  useVerifyAccessKey,
} from '../../hooks/useClients'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { PasswordInput } from '../../components/ui/PasswordInput'
import { Modal } from '../../components/ui/Modal'
import { PageHeader } from '../../components/ui/PageHeader'
import { AccessKeyPrompt } from '../../components/admin/AccessKeyPrompt'
import { ClientRowMenu } from '../../components/admin/ClientRowMenu'
import { ClientStatusSelect } from '../../components/admin/ClientStatusSelect'
import { WebhookCopyMenu } from '../../components/admin/WebhookCopyMenu'
import { rememberAccessKey } from '../../lib/accessKeyVault'
import { EmptyClients } from '../../components/admin/EmptyClients'
import { useAuth } from '../../context/AuthContext'

const emptyNewClientForm = { name: '', accessKey: '', loginEmail: '', loginPassword: '' }

export function ClientsPage() {
  const navigate = useNavigate()
  const { startViewAs } = useAuth()
  const { data: clients, isLoading } = useClients()
  const createClient = useCreateClient()
  const verifyAccessKey = useVerifyAccessKey()
  const setAccessKey = useSetAccessKey()
  const revealApiKey = useRevealApiKey()
  const regenerateApiKey = useRegenerateApiKey()
  const setClientStatus = useSetClientStatus()
  const createClientUser = useCreateClientUser()
  const deleteClient = useDeleteClient()
  const startViewAsSession = useStartViewAs()

  const isEmpty = !isLoading && clients?.length === 0

  const [addClientOpen, setAddClientOpen] = useState(false)
  const [newClientForm, setNewClientForm] = useState(emptyNewClientForm)
  const [newClientError, setNewClientError] = useState('')
  const [creatingClient, setCreatingClient] = useState(false)

  // The access key prompt standing in front of every action. `run` receives the
  // key the admin typed and performs the action with it.
  const [gate, setGate] = useState(null)
  const [copiedId, setCopiedId] = useState(null)

  const [addUserFor, setAddUserFor] = useState(null)
  const [userForm, setUserForm] = useState({ email: '', password: '', fullName: '' })
  const [userError, setUserError] = useState('')

  const [deleteFor, setDeleteFor] = useState(null)
  const [confirmText, setConfirmText] = useState('')
  const [deleteError, setDeleteError] = useState('')

  const [regenerateFor, setRegenerateFor] = useState(null)
  const [regenerateError, setRegenerateError] = useState('')

  // Key verified for the client whose follow-up modal is open, so the admin
  // is not asked for it twice in the same flow.
  const [unlockedKey, setUnlockedKey] = useState('')

  // Clients that predate access keys have none stored — the prompt collects one
  // and saves it first, then the original action runs with that same key.
  function requestAccess(client, { title, description }, run) {
    setGate({
      client,
      title,
      description,
      run: async (accessKey) => {
        if (!client.hasAccessKey) {
          await setAccessKey.mutateAsync({ clientId: client._id, accessKey })
        }
        await run(accessKey)
        setGate(null)
      },
    })
  }

  async function handleCreateClient(e) {
    e.preventDefault()
    setNewClientError('')
    setCreatingClient(true)
    try {
      const client = await createClient.mutateAsync({
        name: newClientForm.name.trim(),
        accessKey: newClientForm.accessKey,
      })

      // The login is still optional here — an admin can always add more users
      // later from the actions menu on the row.
      if (newClientForm.loginEmail.trim() && newClientForm.loginPassword) {
        await createClientUser.mutateAsync({
          email: newClientForm.loginEmail.trim(),
          password: newClientForm.loginPassword,
          clientId: client._id,
        })
      }

      setNewClientForm(emptyNewClientForm)
      setAddClientOpen(false)
    } catch (err) {
      setNewClientError(err.body?.error || 'Could not create client')
    } finally {
      setCreatingClient(false)
    }
  }

  // 'url' is the whole webhook endpoint with the key embedded — what gets
  // pasted into a form plugin. 'key' is the bare key, for integrations that can
  // send an X-API-Key header and keep it out of access logs.
  function handleCopy(client, what) {
    const isUrl = what === 'url'
    requestAccess(
      client,
      {
        title: isUrl ? 'Copy webhook URL' : 'Copy API key',
        description: isUrl
          ? `Enter the access key for ${client.name} to copy its webhook URL. The URL has the API key embedded, so treat it as a secret.`
          : `The API key is never shown in this panel. Enter the access key for ${client.name} to copy it to your clipboard.`,
      },
      async (accessKey) => {
        const revealed = await revealApiKey.mutateAsync({ clientId: client._id, accessKey })
        await navigator.clipboard?.writeText(isUrl ? revealed.webhookUrl : revealed.apiKey)
        setCopiedId(client._id)
        setTimeout(() => setCopiedId(null), 2000)
      }
    )
  }

  function handleStatusSelect(client, status) {
    requestAccess(
      client,
      {
        title: 'Change status',
        description: `Enter the access key for ${client.name} to set its status to ${status}.`,
      },
      (accessKey) => setClientStatus.mutateAsync({ clientId: client._id, status, accessKey })
    )
  }

  // The key verified here is handed to the detail page through the vault, so
  // the API and Webhook tabs can show the real values without asking again.
  function handleOpenClient(client) {
    requestAccess(client, { title: `Open ${client.name}` }, async (accessKey) => {
      await verifyAccessKey.mutateAsync({ clientId: client._id, accessKey })
      rememberAccessKey(client._id, accessKey)
      navigate(`/clients/${client._id}`)
    })
  }

  function handleViewLeads(client) {
    requestAccess(client, { title: 'View leads' }, async (accessKey) => {
      await verifyAccessKey.mutateAsync({ clientId: client._id, accessKey })
      navigate(`/leads?clientId=${client._id}`)
    })
  }

  // Impersonation lands on /leads because that is the client portal: the admin
  // token is swapped out, so the admin-only routes they came from would bounce
  // them anyway.
  function handleViewAsClient(client) {
    requestAccess(client, { title: 'View as client' }, async (accessKey) => {
      const session = await startViewAsSession.mutateAsync({ clientId: client._id, accessKey })
      startViewAs({ ...session, clientId: client._id })
      navigate('/leads')
    })
  }

  function handleRegenerateRequest(client) {
    requestAccess(client, { title: 'Regenerate API key' }, (accessKey) => {
      setUnlockedKey(accessKey)
      setRegenerateFor(client)
    })
  }

  function handleAddUserRequest(client) {
    requestAccess(client, { title: 'Add another user' }, () => {
      setAddUserFor(client)
    })
  }

  function handleDeleteRequest(client) {
    requestAccess(client, { title: 'Delete client' }, (accessKey) => {
      setUnlockedKey(accessKey)
      setDeleteFor(client)
    })
  }

  async function handleCreateUser(e) {
    e.preventDefault()
    setUserError('')
    try {
      await createClientUser.mutateAsync({ ...userForm, clientId: addUserFor._id })
      setUserForm({ email: '', password: '', fullName: '' })
      setAddUserFor(null)
    } catch (err) {
      setUserError(err.body?.error || 'Could not create user')
    }
  }

  async function handleRegenerateApiKey() {
    setRegenerateError('')
    try {
      await regenerateApiKey.mutateAsync({ clientId: regenerateFor._id, accessKey: unlockedKey })
      setRegenerateFor(null)
      setUnlockedKey('')
    } catch (err) {
      setRegenerateError(err.body?.error || 'Could not regenerate API key')
    }
  }

  async function handleDeleteClient(e) {
    e.preventDefault()
    setDeleteError('')
    try {
      await deleteClient.mutateAsync({
        clientId: deleteFor._id,
        confirmName: confirmText,
        accessKey: unlockedKey,
      })
      setDeleteFor(null)
      setConfirmText('')
      setUnlockedKey('')
    } catch (err) {
      setDeleteError(err.body?.error || 'Could not delete client')
    }
  }

  return (
    <div>
      <PageHeader title="Clients" description="Manage client accounts, integration keys and logins">
        <Button onClick={() => setAddClientOpen(true)}>
          <Plus className="h-4 w-4" />
          Add Client
        </Button>
      </PageHeader>

      {isEmpty ? (
        <EmptyClients onAddClient={() => setAddClientOpen(true)} />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Client Names</th>
                <th className="px-4 py-3">Integration Keys</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading && (
                <tr>
                  <td colSpan={4} className="px-4 py-6 text-center text-slate-400">
                    Loading…
                  </td>
                </tr>
              )}
              {clients?.map((client) => (
                <tr key={client._id}>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => handleOpenClient(client)}
                      className="font-medium text-slate-900 hover:text-indigo-600 hover:underline"
                    >
                      {client.name}
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span>Copy Key</span>
                      <WebhookCopyMenu
                        copied={copiedId === client._id}
                        onCopyUrl={() => handleCopy(client, 'url')}
                        onCopyKey={() => handleCopy(client, 'key')}
                      />
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <ClientStatusSelect
                      status={client.status}
                      disabled={setClientStatus.isPending}
                      onSelect={(status) => handleStatusSelect(client, status)}
                    />
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end">
                      <ClientRowMenu
                        onViewLeads={() => handleViewLeads(client)}
                      onViewAsClient={() => handleViewAsClient(client)}
                        onRegenerateKey={() => handleRegenerateRequest(client)}
                        onAddUser={() => handleAddUserRequest(client)}
                        onDelete={() => handleDeleteRequest(client)}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <AccessKeyPrompt
        open={Boolean(gate)}
        client={gate?.client}
        title={gate?.title}
        description={gate?.description}
        onSubmit={(accessKey) => gate.run(accessKey)}
        onClose={() => setGate(null)}
      />

      <Modal
        open={addClientOpen}
        onClose={() => {
          setAddClientOpen(false)
          setNewClientForm(emptyNewClientForm)
          setNewClientError('')
        }}
        title="Add Client"
      >
        <form onSubmit={handleCreateClient}>
          <label className="mb-1 block text-sm font-medium text-slate-700">Client name</label>
          <Input
            required
            value={newClientForm.name}
            onChange={(e) => setNewClientForm((f) => ({ ...f, name: e.target.value }))}
            className="mb-4"
            placeholder="Acme Realty"
          />

          <label className="mb-1 block text-sm font-medium text-slate-700">Access Key</label>
          <PasswordInput
            required
            minLength={6}
            value={newClientForm.accessKey}
            onChange={(e) => setNewClientForm((f) => ({ ...f, accessKey: e.target.value }))}
            placeholder="At least 6 characters"
          />
          <p className="mb-4 mt-1 text-xs text-slate-400">
            Required before copying this API key, changing the status, or running any row action.
          </p>

          <div className="mb-4 border-t border-slate-100 pt-4">
            <label className="mb-1 block text-sm font-medium text-slate-700">Login email</label>
            <Input
              type="email"
              value={newClientForm.loginEmail}
              onChange={(e) => setNewClientForm((f) => ({ ...f, loginEmail: e.target.value }))}
              className="mb-3"
            />

            <label className="mb-1 block text-sm font-medium text-slate-700">Password</label>
            <PasswordInput
              value={newClientForm.loginPassword}
              onChange={(e) => setNewClientForm((f) => ({ ...f, loginPassword: e.target.value }))}
            />
          </div>

          {newClientError && <p className="mb-4 text-sm text-red-600">{newClientError}</p>}

          <Button type="submit" disabled={creatingClient} className="w-full">
            {creatingClient ? 'Creating…' : 'Create client'}
          </Button>
        </form>
      </Modal>

      <Modal open={Boolean(addUserFor)} onClose={() => setAddUserFor(null)} title={`Add user for ${addUserFor?.name}`}>
        <form onSubmit={handleCreateUser}>
          <label className="mb-1 block text-sm font-medium text-slate-700">Full name</label>
          <Input
            value={userForm.fullName}
            onChange={(e) => setUserForm((f) => ({ ...f, fullName: e.target.value }))}
            className="mb-4"
          />
          <label className="mb-1 block text-sm font-medium text-slate-700">Email</label>
          <Input
            type="email"
            required
            value={userForm.email}
            onChange={(e) => setUserForm((f) => ({ ...f, email: e.target.value }))}
            className="mb-4"
          />
          <label className="mb-1 block text-sm font-medium text-slate-700">Temporary password</label>
          <PasswordInput
            required
            value={userForm.password}
            onChange={(e) => setUserForm((f) => ({ ...f, password: e.target.value }))}
            className="mb-4"
          />
          {userError && <p className="mb-4 text-sm text-red-600">{userError}</p>}
          <Button type="submit" disabled={createClientUser.isPending} className="w-full">
            {createClientUser.isPending ? 'Creating…' : 'Create user'}
          </Button>
        </form>
      </Modal>

      <Modal
        open={Boolean(regenerateFor)}
        onClose={() => {
          setRegenerateFor(null)
          setRegenerateError('')
          setUnlockedKey('')
        }}
        title={`Regenerate API key for ${regenerateFor?.name}?`}
      >
        <p className="mb-4 text-sm text-slate-600">
          The current key will stop working immediately. Any forms using the old key will fail to send leads
          until they are updated with the new one.
        </p>
        {regenerateError && <p className="mb-4 text-sm text-red-600">{regenerateError}</p>}
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => setRegenerateFor(null)} className="flex-1">
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={handleRegenerateApiKey}
            disabled={regenerateApiKey.isPending}
            className="flex-1"
          >
            {regenerateApiKey.isPending ? 'Regenerating…' : 'Regenerate key'}
          </Button>
        </div>
      </Modal>

      <Modal
        open={Boolean(deleteFor)}
        onClose={() => {
          setDeleteFor(null)
          setConfirmText('')
          setDeleteError('')
          setUnlockedKey('')
        }}
        title={`Delete ${deleteFor?.name}?`}
      >
        <form onSubmit={handleDeleteClient}>
          <p className="mb-4 text-sm text-slate-600">
            This permanently deletes <strong>{deleteFor?.name}</strong>, all of its leads, activity notes, and
            user logins. This cannot be undone.
          </p>
          <label className="mb-1 block text-sm font-medium text-slate-700">
            Type <span className="font-mono">{deleteFor?.name}</span> to confirm
          </label>
          <Input
            required
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            className="mb-4"
          />
          {deleteError && <p className="mb-4 text-sm text-red-600">{deleteError}</p>}
          <Button
            type="submit"
            variant="danger"
            disabled={deleteClient.isPending || confirmText !== deleteFor?.name}
            className="w-full"
          >
            {deleteClient.isPending ? 'Deleting…' : 'Delete client'}
          </Button>
        </form>
      </Modal>
    </div>
  )
}
