import { LifeBuoy } from 'lucide-react'
import { PlaceholderPage } from '../../components/ui/PlaceholderPage'

export function SupportPage() {
  return (
    <PlaceholderPage
      icon={LifeBuoy}
      title="Support"
      description="Help with wiring up client forms and diagnosing missing leads"
      planned={[
        'Setup guide for Contact Form 7 and the common webhook plugins',
        'A checklist for "the client says they submitted but no lead arrived"',
        'How to reach the agency\u2019s own support contact',
      ]}
    />
  )
}
