import type { Tier } from './api.ts'

export const tierFor = (tiers: Tier[], guests: number) =>
  tiers.findLast((tier) => guests >= tier.min_guests) ?? tiers[0]

export const tierLabel = (tier: Tier) =>
  tier.max_guests ? `${tier.min_guests}–${tier.max_guests}` : `${tier.min_guests}+`
