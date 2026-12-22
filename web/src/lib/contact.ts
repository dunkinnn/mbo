import type { IconName } from '../components/icon-paths.ts'

type Contact = { icon: IconName; label: string; text: string; href: string }

export const email: Contact = {
  icon: 'mail',
  label: 'Email',
  text: 'Contact.OJEH@gmail.com',
  href: 'mailto:Contact.OJEH@gmail.com',
}

const tiktok: Contact = {
  icon: 'tiktok',
  label: 'TikTok',
  text: '@madeby.ojeh',
  href: 'https://www.tiktok.com/@madeby.ojeh',
}

export const contactsFor = (instagram: string): Contact[] => [
  email,
  {
    icon: 'instagram',
    label: 'Instagram',
    text: `@${instagram}`,
    href: `https://www.instagram.com/${instagram}`,
  },
  tiktok,
]
