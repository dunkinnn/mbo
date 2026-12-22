import { createContext, useContext } from 'react'
import logoFile from '../assets/logo.jpg'
import { photoSrc } from './api.ts'
import { contactsFor } from './contact.ts'

export type SiteInfo = { business_name: string; instagram: string; logo_url: string | null }

// Uses the built-in name and logo until the owner's settings load.
export const toSite = (info?: SiteInfo) => ({
  name: info?.business_name ?? 'Made by Ojeh',
  logo: info?.logo_url ? photoSrc(info.logo_url) : new URL(logoFile, window.location.href).href,
  contacts: contactsFor(info?.instagram ?? 'madeby.ojeh'),
})

export const SiteContext = createContext({ ...toSite(), reload: () => {} })

export const useSite = () => useContext(SiteContext)
