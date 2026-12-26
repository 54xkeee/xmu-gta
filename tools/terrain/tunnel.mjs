// Derive tunnel chainage and overburden from an OSM centreline, without
// letting the mountain profile deform the walkway. All points use X/Z.
export function tunnelProfile(points, ground, width = 8, crown = 4.5) {
  if (points.length !== 2 || !(width > 0 && crown > 0)) throw Error('Expected a straight bore')
  const [[x, z], [u, v]] = points
  const length = Math.hypot(u - x, v - z)
  if (!Number.isFinite(length) || length < 1) throw Error('Degenerate tunnel')
  const dx = (u - x) / length,
    dz = (v - z) / length
  const start = ground(x, z),
    end = ground(u, v)
  const slope = (end - start) / length
  const result = []
  const n = Math.ceil(length)
  for (let i = 0; i <= n; i++) {
    const t = (length * i) / n
    const a = x + dx * t,
      b = z + dz * t,
      h = start + slope * t
    let cover = Infinity
    // Crown and shoulders of a semicircular roof over straight side walls.
    const radius = width / 2
    for (let j = -8; j <= 8; j++) {
      const offset = (radius * j) / 8
      const roof = h + crown - radius + Math.sqrt(Math.max(0, radius * radius - offset * offset))
      cover = Math.min(cover, ground(a - offset * dz, b + offset * dx) - roof)
    }
    if (!Number.isFinite(cover)) throw Error('Invalid terrain under tunnel')
    result.push({ t, x: a, z: b, floor: h, cover })
  }
  // A cut near an opening is expected. Expose any other breaches separately.
  const cuts = []
  for (let i = 0; i <= n; i++) {
    if (result[i].cover >= 0) continue
    const start = result[i].t
    while (i < n && result[i + 1].cover < 0) i++
    cuts.push([start, result[i].t])
  }
  return { length, slope, width, crown, cuts, sections: result }
}
