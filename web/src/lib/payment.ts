import { MAX_IMAGE_BYTES, MAX_IMAGE_MB, imageTypes } from '../../../shared/image.ts'
import { postApi } from './api.ts'

export type PaymentForm = { receipt: string; screenshot: File | null }

export const emptyPayment: PaymentForm = { receipt: '', screenshot: null }

// Returns what is wrong with a chosen screenshot, or false when nothing is.
export const screenshotProblem = (file: File | null) => {
  if (!file) return false
  if (!imageTypes.includes(file.type)) return 'choose a JPG, PNG or WebP picture.'
  return file.size > MAX_IMAGE_BYTES && `choose a picture smaller than ${MAX_IMAGE_MB} MB.`
}

export const isPaymentReady = ({ receipt, screenshot }: PaymentForm) =>
  Boolean(receipt.trim() && screenshot) && !screenshotProblem(screenshot)

export const sendPayment = (path: string, phone: string, { receipt, screenshot }: PaymentForm) => {
  const form = new FormData()
  form.set('phone', phone)
  form.set('receipt_no', receipt)
  if (screenshot) form.set('screenshot', screenshot)
  return postApi(`${path}/payment`, form)
}
