import { Settings as SettingsIcon } from 'lucide-react'
import { PlaceholderPage } from '../../components/ui/PlaceholderPage'

export function SettingsPage() {
  return (
    <PlaceholderPage
      icon={SettingsIcon}
      title="Settings"
      description="Account and agency-wide preferences"
      planned={[
        'Change your own name and password',
        'Agency details used on client-facing pages',
        'Notification preferences and follow-up reminder timing',
      ]}
    />
  )
}
