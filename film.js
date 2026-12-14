// A real-time, localizable short. Images, type and audio follow one 32-second timeline.
const shots = [
  [0, 'vision', 'line1'],
  [5, 'sketch', 'line2'],
  [10, 'tide', 'line3'],
  [14, 'light', 'line4'],
  [17, 'ripple', 'line5'],
  [22, 'aurora', 'hero'],
  [27, 'aurora', 'mark'],
]
export function initFilm({ text, setLabel, reduced }) {
  const $ = (q) => document.querySelector(q)
  const film = $('#film'),
    music = $('#music'),
    sound = $('#sound')
  const toggle = $('#toggle'),
    mute = $('#mute'),
    range = $('#position'),
    caption = $('#caption')
  const stills = shots.map(([, name]) => {
    const image = new Image()
    image.alt = ''
    image.dataset.file = 'assets/images/' + name + '.webp'
    return image
  })
  function load() {
    for (const image of stills) {
      if (image.src) continue
      image.src = image.dataset.file
      $('.reel').append(image)
    }
    if (!music.readyState) music.preload = 'auto'
  }
  $('.watch').addEventListener('pointerenter', load, { once: true })
  $('.watch').addEventListener('focus', load, { once: true })
  let ambient = false,
    playing = false,
    silent = false,
    clock = 0,
    last = 0,
    raf,
    shot = -1
  const updateAudio = () => {
    sound.setAttribute('aria-pressed', ambient)
    const label = $('.sound-text')
    label.dataset.t = ambient ? 'soundOn' : 'soundOff'
    label.textContent = text(label.dataset.t)
    setLabel(mute, silent ? 'soundOn' : 'soundOff')
    mute.querySelector('i').className = silent ? 'muted' : 'vol'
  }
  function syncAudio() {
    music.loop = !film.open
    music.muted = film.open && silent
    music.volume = film.open ? 0.86 : 0.48
    if (document.hidden || !(film.open ? playing : ambient)) music.pause()
    else
      music.play().catch((err) => {
        if (err.name === 'AbortError') return
        ambient = false
        silent = true
        updateAudio()
      })
    updateAudio()
  }
  sound.onclick = () => {
    ambient = !ambient
    syncAudio()
  }
  mute.onclick = () => {
    silent = !silent
    syncAudio()
  }
  function render() {
    const i = shots.reduce((idx, [at], j) => (clock >= at ? j : idx), 0)
    const [start, , key] = shots[i],
      end = shots[i + 1]?.[0] ?? 32
    const age = clock - start,
      remaining = end - clock,
      u = age / (end - start)
    if (shot !== i) {
      shot = i
      if (key === 'mark') {
        const mark = new Image()
        mark.src = 'assets/images/wayv-mark.svg'
        mark.alt = 'WayV'
        caption.replaceChildren(mark)
      } else caption.textContent = text(key)
    }
    const still = reduced()
    stills.forEach((img, j) => {
      const current = j === i,
        under = j === i - 1 && age < 1
      img.style.opacity = current ? (still || !i ? 1 : Math.min(1, age * 1.5)) : under && !still ? 1 : 0
      if (current) {
        const z = i % 2 ? 1.15 - 0.13 * u : 1.02 + 0.125 * u
        img.style.transform = still ? 'none' : 'scale(' + z + ') translateX(' + (u - 0.5) * 1.8 + '%)'
      }
    })
    const alpha = Math.max(0, Math.min(1, age * 1.45, remaining * 1.8))
    caption.style.opacity = still ? 1 : alpha
    caption.style.filter = still ? 'none' : 'blur(' + (1 - alpha) * 9 + 'px)'
    caption.style.transform = still
      ? 'none'
      : 'translateY(' + 18 * (1 - alpha) + 'px) scale(' + (1 + 0.04 * u) + ')'
    range.value = clock
    $('#time').textContent = '0:' + String(Math.floor(clock)).padStart(2, '0')
  }
  function frame(now) {
    if (!playing) return
    clock = Math.min(32, clock + (now - last) / 1000)
    last = now
    if (!music.paused && music.readyState >= 3 && Math.abs(music.currentTime - clock) > 0.25)
      music.currentTime = clock
    render()
    if (clock >= 32) film.close()
    else raf = requestAnimationFrame(frame)
  }
  function play(on) {
    playing = on
    cancelAnimationFrame(raf)
    last = performance.now()
    if (on) raf = requestAnimationFrame(frame)
    toggle.querySelector('i').className = on ? 'pause' : 'play'
    setLabel(toggle, on ? 'pause' : 'play')
    syncAudio()
  }
  range.oninput = () => {
    clock = Number(range.value)
    music.currentTime = clock
    last = performance.now()
    render()
  }
  toggle.onclick = () => play(!playing)
  film.addEventListener('click', (event) => {
    if (event.target.closest('.reel')) toggle.click()
  })
  film.addEventListener('keydown', (e) => {
    if (e.code === 'Space' && e.target.tagName !== 'BUTTON') {
      e.preventDefault()
      toggle.click()
    }
    if (['ArrowLeft', 'ArrowRight'].includes(e.key) && e.target !== range) {
      e.preventDefault()
      range.value = clock + (e.key === 'ArrowRight' ? 3 : -3)
      range.oninput()
    }
  })
  $('.watch').onclick = () => {
    load()
    film.showModal()
    clock = 0
    shot = -1
    music.currentTime = 0
    render()
    play(true)
    toggle.focus()
  }
  film.onclose = () => {
    if (silent) ambient = false
    play(false)
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && film.open) play(false)
    else syncAudio()
  })
}
