const wait = 4

function calculate(from, to) {
  const trips = []
  const path = [from]
  const legs = []

  function search(id, total) {
    if (id === to) {
      trips.push({ total, legs: legs.slice(), count: path.length - 1 })
      return
    }

    for (const bus of routes) {
      const start = bus.stops.indexOf(id)
      if (start < 0 || (legs.length && legs[legs.length - 1].bus === bus)) continue

      for (const step of [-1, 1]) {
        const size = path.length
        let time = 0
        let i = start + step
        while (i >= 0 && i < bus.stops.length) {
          const next = bus.stops[i]
          if (path.includes(next)) break

          time += bus.times[Math.min(i, i - step)]
          path.push(next)
          const ids = path.slice(size - 1)
          const end = step === 1 ? bus.stops.length - 1 : 0
          legs.push({ bus, ids, time, toward: stops[bus.stops[end]].name })
          search(next, total + time + (size > 1 ? wait : 0))
          legs.pop()
          if (next === to) break
          i += step
        }
        path.length = size
      }
    }
  }

  if (from === to || !stops[from] || !stops[to]) return []
  search(from, 0)
  trips.sort((a, b) => a.total - b.total || a.legs.length - b.legs.length)
  const seen = new Set()
  const best = []
  for (const trip of trips) {
    const key = trip.legs.map(leg => leg.bus.num).join("-")
    if (seen.has(key)) continue
    seen.add(key)
    best.push(trip)
    if (best.length === 3) break
  }
  return best
}
