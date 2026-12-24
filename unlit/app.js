const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)]
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = (x, a, b) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
const store = { get: k => { try { return sessionStorage.getItem('unlit-' + k) } catch { return null } }, set: (k, v) => { try { sessionStorage.setItem('unlit-' + k, v) } catch {} } }

/* ---------- facts about a night ---------- */
const WEEK = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const weekday = d => WEEK[(d - 1) % 7]                       // August 1, 2027 is a Sunday
const clock = t => { const [h, m] = t.split(':').map(Number); return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}` }
const long = m => m ? [m >= 60 && `${Math.floor(m / 60)} h`, m % 60 && `${m % 60} min`].filter(Boolean).join(' ') : 'None'
const price = n => n.dark >= 300 ? 240 : n.dark >= 120 ? 210 : 180
const waning = n => n.d >= 17 && n.d < 31
const text = n => {
  if (n.d === 1) return 'No Moon all night, and you wake up to a partial solar eclipse on Monday morning.'
  if (n.lit <= 1) return 'No Moon all night. The Milky Way is as clear as it gets.'
  if (n.d === 12) return `Best night for the Perseid meteors. The Moon sets at ${clock(n.moonset)}, so the show is after that.`
  if (n.d === 16 || n.d === 17) return 'Full Moon. Few stars, but bright enough to walk the hill without a torch.'
  if (n.dark === 0) return 'The Moon is up all night. Look at its craters through the telescope.'
  if (waning(n)) return n.dark > 340 ? 'Dark nearly all night, with a thin Moon just before dawn.' : `Dark until the Moon rises at ${clock(n.moonrise)}. Look up before bed.`
  return n.dark >= 360 ? 'A thin Moon after sunset, then dark until dawn.' : `The Moon sets at ${clock(n.moonset)}. After that it is fully dark.`
}

/* ---------- menu ---------- */
$('#menu').onclick = e => { const on = document.documentElement.classList.toggle('open'); e.currentTarget.setAttribute('aria-expanded', on); e.currentTarget.textContent = on ? 'Close' : 'Menu' }
addEventListener('keydown', e => { if (e.key === 'Escape' && document.documentElement.classList.contains('open')) { $('#menu').click(); $('#menu').focus() } })

/* ---------- opening scene ---------- */
const hero = $('#hero')
if (hero) {
  const input = $('#city'), stage = $('.stage'), scene = $('.scene'), air = $('.air'), dome = $('.dome'), say = $('.say'), dimmer = $('.dimmer'), above = $('.above'), shade = $('.shade')
  const glow = $('.glow'), sky = $('.sky'), stars = $('.stars'), city = $$('.city')
  let goal = +input.value / 100, now = goal, busy = false, name = ''
  if (calm) hero.after(above)                                // no camera move: the text simply follows the picture
  let last = 0
  const draw = (time = 0) => {
    busy = false
    const dt = Math.min(100, time - last || 16); last = time
    now += (goal - now) * (calm ? 1 : 1 - Math.exp(-dt / 95)); if (Math.abs(goal - now) < .002) now = goal
    const vh = stage.clientHeight, w = scene.clientWidth, p = calm ? 0 : clamp(-hero.getBoundingClientRect().top / (hero.clientHeight - vh || 1))
    const lit = Math.min(now, 1 - ease(p, 0, .32))            // scrolling switches the city off too
    sky.style.opacity = (1 - lit) ** 1.4; stars.style.opacity = lit; glow.style.opacity = lit ** 1.15
    city.forEach((el, i) => el.style.opacity = ease(lit, .1 + i * .15 - .05, .1 + i * .15 + .05))   // one district after another
    const tilt = ease(p, .12, .8), up = .23 * w + w / 1.6 - vh // enough to bring the top of the sky photo to the top of the screen
    air.style.transform = `translate3d(0,${tilt * up}px,0)`; dome.style.transform = `translate3d(0,${tilt * Math.max(up * 1.7, vh * .95)}px,0)`
    const gone = 1 - ease(p, .04, .3)
    for (const el of [say, dimmer, shade]) el.style.opacity = gone
    dimmer.style.visibility = gone < .05 ? 'hidden' : ''
    if (!calm) { const a = ease(p, .58, .82); above.style.opacity = a; above.style.transform = `translate3d(0,${(1 - a) * 40}px,0)` }
    const v = +input.value; input.style.setProperty('--v', `calc(22px + (100% - 44px) * ${v / 100})`); input.style.setProperty('--knob', v < 4 ? 'var(--ink)' : 'var(--lamp)')
    const s = v < 4 ? 'Off' : v > 96 ? 'On' : 'Dimming'
    if (s !== name) { name = s; $('#cityState').textContent = s; input.setAttribute('aria-valuetext', s) }
    if (now !== goal) wake()
  }
  const wake = () => { if (!busy) { busy = true; requestAnimationFrame(draw) } }
  input.addEventListener('input', () => { goal = +input.value / 100; clearTimeout(hint); wake() })
  addEventListener('scroll', wake, { passive: true }); addEventListener('resize', wake)
  // a short dip shows that the lamp can be dragged
  const hint = setTimeout(() => { if (!calm && scrollY < 40 && goal === 1) { goal = .8; wake(); setTimeout(() => { if (+input.value === 100) { goal = 1; wake() } }, 700) } }, 1800)
  draw()
}

/* ---------- rows that move sideways ---------- */
$$('.row').forEach(row => {
  let x = 0, from = 0, down = false, moved = false
  row.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || e.button) return; down = true; moved = false; x = e.clientX; from = row.scrollLeft })
  addEventListener('pointermove', e => { if (!down) return; if (Math.abs(e.clientX - x) > 5) { moved = true; row.classList.add('drag') } if (moved) row.scrollLeft = from - (e.clientX - x) })
  addEventListener('pointerup', () => { if (!down) return; down = false; row.classList.remove('drag') })
  row.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false } }, true)
  row.addEventListener('dragstart', e => e.preventDefault())
  const [prev, next] = $$(`[data-for="${row.id}"] button`); if (!prev) return
  const edge = () => { prev.disabled = row.scrollLeft < 4; next.disabled = row.scrollLeft > row.scrollWidth - row.clientWidth - 4 }
  prev.onclick = () => row.scrollBy({ left: -row.clientWidth * .7, behavior: calm ? 'auto' : 'smooth' }); next.onclick = () => row.scrollBy({ left: row.clientWidth * .7, behavior: calm ? 'auto' : 'smooth' })
  row.addEventListener('scroll', edge, { passive: true }); addEventListener('resize', edge); addEventListener('load', edge); setTimeout(edge)
})

/* ---------- view from bed: one night in each pane ---------- */
const room = $('#room')
if (room) {
  // corners in % of the photo, then where the Moon and the label sit, then which part of the sky shows
  const PANES = [
    { at: [[0, 43.5], [0, 34], [10.6, 0], [29.3, 0], [41.4, 44.6]], moon: [21, 15], tag: [21, 27], sky: ['0%', '45%'] },
    { at: [[41.4, 44.6], [29.3, 0], [57.5, 0]], moon: [43, 13.5], tag: [42.6, 23], sky: ['30%', '20%'] },
    { at: [[41.4, 44.6], [57.5, 0], [66.9, 0], [76.7, 47.5]], moon: [61.4, 16.5], tag: [61.2, 28.5], sky: ['62%', '65%'] },
    { at: [[76.7, 47.5], [66.9, 0], [95.3, 0]], moon: [81, 13.5], tag: [80.4, 23], sky: ['80%', '15%'] },
    { at: [[76.7, 47.5], [95.3, 0], [100, 0], [100, 45.4]], moon: [94.4, 23], tag: [94, 33.5], sky: ['100%', '60%'] }]
  let day = 0
  const make = (html, before) => { const t = document.createElement('template'); t.innerHTML = html; const el = t.content.firstChild; before ? room.insertBefore(el, $('.frame', room)) : room.append(el); return el }
  make('<div style="position:absolute;inset:0;background:#04050b"></div>', true)
  PANES.forEach((p, i) => {
    p.el = make(`<button type="button" class="pane" tabindex="-1" style="clip-path:polygon(${p.at.map(a => a.join('% ') + '%').join(',')});--mx:${p.moon[0]}%;--my:${p.moon[1]}%;--sx:${p.sky[0]};--sy:${p.sky[1]}"><i class="st"></i><i class="bl"></i><i class="hz"></i><img alt="" draggable="false"></button>`, true)
    p.label = make(`<div class="tag" aria-hidden="true" style="left:${p.tag[0]}%;top:${p.tag[1]}%"></div>`)
    p.el.onclick = () => choose(p.day)
  })
  const row = $('#moons')
  row.innerHTML = NIGHTS.map(n => `<button type="button" class="moon" aria-pressed="false" data-d="${n.d}"><img src="img/m${n.d}.webp" alt="" width="104" height="104" loading="lazy"><b>August ${n.d}</b><span>${n.dark ? long(n.dark) + ' dark' : 'Moon all night'}</span></button>`).join('')
  row.addEventListener('click', e => { const b = e.target.closest('.moon'); if (b) choose(+b.dataset.d) })
  function choose(d, first) {
    day = d; const start = clamp(d - 2, 1, 27)
    PANES.forEach((p, i) => {
      const n = NIGHTS[start + i - 1], k = n.lit / 100; p.day = n.d
      $('.st', p.el).style.opacity = 1 - .88 * k; $('.bl', p.el).style.opacity = k * .92; $('.hz', p.el).style.opacity = k ** 1.5
      const im = $('img', p.el); im.src = `img/m${n.d}.webp`; im.style.opacity = n.lit < 2 ? .35 : 1
      p.el.setAttribute('aria-label', `August ${n.d}`); p.label.textContent = `August ${n.d}`; p.label.classList.toggle('on', n.d === d)
    })
    const n = NIGHTS[d - 1]; $('.frame', room).style.filter = `brightness(${.62 + 1.05 * n.lit / 100})`   // moonlight fills the room
    $('#pickDate').textContent = `${weekday(d)}, August ${d}`; $('#pickText').textContent = text(n); $('#pickGo').href = `nights.html#aug-${d}`
    $$('.moon', row).forEach(b => b.setAttribute('aria-pressed', +b.dataset.d === d)); store.set('day', d)
    const b = row.children[d - 1]; row.scrollTo({ left: b.offsetLeft - row.offsetLeft - (row.clientWidth - b.clientWidth) / 2, behavior: calm || first ? 'auto' : 'smooth' })
  }
  choose(+store.get('day') || 6, true)
}

