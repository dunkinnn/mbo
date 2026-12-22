const MAX_SIDE = 1200

// Makes a phone photo small enough to load fast, and drops its hidden location data.
export const shrinkPhoto = async (file: File) => {
  const image = await createImageBitmap(file).catch(() => null)
  if (!image) return null
  const scale = Math.min(1, MAX_SIDE / Math.max(image.width, image.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(image.width * scale)
  canvas.height = Math.round(image.height * scale)
  const context = canvas.getContext('2d')
  if (!context) return null
  // A JPG has no see-through parts, so a logo without a background gets a white one.
  context.fillStyle = '#fff'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.drawImage(image, 0, 0, canvas.width, canvas.height)
  return new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', 0.85))
}
