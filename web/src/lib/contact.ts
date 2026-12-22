import type { IconName } from '../components/icon-paths.ts'

type Contact = { icon: IconName; label: string; text: string; href: string }

export const contacts: Contact[] = [
  {
    icon: 'mail',
    label: 'Email',
    text: 'Contact.OJEH@gmail.com',
    href: 'mailto:Contact.OJEH@gmail.com',
  },
  {
    icon: 'instagram',
    label: 'Instagram',
    text: '@madeby.ojeh',
    href: 'https://www.instagram.com/madeby.ojeh',
  },
  {
    icon: 'tiktok',
    label: 'TikTok',
    text: '@madeby.ojeh',
    href: 'https://www.tiktok.com/@madeby.ojeh',
  },
]
