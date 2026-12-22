import type { IconName } from '../components/icon-paths.ts'

type Contact = { icon: IconName; label: string; text: string; footerText: string; href: string }

export const contacts: Contact[] = [
  {
    icon: 'mail',
    label: 'Email',
    text: 'Contact.OJEH@gmail.com',
    footerText: 'Contact.OJEH@gmail.com',
    href: 'mailto:Contact.OJEH@gmail.com',
  },
  {
    icon: 'instagram',
    label: 'Instagram',
    text: '@madeby.ojeh',
    footerText: '@madeby.ojeh on Instagram',
    href: 'https://www.instagram.com/madeby.ojeh',
  },
  {
    icon: 'tiktok',
    label: 'TikTok',
    text: '@madeby.ojeh',
    footerText: '@madeby.ojeh on TikTok',
    href: 'https://www.tiktok.com/@madeby.ojeh',
  },
]
