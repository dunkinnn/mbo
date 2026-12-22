import Icon from '../../components/Icon.tsx'
import type { IconName } from '../../components/icon-paths.ts'

const icons = {
  Edit: 'edit',
  Delete: 'trash',
  Reply: 'reply',
  View: 'eye',
  'Check payment': 'receipt',
  'Mark picked up': 'check',
  Call: 'phone',
  Email: 'mail',
  Bookings: 'calendar',
} satisfies Record<string, IconName>

export type Action = keyof typeof icons

// Wide screens show only the icon, and the name appears on hover or keyboard focus.
function ActionLabel({ action, of }: { action: Action; of: string }) {
  return (
    <>
      <Icon name={icons[action]} size={18} />
      <span className="action-name">
        {action}
        <span className="visually-hidden"> {of}</span>
      </span>
    </>
  )
}

export default ActionLabel
