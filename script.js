const form = document.querySelector("form")
const results = document.querySelector(".results")
const from = document.querySelector("#from")
const to = document.querySelector("#to")
const options = document.querySelector("#options")
const map = document.querySelector("#route")
const dialog = document.querySelector("dialog")
const note = document.querySelector("#note")
const all = document.querySelector("#all")
const info = document.querySelector("#info")
let trips = []
let zoom = 1
let x = 0
let y = 0

function badge(bus) {
  return `<span class="bus" style="background:${bus.color}">
    <svg><use href="#bus"/></svg>${bus.num}</span>`
}

function plural(n, word) {
  return n + " " + word + (n === 1 ? "" : "s")
}

function clearErrors() {
  from.setCustomValidity("")
  to.setCustomValidity("")
}

function findStop(input) {
  const name = input.value.trim().toLowerCase()
  return stops.findIndex(stop => stop.name.toLowerCase() === name)
}

function plan(event) {
  event.preventDefault()
  clearErrors()
  const a = findStop(from)
  const b = findStop(to)
  if (a < 0) from.setCustomValidity("Choose a stop from the list.")
  if (b < 0) to.setCustomValidity("Choose a stop from the list.")
  if (a >= 0 && a === b) to.setCustomValidity("Choose a different destination.")
  results.hidden = !form.reportValidity()
  if (results.hidden) return

  from.value = stops[a].name
  to.value = stops[b].name
  trips = calculate(a, b)
  document.querySelector("#count").textContent = trips.length
  options.innerHTML = ""
  trips.forEach((trip, i) => {
    const button = document.createElement("button")
    const buses = trip.legs.map(leg => badge(leg.bus))
    const changes = trip.legs.length - 1
    button.className = "option"
    button.innerHTML = `
      <span class="row"><strong>${trip.total} min</strong>
        ${i === 0 ? '<span class="fast">Fastest</span>' : ""}
        <span class="radio"></span>
      </span>
      <span class="buses">${buses.join('<svg><use href="#arrow"/></svg>')}</span>
      <span class="meta">${changes ? plural(changes, "transfer") : "Direct"} &nbsp; • &nbsp; ${plural(trip.count, "stop")}</span>`
    button.onclick = () => show(i)
    options.append(button)
  })
  options.scrollLeft = 0
  show(0)
}

function show(i) {
  const trip = trips[i]
  for (const button of options.children) {
    button.setAttribute("aria-pressed", button === options.children[i])
  }

  let html = ""
  let end
  for (const leg of trip.legs) {
    const ids = leg.ids
    html += `<div class="stop">${stops[ids[0]].name}</div>`
    if (end !== undefined) {
      html += `<div class="transfer">Transfer to bus ${leg.bus.num} · ${wait} min wait</div>`
    }
    html += `<div class="ride" style="border-color:${leg.bus.color}">
      ${badge(leg.bus)} <span>toward ${leg.toward}</span>
      <small>${plural(ids.length - 1, "stop")} · ${leg.time} min</small>
    </div>`
    end = ids[ids.length - 1]
  }
  document.querySelector("#steps").innerHTML = html + `<div class="stop">${stops[end].name}</div>`
  draw(map, trip.legs)
  note.hidden = true
  view(1)
}

function streets(id) {
  return `<defs>
    <pattern id="${id}Grid" width="129" height="92" patternUnits="userSpaceOnUse" patternTransform="rotate(-19)">
      <path d="M0 0H129V92H0Z M0 45H129M52 0V92M94 45V92" fill="none" stroke="white" stroke-width="5"/>
      <path d="M0 22H129M26 45V92" fill="none" stroke="white" stroke-width="2"/>
    </pattern>
    </defs>
    <rect width="720" height="300" fill="url(#${id}Grid)"/>
    <path fill="#d6e9cf" d="M0 38L80 10 103 74 20 104 0 93Z M590 0H720V95L657 111 610 80Z M228 300L209 253 291 225 315 300Z M396 37L451 18 462 51 407 70Z"/>
    <path d="M-20 165L140 109 304 157 450 155 742 49M212 -10L255 110 218 167 96 320M-10 275L314 166 515 210 730 138M340 -10L381 125 385 330M590 -10L615 120 724 243" fill="none" stroke="white" stroke-width="10"/>
    <path d="M576 -20C525 52 599 106 550 146S459 165 491 230 580 266 562 330" fill="none" stroke="#b1dcec" stroke-width="34"/>
    <path d="M516 95L604 65M440 219L525 189M508 286L583 237" stroke="white" stroke-width="10"/>
  `
}

