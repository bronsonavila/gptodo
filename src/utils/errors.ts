// What went wrong with a photo, in words that help. The server passes on what the AI service said.
export const getErrorMessage = (error: unknown): string => {
  if (!navigator.onLine) return 'You are offline. Your photo is still here.'

  const text = error instanceof Error ? error.message : String(error)
  const code = text.match(/\b[45]\d\d\b/)?.[0]

  if (/RESOURCE_EXHAUSTED/.test(text) || code === '429') return 'The AI has reached its usage limit. Try again later.'
  if (/UNAVAILABLE|overloaded/i.test(text) || code === '503') return 'The AI is busy. Try again in a minute.'
  if (/safety|PROHIBITED_CONTENT/i.test(text)) return 'The AI refused to read this photo. Try another one.'
  // A lost connection has no error of its own: the browser reports a TypeError
  if (error instanceof TypeError || text === 'The answer stopped early') return 'The connection dropped. Try again.'

  return code ? `The photo could not be read (error ${code}).` : 'The photo could not be read.'
}

export const getFileMessage = ({ type }: Blob): string => {
  if (!type.startsWith('image/')) return 'This file is not a picture. Try a photo of a list.'
  if (/jpeg|png/.test(type)) return 'This picture could not be opened. It may be damaged.'

  return 'This browser cannot open this type of picture. Try a JPEG or PNG.'
}
