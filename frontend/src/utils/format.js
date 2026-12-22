export const money = (n) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(n || 0)

export const dateText = (d) =>
  d
    ? new Date(d).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : '—'

export const hoursBetween = (a, b) => {
  if (!a || !b) return 0
  const [ah, am] = a.split(':').map(Number)
  const [bh, bm] = b.split(':').map(Number)
  return Math.max(0, (bh * 60 + bm - ah * 60 - am) / 60)
}

export const FALLBACK_IMAGES = [
  'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&w=1200&q=85',
  'https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=1200&q=85',
  'https://images.unsplash.com/photo-1475721027785-f74eccf877e2?auto=format&fit=crop&w=1200&q=85',
]

export const imageFor = (a, i = 0) =>
  a?.images?.[i] || a?.images?.[0] || FALLBACK_IMAGES[i % FALLBACK_IMAGES.length]

export const timeAgo = (d) => {
  const ms = Date.now() - new Date(d).getTime()
  const mins = Math.floor(ms / 60000)
  if (mins < 1) return 'Just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  return `${Math.floor(hrs / 24)}d ago`
}

export const parseAmenities = (amenities) => {
  if (!amenities) return []
  const rawItems = Array.isArray(amenities) ? amenities : [amenities]
  const seen = new Set()
  const result = []
  for (const item of rawItems) {
    if (typeof item !== 'string') continue
    const parts = item
      .split(/[,;\n\r•|]+/)
      .map((s) => s.trim())
      .filter(Boolean)
    for (const part of parts) {
      const key = part.toLowerCase()
      if (!seen.has(key)) {
        seen.add(key)
        result.push(part)
      }
    }
  }
  return result
}

export const formatFileSize = (bytes) => {
  if (!bytes || bytes <= 0) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export const formatNotificationText = (text = '') => {
  if (!text) return ''
  return text
    .replace(/[\u{1F389}\u{1F38A}\u{1F680}\u{2728}]/gu, '')
    .replace(/Rs\.?\s*([\d,]+(?:\.\d+)?)/gi, (_, amt) => {
      const num = Number(String(amt).replace(/,/g, ''))
      return Number.isFinite(num) ? money(num) : `₹${amt}`
    })
    .replace(/\b(\d{4})-(\d{2})-(\d{2})\b/g, (match) => {
      const d = new Date(`${match}T00:00:00`)
      return Number.isNaN(d.getTime()) ? match : dateText(d)
    })
    .trim()
}

export const getNextHalfHourSlot = (durationHours = 2) => {
  const d = new Date()
  const mins = d.getMinutes()
  const roundedMins = mins < 30 ? 30 : 0
  const startHour = mins < 30 ? d.getHours() : d.getHours() + 1

  if (startHour + durationHours > 22) {
    const tomorrow = new Date(d)
    tomorrow.setDate(d.getDate() + 1)
    const dateStr = `${tomorrow.getFullYear()}-${String(tomorrow.getMonth() + 1).padStart(
      2,
      '0'
    )}-${String(tomorrow.getDate()).padStart(2, '0')}`
    return { date: dateStr, start: '09:00', end: `${String(9 + durationHours).padStart(2, '0')}:00` }
  }

  const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`
  const start = `${String(startHour).padStart(2, '0')}:${String(roundedMins).padStart(2, '0')}`
  const endHour = Math.min(23, startHour + durationHours)
  const end = `${String(endHour).padStart(2, '0')}:${String(roundedMins).padStart(2, '0')}`
  return { date: dateStr, start, end }
}
