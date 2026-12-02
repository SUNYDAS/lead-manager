import { Users } from 'lucide-react'
import { PlaceholderPage } from '../../components/ui/PlaceholderPage'

export function TeamPage() {
  return (
    <PlaceholderPage
      icon={Users}
      title="Team"
      description="The agency's own staff accounts, separate from client logins"
      planned={[
        'List the AGENCY_ADMIN accounts and when each was created',
        'Invite a colleague and set their role',
        'Reset a colleague\u2019s password, or remove their access',
      ]}
    />
  )
}
