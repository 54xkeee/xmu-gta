// Keep chainage continuous in both directions. The campus ground grid is the
// roof of the tunnel, not a walking surface for people inside.
export const length = Math.hypot(69.4, 1004.1)
export const vx = 69.4 / length,
  vz = 1004.1 / length
export const rise = (19.739 - 26.175) / length
export const deck = (t: number) => 26.175 + rise * t
export function point(t: number, lateral = 0) {
  return { x: -191.4 + t * vx + lateral * vz, z: 962.8 + t * vz - lateral * vx, y: deck(t) }
}
export function locate(x: number, z: number) {
  const a = x + 191.4,
    b = z - 962.8
  return { t: a * vx + b * vz, lateral: a * vz - b * vx }
}
export function pass(t: number, lateral: number, r = 0.36) {
  if (Math.abs(lateral) > 3.83 - r) return false
  for (const end of [-2.2, length + 2.2]) {
    if (Math.abs(t - end) > r + 0.1) continue
    for (const post of [-3, -1, 1, 3]) if (Math.abs(lateral - post) < r + 0.09) return false
  }
  return true
}
