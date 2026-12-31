/* Simulated AI inspection assistant. It reads the officer's words with keyword rules and knows
   what is drawn in the sample photos. It does NOT look for damage in uploaded photos: those only
   get a real sharpness and light check. Repair costs are dummy figures. No external service. */
import { PARTS, RATINGS, runValuation } from './engine'

export const PHOTO_SLOTS = [['front', 'Front'], ['side', 'Side'], ['engine', 'Engine bay'], ['odometer', 'Odometer'], ['tyre', 'Tyres'], ['chassis', 'Chassis'], ['suspension', 'Suspension'], ['cabin', 'Cabin']]
export const slotName = (k) => PHOTO_SLOTS.find((s) => s[0] === k)?.[1] || k
const partName = (k) => PARTS.find((p) => p[0] === k)?.[1].replace(' condition', '')

/* re: words that report the issue. nre: wording that is already negative, such as "does not start".
   not: skip when the clause is about something else. rate: the rating this issue points to. */
const ISSUES = {
  oilLeak: { part: 'engine', area: 'Engine', title: 'Oil leakage', level: 'High', rate: 'Poor', cost: [8000, 25000], re: /\b(oil|diesel|fuel|tel)\b.{0,30}(leak|seep|drip|spill)|(leak|seep|drip)\w*.{0,20}\b(oil|diesel|tel)\b|engine.{0,20}leak/,
    why: 'A leak can come from a worn seal or gasket. If the oil has run low, the bearings and turbo may already be worn.', checks: ['Wipe the leak area clean, run the engine for 10 minutes and look for fresh oil', 'Check the oil level and colour on the dipstick'] },
  knock: { part: 'engine', area: 'Engine', title: 'Unusual engine noise', level: 'High', rate: 'Poor', cost: [60000, 200000], re: /knock|(unusual|abnormal|strange|loud|odd|rattl)\w*.{0,15}(noise|sound)|engine.{0,25}(noise|noisy)|awaa?z/, not: /gear|brak|suspension|spring|axle|clutch/,
    why: 'Knocking can mean worn bearings or a faulty injector. This is one of the costliest repairs on the vehicle.', checks: ['Listen at idle and at 1,500 rpm, with the engine cold and then warm', 'Check the oil pressure on the gauge once the engine is warm'] },
  smoke: { part: 'engine', area: 'Engine', title: 'Exhaust smoke', level: 'High', rate: 'Poor', cost: [40000, 150000], re: /smok|dhua/,
    why: 'Black smoke points to fuelling, blue to burning oil, and white to coolant. Blue or white smoke can mean an engine overhaul.', checks: ['Rev the engine three times and note the smoke colour', 'Open the oil filler cap and check for pressure or fumes'] },
  overheat: { part: 'engine', area: 'Engine', title: 'Cooling problem', level: 'High', rate: 'Poor', cost: [10000, 45000], re: /overheat|coolant.{0,20}(leak|low)|radiator.{0,20}(leak|damag|block)/,
    why: 'An engine that has overheated may have a damaged head gasket.', checks: ['Check the coolant level and look for oil in it', 'Watch the temperature gauge for 15 minutes at idle'] },
  hardStart: { part: 'engine', area: 'Engine', title: 'Starting trouble', level: 'Medium', rate: 'Fair', cost: [8000, 30000], re: /(hard|difficult|slow)\w*.{0,10}start|start(ing)? (problem|trouble|issue)/, nre: /(not|n't|unable to|fails? to) start/,
    why: 'Could be a weak battery, or low compression in the engine.', checks: ['Do a cold start and count the seconds', 'Check battery voltage before and during cranking'] },
  lowOil: { part: 'engine', area: 'Engine oil', title: 'Low or dirty engine oil', level: 'Medium', rate: 'Fair', cost: [2000, 8000], re: /oil level.{0,15}(low|below)|low.{0,8}\boil|(dirty|milky).{0,6}oil/,
    why: 'Running on low or dirty oil wears the engine quickly. Milky oil means coolant is mixing in.', checks: ['Ask for the last oil change bill', 'Check the oil for metal particles'] },
  genEngine: { part: 'engine', area: 'Engine', title: 'Engine reported in poor condition', level: 'High', rate: 'Poor', cost: [25000, 120000], why: 'The note does not say what is wrong. The cause decides whether this is a small repair or an overhaul.', checks: ['Do a cold start and note the smoke, noise and idle', 'Take a short loaded drive and note any loss of power'] },
  crack: { part: 'chassis', area: 'Chassis', title: 'Crack or bend in the chassis', level: 'High', rate: 'Poor', cost: [35000, 120000], re: /(chassis|frame|cross ?member)\b.{0,40}(crack|broken|bent)|(crack|bent)\w*.{0,30}(chassis|frame)/,
    why: 'Structural damage affects safety, fitness renewal and resale. It usually comes from overloading or an accident.', checks: ['Clean the area and measure the length of the crack', 'Check the opposite rail and both ends of the cross-member'] },
  weld: { part: 'chassis', area: 'Chassis', title: 'Weld marks on the chassis', level: 'High', rate: 'Poor', cost: [20000, 80000], re: /(chassis|frame).{0,40}weld|weld\w*.{0,30}(chassis|frame)/,
    why: 'Welding suggests an earlier crack or accident repair that may not have been declared.', checks: ['Ask the owner for the repair bill and reason', 'Measure both diagonals to see if the frame is straight'] },
  rust: { part: 'chassis', area: 'Chassis', title: 'Rust', level: 'Medium', rate: 'Fair', cost: [8000, 30000], re: /rust|corro/, not: /cabin|door|panel|\bbody/,
    why: 'Surface rust is normal with age. Deep rust weakens the frame.', checks: ['Tap the rusted area and check for flaking or thin metal', 'Look inside the frame rails and around the spring mounts'] },
  chassisNo: { part: null, area: 'Chassis number', title: 'Chassis number is not clear', level: 'High', cost: [0, 0], nre: /chassis (number|no|plate)\b.{0,20}(not (clear|legible|readable|visible|match)|illegible|unreadable|tamper|mismatch)/,
    why: 'The vehicle cannot be accepted as security until its identity is certain.', checks: ['Take a pencil rubbing of the number and compare it with the RC', 'Look for grinding or fresh paint around the number'] },
  genChassis: { part: 'chassis', area: 'Chassis', title: 'Chassis reported in poor condition', level: 'High', rate: 'Poor', cost: [20000, 90000], why: 'The note does not say what is wrong. Structural damage has a large effect on value.', checks: ['Look along both rails for bends, cracks and welds', 'Check the spring mounts and cross-members'] },
  majorAcc: { part: 'chassis', area: 'Chassis', title: 'Major accident in the past', level: 'High', rate: 'Fair', cost: [20000, 100000], why: 'Hidden frame damage is common after a major accident.', checks: ['Measure both diagonals to see if the frame is straight', 'Ask for the insurance claim papers'] },
  dent: { part: 'body', area: 'Body', title: 'Body damage or damaged parts', level: 'Medium', rate: 'Fair', cost: [8000, 30000], re: /\bdent|scratch|bumper.{0,20}(damag|broken|bent)|(cabin|door|panel|body).{0,20}rust|damaged? (panel|door|body|bumper|part)|parts?.{0,10}damag/,
    why: 'Mostly cosmetic, but fresh paint or new panels can hide accident damage.', checks: ['Check for paint overspray and uneven panel gaps', 'Look behind the damaged panel for bent brackets'] },
  glass: { part: 'body', area: 'Body', title: 'Cracked or broken glass', level: 'Medium', rate: 'Fair', cost: [6000, 18000], re: /(windscreen|windshield|glass|mirror)\w*.{0,20}(crack|broke|damag|chip|missing)|(crack|broke|damag)\w*.{0,15}(windscreen|windshield|glass|mirror)/,
    why: 'A cracked windscreen can fail the fitness test.', checks: ['Check if the crack is in the driver’s view', 'Check the windscreen frame for bending'] },
  lamp: { part: 'body', area: 'Body', title: 'Broken lamp', level: 'Low', rate: 'Good', cost: [3000, 10000], re: /(head ?lamp|head ?light|indicator|tail ?light)\w*.{0,20}(broke|crack|damag|missing)|(broke|crack|damag)\w*.{0,12}(head ?lamp|head ?light|indicator|tail ?light)/, nre: /(lamp|light|indicator)s?.{0,12}not work/,
    why: 'Low cost, but needed for the fitness certificate.', checks: ['Switch on every lamp and indicator'] },
  tyreWorn: { part: 'tyres', area: 'Tyres', title: 'Worn tyres', level: 'Medium', rate: 'Poor', cost: [35000, 75000], re: /tyre.{0,40}(worn|wear|bald|smooth|need\w*.{0,15}replac|replacement|poor|bad)|(worn|bald|uneven|low)\w*.{0,15}(tyre|tread)/,
    why: 'Tyres are a large running cost. Uneven wear also points to alignment or suspension faults.', checks: ['Measure tread depth on every tyre', 'Compare wear on the inner and outer edges'] },
  tyreCut: { part: 'tyres', area: 'Tyres', title: 'Cut or bulge in a tyre', level: 'High', rate: 'Poor', cost: [18000, 40000], re: /tyre.{0,30}(\bcut|bulg|crack)/,
    why: 'A damaged sidewall can burst under load.', checks: ['Check both sidewalls of every tyre', 'Read the tyre age from the DOT code'] },
  airLeak: { part: 'brakes', area: 'Brakes', title: 'Air leak in the brakes', level: 'High', rate: 'Poor', cost: [6000, 25000], re: /\bair\b.{0,20}(leak|loss)|air pressure.{0,20}(low|drop|slow)/,
    why: 'Loss of air pressure means loss of braking. The vehicle should not be driven until this is fixed.', checks: ['Build full pressure, stop the engine and time the drop over 2 minutes', 'Listen at each brake chamber with the pedal pressed'] },
  brakeWeak: { part: 'brakes', area: 'Brakes', title: 'Weak or uneven braking', level: 'High', rate: 'Poor', cost: [12000, 45000], re: /brak\w*.{0,30}(weak|poor|pull|nois|squeal|worn|\blate|soft|bad)/, nre: /brak\w*.{0,15}not (work|hold)/,
    why: 'Often worn lining or drums.', checks: ['Brake from 30 km/h on a clear road and note any pull', 'Check the lining thickness on each wheel'] },
  clutch: { part: 'transmission', area: 'Clutch', title: 'Clutch wear', level: 'Medium', rate: 'Fair', cost: [18000, 45000], re: /clutch.{0,25}(slip|hard|worn|burn|weak|bad|poor)/,
    why: 'A slipping clutch needs replacement soon.', checks: ['Hold the brake in third gear and release the clutch slowly. The engine should stall', 'Check for a burning smell after a hill start'] },
  gear: { part: 'transmission', area: 'Gearbox', title: 'Gearbox problem', level: 'High', rate: 'Poor', cost: [25000, 90000], re: /(gear|transmission).{0,30}(slip|hard|nois|jump|stuck|grind|bad|poor)|nois\w*.{0,20}gear/,
    why: 'Worn gears or synchronisers are costly to rebuild.', checks: ['Go through every gear, including reverse, while moving', 'Check the gearbox oil for metal particles'] },
  prop: { part: 'transmission', area: 'Propeller shaft', title: 'Vibration in the driveline', level: 'Medium', rate: 'Fair', cost: [8000, 25000], re: /(prop\w*|drive) ?shaft.{0,25}(play|nois|worn|loose|bad)|vibrat/,
    why: 'Usually worn joints or a loose centre bearing.', checks: ['Twist the propeller shaft by hand and feel for play'] },
  suspension: { part: 'chassis', area: 'Suspension', title: 'Suspension damage', level: 'High', rate: 'Fair', cost: [12000, 50000], re: /(suspension|leaf|spring|shock absorber|\bbush)\w*.{0,30}(broke|weak|crack|nois|worn|\bsag|leak|poor|bad|damag)|(broke|crack)\w*.{0,15}(leaf|spring)|\blean(s|ing)|\btilt/,
    why: 'Broken springs are a sign of overloading and put stress on the chassis.', checks: ['Compare the ride height on the left and right', 'Count the leaves on each side and look for gaps or cracks'] },
  electrical: { part: null, area: 'Electricals', title: 'Electrical fault', level: 'Low', cost: [4000, 18000], re: /(battery|wiring|alternator).{0,25}(weak|dead|bad|poor|loose|damag|burn)|warning (light|lamp)/,
    why: 'A warning light that stays on can hide an engine or brake fault.', checks: ['Switch on the ignition and note which warning lights stay on', 'Check the battery voltage with the engine running'] },
  odometer: { part: null, area: 'Odometer', title: 'Odometer cannot be relied on', level: 'High', cost: [4000, 12000], re: /(odometer|\bmeter)\w*.{0,25}(tamper|stuck|broken|replaced|mismatch)/, nre: /(odometer|\bmeter)\w*.{0,15}not work/,
    why: 'Kilometres are a direct input to the valuation. A wrong reading makes the value too high.', checks: ['Compare the reading with service bills and the last insurance or fitness record', 'Compare pedal and seat wear with the kilometres shown'] },
}
export const issueOf = (k) => ISSUES[k]
const VAGUE = [[/engine/, 'genEngine'], [/chassis|frame/, 'genChassis'], [/\bbody|cabin/, 'dent'], [/tyre/, 'tyreWorn'], [/brak/, 'brakeWeak'], [/gear|transmission/, 'gear'], [/suspension/, 'suspension']]

/** What is drawn in each damaged sample photo; x and y are percentages of the picture. */
export const PHOTO_FINDINGS = {
  front: [['glass', 60, 31, 'Crack across the windscreen'], ['dent', 38, 57, 'Dent on the front panel'], ['lamp', 66, 63, 'Right headlamp is broken']],
  side: [['dent', 40, 48, 'Dent in the load body']],
  engine: [['oilLeak', 55, 78, 'Oil stain below the engine block']],
  tyre: [['tyreWorn', 50, 22, 'Tread is almost flat'], ['tyreCut', 69, 57, 'Cut in the sidewall']],
  chassis: [['crack', 54, 48, 'Crack in the side rail'], ['rust', 24, 47, 'Rust around the bracket']],
  suspension: [['suspension', 63, 58, 'One spring leaf is broken']],
  cabin: [['electrical', 38, 41, 'Engine warning light is on']],
}

const LEVELS = ['Low', 'Medium', 'High']
const NO = /\b(no|without|nil|zero|free of|free from)\b/, NOT_NEAR = /(\bnot|\bnever|n't)\s+(\w+\s+)?$/
const AFTER = /^\w*\W*((is|are|was|were)\s+)?(nil\b|none\b|absent|normal|ok\b|okay|fine\b|good\b|not (seen|found|observed|present|visible|noticed))|\bnahi/

/** Finds the reported issues in one piece of text. "No smoke or oil leak" reports nothing. */
export function readText(text, prefix = '') {
  const out = []
  text.split(/[.;\n]+|\bbut\b/i).forEach((sentence) => {
    let denied = false
    sentence.split(',').forEach((raw) => {
      const quote = raw.trim()
      if (!quote) return
      const c = `${prefix} ${quote}`.toLowerCase().replace(/[’‘]/g, "'").replace(/\btires?\b/g, 'tyre')
      const carried = denied && /\b(or|nor)\b/.test(c)
      const found = Object.entries(ISSUES).filter(([, d]) => {
        if (d.not?.test(c)) return false
        if (d.nre?.test(c)) return true
        const m = d.re?.exec(c)
        if (!m || carried) return false
        const before = c.slice(0, m.index)
        return !(NO.test(before) || NOT_NEAR.test(before) || /\b(no|not|nahi)\b/.test(m[0]) || AFTER.test(c.slice(m.index + m[0].length)))
      }).map(([k]) => k)
      denied = NO.test(c) || carried
      if (!found.length && !denied && /\b(poor|bad|weak|kharab|damag\w*|problem|issue|fault\w*)\b/.test(c) && !/\b(not|nahi)\b/.test(c)) {
        const v = VAGUE.find(([re]) => re.test(c))
        if (v) found.push(v[1])
      }
      found.forEach((issue) => out.push({ issue, quote }))
    })
  })
  return out
}

const LINKED = {
  oilLeak: ['Engine oil', 'An oil leak often goes with a low oil level. Check the dipstick and look around the turbo.'],
  knock: ['Engine oil', 'Knocking gets worse with low or thin oil. Check the level and the oil pressure.'],
  tyreWorn: ['Suspension', 'Worn tyres are often caused by weak springs or worn bushes.'],
  crack: ['Suspension', 'A chassis crack usually starts near a spring mount. Check the springs on both sides.'],
  clutch: ['Propeller shaft', 'Clutch wear and driveline wear usually come together.'],
  suspension: ['Chassis', 'Broken springs put load on the frame. Look for cracks near the mounts.'],
}
const AREAS = [
  ['Engine oil', /\boil\b|dipstick/, [], 'Check the level, the colour and any metal particles on the dipstick.'],
  ['Brakes', /brak|air pressure/, [], 'Nothing is noted about the brakes. Build full air pressure and test for leaks.'],
  ['Suspension', /suspension|spring|leaf|shock/, ['suspension'], 'Check the leaf springs, bushes and shock absorbers, and compare ride height on both sides.'],
  ['Tyres', /tyre|tread/, ['tyre'], 'Take a close photo of the tread and sidewalls.'],
  ['Chassis', /chassis|frame/, ['chassis'], 'Take a photo along the frame and look for cracks, welds and rust.'],
  ['Clutch and gearbox', /clutch|gear|transmission/, [], 'Go through every gear and check the clutch for slip.'],
  ['Electricals', /battery|electric|wiring|light/, ['cabin'], 'Check the battery, lamps and dashboard warning lights.'],
]

const entries = (f) => [
  { text: f.description || '', src: 'Officer’s description' },
  ...PARTS.map(([k]) => ({ text: f.observations[k] || '', src: `Officer’s note on ${partName(k).toLowerCase()}`, prefix: { tyres: 'tyre', brakes: 'brake', transmission: 'gear' }[k] || k })),
  { text: f.observations.overall || '', src: 'Officer’s overall note' },
  ...PHOTO_SLOTS.filter(([k]) => f.photos[k] && f.captions?.[k]).map(([k, l]) => ({ text: f.captions[k], src: `Officer’s caption, ${l.toLowerCase()}`, prefix: { tyre: 'tyre', engine: 'engine', chassis: 'chassis', suspension: 'suspension' }[k] })),
]
// A line such as "Suspension:" with nothing after it is a prompt, not an observation.
const words = (s) => s.replace(/^[\w ]+:[ \t]*$/gm, '')

/** Changes whenever something the analysis depends on changes. */
export const signature = (f) => {
  const s = JSON.stringify([entries(f).map((e) => words(e.text).trim()), f.accident, f.kms, PHOTO_SLOTS.map(([k]) => f.photos[k]?.length + (f.photos[k]?.slice(-24) || ''))])
  return [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7)
}
export const canAnalyse = (f) => Object.keys(f.photos).length > 0 || entries(f).some((e) => words(e.text).trim())

export function analyse(f) {
  const issues = {}, photos = []
  const add = (k, source) => { (issues[k] ||= { key: k, sources: [] }).sources.includes(source) || issues[k].sources.push(source) }
  PHOTO_SLOTS.filter(([k]) => f.photos[k]).forEach(([k, l]) => {
    const v = f.photos[k], marks = v === 'damage' ? PHOTO_FINDINGS[k].map(([issue, x, y, text]) => ({ issue, x, y, text })) : []
    marks.forEach((m) => add(m.issue, `Photo, ${l.toLowerCase()}`))
    photos.push({ slot: k, kind: v === 'damage' || v === 'sample' ? 'sample' : 'upload', marks, quality: f.quality?.[k] || null })
  })
  const notes = []
  entries(f).forEach((e) => readText(words(e.text), e.prefix).forEach(({ issue, quote }) => { add(issue, e.src); notes.push({ issue, quote, src: e.src }) }))
  if (f.accident === 'Major') add('majorAcc', 'Accident history')

  const all = entries(f).map((e) => (words(e.text).trim() ? `${e.prefix || ''} ${words(e.text)}` : '')).join('\n').toLowerCase()
  const hit = new Set(Object.keys(issues).map((k) => ISSUES[k].area)), suggestions = []
  const suggest = (area, text) => { if (!hit.has(area) && !suggestions.some((s) => s.area === area)) suggestions.push({ area, text }) }
  Object.keys(issues).forEach((k) => LINKED[k] && suggest(...LINKED[k]))
  AREAS.forEach(([area, re, slots, text]) => { if (!re.test(all) && !slots.some((s) => f.photos[s])) suggest(area, text) })
  if (+f.kms > 300000 && !hit.has('Clutch') && !hit.has('Gearbox')) suggest('Clutch and gearbox', `The vehicle has run ${(+f.kms).toLocaleString('en-IN')} km. Test the clutch and gearbox under load.`)
  return { at: Date.now(), sig: signature(f), issues: Object.values(issues), photos, notes, suggestions: suggestions.slice(0, 5) }
}

/** Combines the AI findings with what the officer checked, corrected and rated. */
export function conclude(f) {
  const kept = f.ai.issues.filter((i) => !f.dismissed?.[i.key])
  const risks = kept.map((i) => {
    // High risks get two checks, the rest one, so the list stays short enough to finish on site.
    const d = ISSUES[i.key], checks = d.checks.slice(0, d.level === 'High' ? 2 : 1), res = checks.map((_, n) => f.checks?.[`${i.key}-${n}`])
    const status = res.includes('Problem') ? 'Confirmed' : res.every((r) => r === 'OK') ? 'Limited' : 'To check'
    const limited = status === 'Limited'
    // A vague "engine is poor" adds no cost of its own once a specific fault in that part is known.
    const vague = /^gen/.test(i.key) && kept.some((o) => o !== i && ISSUES[o.key].part === d.part)
    return { ...i, ...d, checks, status, level: limited ? LEVELS[Math.max(0, LEVELS.indexOf(d.level) - 1)] : d.level, rate: limited && d.rate === 'Poor' ? 'Fair' : d.rate, cost: vague ? [0, 0] : limited ? [d.cost[0], d.cost[0]] : d.cost }
  }).sort((a, b) => LEVELS.indexOf(b.level) - LEVELS.indexOf(a.level))
  const suggested = {}
  risks.forEach((r) => { if (r.part && RATINGS.indexOf(r.rate) > RATINGS.indexOf(suggested[r.part])) suggested[r.part] = r.rate })
  const gaps = PARTS.filter(([k]) => suggested[k] && (!f.ratings[k] || RATINGS.indexOf(suggested[k]) > RATINGS.indexOf(f.ratings[k]))).map(([k, label]) => ({ part: k, label, officer: f.ratings[k] || null, ai: suggested[k] }))
  const checks = risks.flatMap((r) => r.checks.map((text, n) => ({ id: `${r.key}-${n}`, text, issue: r.title })))
  return {
    risks, gaps, checks, high: risks.filter((r) => r.level === 'High').length, done: checks.filter((c) => f.checks?.[c.id]).length,
    repair: [0, 1].map((n) => risks.reduce((s, r) => s + r.cost[n], 0)),
    dismissed: f.ai.issues.filter((i) => f.dismissed?.[i.key]).map((i) => ISSUES[i.key].title),
  }
}

/** For the valuation team: what the value would be if the AI's lower ratings were used. */
export function valueInsight(app) {
  const f = app.inspection.form, c = conclude(f), value = app.valuation.result.value
  const ratings = { ...f.ratings, ...Object.fromEntries(c.gaps.map((g) => [g.part, g.ai])) }
  return { ...c, value, aiValue: c.gaps.length ? runValuation({ ...app, inspection: { ...app.inspection, form: { ...f, ratings } } }).value : value }
}

/** Real check of an uploaded photo: is it too dark, too bright or blurred? */
export const photoQuality = (src) => new Promise((resolve) => {
  const img = new Image()
  img.onerror = () => resolve(null)
  img.onload = () => {
    const w = 200, h = Math.max(3, Math.round((img.height / img.width) * w)), c = document.createElement('canvas')
    c.width = w; c.height = h
    const x = c.getContext('2d'); x.drawImage(img, 0, 0, w, h)
    const px = x.getImageData(0, 0, w, h).data, g = new Float32Array(w * h)
    let sum = 0
    for (let i = 0; i < g.length; i++) { g[i] = px[i * 4] * 0.3 + px[i * 4 + 1] * 0.59 + px[i * 4 + 2] * 0.11; sum += g[i] }
    let a = 0, b = 0, n = 0
    for (let r = 1; r < h - 1; r++) for (let q = 1; q < w - 1; q++) { const i = r * w + q, l = 4 * g[i] - g[i - 1] - g[i + 1] - g[i - w] - g[i + w]; a += l; b += l * l; n++ }
    const light = sum / g.length, sharp = b / n - (a / n) ** 2
    resolve(light < 50 ? 'dark' : light > 225 ? 'bright' : sharp < 30 ? 'blurred' : 'clear')
  }
  img.src = src
})
