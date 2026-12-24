const MAX_SIZE = 1600

// A smaller copy uploads faster, and the AI reads it as well. Drawing it also turns sideways photos upright.
export const preparePhoto = async (file: Blob): Promise<string> => {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const scale = Math.min(1, MAX_SIZE / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d')

  if (!context) throw new Error('No canvas')

  canvas.height = Math.round(bitmap.height * scale)
  canvas.width = Math.round(bitmap.width * scale)

  // Clear parts of a picture would turn black
  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)

  bitmap.close()

  return canvas.toDataURL('image/jpeg', 0.85)
}