/* ---------- hour by hour ---------- */
const hours = $('#hours')
if (hours) {
  const imgs = $$('.pic img', hours), btns = $$('#hourList button'), show = i => { imgs.forEach((m, j) => m.classList.toggle('on', i === j)); btns.forEach((b, j) => b.setAttribute('aria-pressed', i === j)) }
  imgs.forEach(m => m.loading = 'eager'); btns.forEach((b, i) => { b.onclick = b.onfocus = () => show(i); b.onpointerenter = e => e.pointerType === 'mouse' && show(i) }); show(2)
}

/* ---------- wide photos drift a little ---------- */
const drift = $$('[data-drift]')
if (drift.length && !calm) { const move = () => drift.forEach(m => { const r = m.parentElement.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) m.style.transform = `translate3d(0,${(r.top + r.height / 2 - innerHeight / 2) / innerHeight * -.075 * r.height}px,0)` }); addEventListener('scroll', move, { passive: true }); move() }

/* ---------- calendar and booking ---------- */
const form = $('#book')
if (form) {
  const cal = $('#cal'), field = id => $('#' + id), short = m => m ? (m / 60 < 1 ? `${m} min` : `${(Math.round(m / 30) / 2).toString().replace('.5', '½')} h`) : 'Moon'
  cal.insertAdjacentHTML('beforeend', NIGHTS.map(n => `<div class="day"><input type="radio" name="day" id="d${n.d}" value="${n.d}"><label for="d${n.d}"><img src="img/m${n.d}.webp" alt="" width="60" height="60"><b><span class="vh">August </span>${n.d}</b><small>${short(n.dark)}</small></label></div>`).join(''))
  const picked = () => +$('[name=day]:checked').value
  const stay = () => { const d = picked(), k = +field('stay').value, list = NIGHTS.slice(d - 1, d - 1 + k); return { d, k, sum: list.reduce((s, n) => s + price(n), 0) } }
  const update = () => {
    const d = picked(), n = NIGHTS[d - 1], left = 32 - d
    ;[...field('stay').options].forEach((o, i) => o.disabled = i + 1 > left); if (+field('stay').value > left) field('stay').value = left
    field('sDate').textContent = `${weekday(d)}, August ${d}`; field('sText').textContent = text(n); field('sDark').textContent = long(n.dark); field('sLit').textContent = `${n.lit}%`
    const rise = waning(n); field('sMoonL').textContent = rise ? 'Moonrise' : 'Moonset'; field('sMoon').textContent = clock(rise ? n.moonrise : n.moonset)
    const s = stay(); field('sPrice').textContent = `€${price(n)}`; field('send').textContent = s.k > 1 ? `Book ${s.k} nights for €${s.sum}` : `Book this night for €${s.sum}`; store.set('day', d)
  }
  const fromHash = () => +(location.hash.match(/^#aug-(\d+)$/) || [])[1]
  const start = d => { field('d' + (d >= 1 && d <= 31 ? d : 2)).checked = true; update() }
  start(fromHash() || +store.get('day')); addEventListener('hashchange', () => fromHash() && start(fromHash()))
  form.addEventListener('change', update)
  const check = (id, ok, msg) => { field(id + 'Err').textContent = ok ? '' : msg; field(id).setAttribute('aria-invalid', !ok); return ok }
  form.addEventListener('submit', e => {
    e.preventDefault()
    const a = check('name', field('name').value.trim(), 'Add your name'), b = check('email', /^\S+@\S+\.\S+$/.test(field('email').value.trim()), 'Add an email like anna@example.com')
    if (!a || !b) return field(a ? 'email' : 'name').focus()
    const s = stay(), g = field('guests').value
    field('doneText').textContent = `${weekday(s.d)}, August ${s.d}, ${s.k} ${s.k > 1 ? 'nights' : 'night'}, ${g} ${g > 1 ? 'guests' : 'guest'}, €${s.sum}. Unlit is a concept site, so nothing was sent or booked.`
    field('slip').hidden = true; field('done').hidden = false; field('done').focus()
  })
  field('again').onclick = () => { field('done').hidden = true; field('slip').hidden = false; field('stay').focus() }
}
