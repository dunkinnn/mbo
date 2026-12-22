import { MAX_SCREENSHOT_BYTES, MAX_SCREENSHOT_MB, screenshotTypes } from '../../../shared/screenshot.ts'
import { postApi } from './api.ts'

export type PaymentForm = { receipt: string; screenshot: File | null }

export const emptyPayment: PaymentForm = { receipt: '', screenshot: null }

// Returns what is wrong with the screenshot, or false when it can be sent.
export const screenshotProblem = (file: File | null) => {
  if (!file) return false
  if (!screenshotTypes.includes(file.type)) return 'choose a JPG, PNG or WebP picture.'
  return file.size > MAX_SCREENSHOT_BYTES && `choose a picture smaller than ${MAX_SCREENSHOT_MB} MB.`
}

export const isPaymentReady = ({ receipt, screenshot }: PaymentForm) =>
  Boolean(receipt.trim()) && !screenshotProblem(screenshot)

export const sendPayment = (path: string, phone: string, { receipt, screenshot }: PaymentForm) => {
  const form = new FormData()
  form.set('phone', phone)
  form.set('receipt_no', receipt)
  if (screenshot) form.set('screenshot', screenshot)
  return postApi(`${path}/payment`, form)
}
