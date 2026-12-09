// Small helpers used everywhere - change here, changes everywhere
export function waitingTime(arrival) {
  const m = Math.floor((Date.now() - new Date(arrival).getTime()) / 60000)
  if (m < 0) return '0 min'
  if (m < 60) return `${m} min`
  return `${Math.floor(m / 60)}h ${m % 60}m`
}

export function normalizePlate(plate) {
  return plate.toUpperCase().replace('JUMMOTTA-', '').replace(/\s/g, '')
}

export function normalizePhone(phone) {
  let p = phone.replace(/\s/g, '')
  if (p.startsWith('0')) return '+254' + p.slice(1)
  if (p.startsWith('254')) return '+' + p
  return p
}

// export const STAGES = [
//   { id: 'kalimoni', name: 'Jummotta - Kalimoni Stage', short: 'Kalimoni Stage', route: 'Kalimoni - Nairobi CBD' },
//   { id: 'town', name: 'Jummotta - Town Stage', short: 'Town Stage', route: 'Town - Kalimoni' },
//   { id: 'juja', name: 'Jummotta - Juja Stage', short: 'Juja Stage', route: 'Juja - Kalimoni' },
// ]