export type DropDraft = {
  day: string
  quantities: Record<number, number>
  name: string
  phone: string
}

const KEY = 'mbo-drop'

const emptyDraft: DropDraft = { day: '', quantities: {}, name: '', phone: '' }

export const loadDropDraft = (): DropDraft => {
  try {
    return { ...emptyDraft, ...JSON.parse(sessionStorage.getItem(KEY) ?? '{}') }
  } catch {
    return emptyDraft
  }
}

export const saveDropDraft = (draft: DropDraft) =>
  sessionStorage.setItem(KEY, JSON.stringify(draft))

export const clearDropDraft = () => sessionStorage.removeItem(KEY)