function draw(svg, legs) {
  let html = streets(svg.id)
  const colors = new Map()
  const ends = new Set()
  for (const leg of legs) {
    const points = []
    const color = leg.bus.color
    for (const [i, id] of leg.ids.entries()) {
      const stop = stops[id]
      const prev = leg.ids[i - 1]
      if (svg === all && ((prev === 3 && id === 13) || (prev === 13 && id === 3))) {
        const offset = prev === 3 ? -4 : 4
        points.push(stop.x + offset + "," + stops[prev].y)
        points.push(stop.x + offset + "," + stop.y)
      }
      points.push(stop.x + "," + stop.y)
      colors.set(id, color)
    }
    ends.add(leg.ids[0])
    ends.add(leg.ids[leg.ids.length - 1])
    html += `<polyline points="${points.join(" ")}" fill="none" stroke="${color}" stroke-width="7" stroke-linejoin="round"/>`
  }

  for (const [id, color] of colors) {
    const stop = stops[id]
    const big = ends.has(id)
    const dy = [0, 4, 6, 7, 8, 9, 10, 13, 14].includes(id) ? 30 : -18
    html += `<g data-id="${id}" transform="translate(${stop.x} ${stop.y})" role="button" tabindex="0" aria-label="${stop.name}">
      <circle r="${big ? 10 : 6}" fill="white" stroke="${big ? "#182131" : color}" stroke-width="4"/>
      <text text-anchor="middle" y="${dy}">${stop.name}</text>
    </g>`
  }
  svg.innerHTML = html
}

function view(n) {
  zoom = Math.max(1, Math.min(3, n))
  const w = 720 / zoom
  const h = 300 / zoom
  x = Math.max(0, Math.min(x, 720 - w))
  y = Math.max(0, Math.min(y, 300 - h))
  map.setAttribute("viewBox", [x, y, w, h].join(" "))
  document.querySelector("#plus").disabled = zoom === 3
  document.querySelector("#minus").disabled = zoom === 1
}

function resize(n) {
  x += 360 / zoom - 360 / n
  y += 150 / zoom - 150 / n
  view(n)
}

function showStop(event, output) {
  const dot = event.target.closest("[data-id]")
  output.hidden = !dot
  if (!dot) return

  const id = Number(dot.dataset.id)
  const buses = routes.filter(bus => bus.stops.includes(id))
  output.textContent = stops[id].name + " · Bus " + buses.map(bus => bus.num).join(", ")
}

for (const svg of [map, all]) {
  const output = svg === map ? note : info
  svg.onkeydown = event => {
    if (event.key !== "Enter" && event.key !== " ") return
    event.preventDefault()
    showStop(event, output)
  }
}
all.onclick = event => showStop(event, info)

let drag
map.onpointerdown = event => {
  if (drag) return
  drag = { x, y, id: event.pointerId, left: event.clientX, top: event.clientY }
  map.setPointerCapture(event.pointerId)
  showStop(event, note)
}
map.onpointermove = event => {
  if (!drag || drag.id !== event.pointerId) return
  const scale = 720 / map.clientWidth / zoom
  x = drag.x + (drag.left - event.clientX) * scale
  y = drag.y + (drag.top - event.clientY) * scale
  view(zoom)
}
map.onlostpointercapture = event => {
  if (drag && drag.id === event.pointerId) drag = null
}
document.querySelector("#plus").onclick = () => resize(zoom + 0.5)
document.querySelector("#minus").onclick = () => resize(zoom - 0.5)
document.querySelector("#network").onclick = () => {
  info.hidden = true
  dialog.showModal()
}
document.querySelector("#close").onclick = () => dialog.close()
document.querySelector("#swap").onclick = () => {
  const value = from.value
  from.value = to.value
  to.value = value
  clearErrors()
  results.hidden = true
  if (findStop(from) >= 0 && findStop(to) >= 0) form.requestSubmit()
}

for (const input of [from, to]) {
  input.onfocus = () => input.select()
  input.oninput = () => {
    clearErrors()
    results.hidden = true
  }
}

document.querySelector("#names").innerHTML = stops.map(stop => `<option value="${stop.name}"></option>`).sort().join("")
document.querySelector("#lines").innerHTML = routes.map(badge).join("")
draw(all, routes.map(bus => ({ bus, ids: bus.stops })))
from.value = stops[0].name
to.value = stops[6].name
form.onsubmit = plan
form.requestSubmit()
