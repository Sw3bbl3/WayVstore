import { initFilm } from './film.js'

const $ = (selector) => document.querySelector(selector)
const all = (selector) => Array.from(document.querySelectorAll(selector))
const root = document.documentElement
const get = (key) => {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}
const save = (key, value) => {
  try {
    localStorage.setItem(key, value)
  } catch {}
}
const preference = matchMedia('(prefers-reduced-motion: reduce)')
let reduced = preference.matches
const localeNames = {
  en: 'English',
  fr: 'Français (Canada)',
  es: 'Español',
  de: 'Deutsch',
  it: 'Italiano',
  pt: 'Português (Brasil)',
  nl: 'Nederlands',
  ar: 'العربية',
  bn: 'বাংলা',
  bg: 'Български',
  cs: 'Čeština',
  da: 'Dansk',
  el: 'Ελληνικά',
  fa: 'فارسی',
  fi: 'Suomi',
  fil: 'Filipino',
  he: 'עברית',
  hi: 'हिन्दी',
  hu: 'Magyar',
  id: 'Bahasa Indonesia',
  ja: '日本語',
  ko: '한국어',
  ms: 'Bahasa Melayu',
  nb: 'Norsk',
  pl: 'Polski',
  ro: 'Română',
  ru: 'Русский',
  sv: 'Svenska',
  sw: 'Kiswahili',
  ta: 'தமிழ்',
  th: 'ไทย',
  tr: 'Türkçe',
  uk: 'Українська',
  ur: 'اردو',
  vi: 'Tiếng Việt',
  'zh-Hans': '简体中文',
  'zh-Hant': '繁體中文',
  mr: 'मराठी',
  te: 'తెలుగు',
  gu: 'ગુજરાતી',
  ml: 'മലയാളം',
  kn: 'ಕನ್ನಡ',
  pa: 'ਪੰਜਾਬੀ',
  ne: 'नेपाली',
  si: 'සිංහල',
  km: 'ខ្មែរ',
  lo: 'ລາວ',
  my: 'မြန်မာ',
  mn: 'Монгол',
  ca: 'Català',
  eu: 'Euskara',
  gl: 'Galego',
  is: 'Íslenska',
  ga: 'Gaeilge',
  cy: 'Cymraeg',
  sk: 'Slovenčina',
  sl: 'Slovenščina',
  et: 'Eesti',
  lv: 'Latviešu',
  lt: 'Lietuvių',
  hr: 'Hrvatski',
  sr: 'Српски',
  az: 'Azərbaycanca',
  kk: 'Қазақша',
  uz: 'O‘zbekcha',
  ka: 'ქართული',
  hy: 'Հայերեն',
  sq: 'Shqip',
  mk: 'Македонски',
  af: 'Afrikaans',
  zu: 'IsiZulu',
  am: 'አማርኛ',
  yo: 'Yorùbá',
}
let locale = 'en'
let words = {}
const labels = new Map()
const text = (key) => words[key] || labels.get(key) || ''
const setLabel = (button, key) => {
  button.dataset.label = key
  button.setAttribute('aria-label', text(key))
}
all('[data-t]').forEach((el) => labels.set(el.dataset.t, el.textContent))
all('[data-label]').forEach((el) => labels.set(el.dataset.label, el.getAttribute('aria-label')))
const dialogs = all('dialog')
dialogs.forEach((dialog) => {
  dialog.querySelector('.close').onclick = () => dialog.close()
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog && dialog.id !== 'film') {
      const rect = dialog.getBoundingClientRect()
      if (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      )
        dialog.close()
    }
  })
})
$('#creditsBtn').onclick = () => $('#credits').showModal()

// Keep each language a small, independent static resource. No third-party requests on page load.
function resolveLanguage(value) {
  if (!value) return
  if (/^zh/i.test(value)) return /Hant|TW|HK|MO/i.test(value) ? 'zh-Hant' : 'zh-Hans'
  const code = value.split('-')[0].toLowerCase()
  if (code === 'no') return 'nb'
  if (Object.hasOwn(localeNames, code)) return code
}
const languages = $('#languages')
const list = $('#langList')
const query = $('#query')
const normalize = (value) => value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
let langReq = 0
async function changeLanguage(code, explicit = false) {
  const request = ++langReq
  let result
  try {
    const response = await fetch('/assets/lang/' + code + '.json')
    if (!response.ok) throw Error('Translation unavailable')
    result = await response.json()
  } catch {
    if (explicit) query.placeholder = 'Please try again'
    return
  }
  if (request !== langReq) return
  locale = code
  words = result
  if (explicit) {
    save('wayv.language', code)
    const url = new URL(location.href)
    if (url.searchParams.has('lang')) {
      url.searchParams.set('lang', code)
      history.replaceState(null, '', url)
    }
  }
  root.classList.toggle(
    'complex-script',
    /^(mr|te|gu|ml|kn|pa|ne|si|km|lo|my|hi|bn|ta|th|am|ur|fa|ar)$/.test(code),
  )
  root.lang = code === 'fr' ? 'fr-CA' : code === 'pt' ? 'pt-BR' : code
  root.dir = ['ar', 'fa', 'he', 'ur'].includes(code) ? 'rtl' : 'ltr'
  document.title =
    'WayV — ' +
    {
      home: words.hero,
      vision: words.vision,
      aurora: 'WaveOS Aurora',
      contact: words.contact,
      terms: words.terms,
      privacy: words.privacy,
    }[document.body.dataset.page]
  $('.locale span').textContent = code.split('-')[0].toUpperCase()
  all('[data-t]').forEach((el) => (el.textContent = text(el.dataset.t)))
  all('[data-label]').forEach((el) => setLabel(el, el.dataset.label))
  query.placeholder = text('find')
  if (languages.open) languages.close()
  resize()
}
function buildList() {
  const name = (lang) =>
    typeof Intl.DisplayNames === 'function' ? new Intl.DisplayNames([lang], { type: 'language' }) : null
  const en = name('en'),
    local = name(locale)
  list.replaceChildren()
  for (const [code, native] of Object.entries(localeNames).sort((a, b) =>
    a[1].localeCompare(b[1], locale),
  )) {
    const button = document.createElement('button')
    button.className = 'lang'
    button.textContent = native
    button.lang = code
    button.dir = 'auto'
    button.dataset.search = normalize([code, native, en?.of(code), local?.of(code)].join(' '))
    button.setAttribute('aria-pressed', code === locale)
    if (code === locale) {
      const check = document.createElement('i')
      check.className = 'check'
      button.append(check)
    }
    button.onclick = () => changeLanguage(code, true)
    list.append(button)
  }
}
$('.locale').onclick = () => {
  menu(false)
  query.value = ''
  buildList()
  languages.showModal()
  list.querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest', behavior: 'instant' })
  if (matchMedia('(pointer:fine)').matches) query.focus()
}
query.oninput = () => {
  for (const option of list.children)
    option.hidden = !option.dataset.search.includes(normalize(query.value.trim()))
}
query.onkeydown = (event) => {
  if (event.key === 'Enter') list.querySelector('button:not([hidden])')?.click()
}
function menu(open) {
  root.classList.toggle('open', open)
  $('.menu').setAttribute('aria-expanded', open)
  setLabel($('.menu'), open ? 'close' : 'menu')
  $('main').inert = $('footer').inert = open
}
$('.menu').onclick = () => menu(!root.classList.contains('open'))
all('header a').forEach((a) => a.addEventListener('click', () => menu(false)))
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && root.classList.contains('open')) {
    menu(false)
    $('.menu').focus()
  }
})
document.addEventListener('click', (e) => {
  if (root.classList.contains('open') && !e.target.closest('header')) menu(false)
})
const hero = $('#home'),
  header = $('header')
const scenes = all('.scene')
let scene = 0
function landscape(delta) {
  scene = (scene + scenes.length + delta) % scenes.length
  scenes.forEach((el, i) => el.classList.toggle('active', scene === i))
  $('.index span').textContent = String(scene + 1).padStart(2, '0')
  $('.index b').style.setProperty('--position', 100 * scene + '%')
}
if (hero) {
  $('#prev').onclick = () => landscape(-1)
  $('#next').onclick = () => landscape(1)
  let swipe
  hero.addEventListener(
    'touchstart',
    (e) => {
      swipe =
        e.touches.length === 1 && !e.target.closest('a,button') && e.touches[0].clientX > 24
          ? e.touches[0]
          : null
    },
    { passive: true },
  )
  hero.addEventListener('touchend', (e) => {
    if (!swipe) return
    const dx = e.changedTouches[0].clientX - swipe.clientX
    if (Math.abs(dx) > 55 && Math.abs(dx) > 2 * Math.abs(e.changedTouches[0].clientY - swipe.clientY))
      landscape(dx > 0 ? -1 : 1)
    swipe = null
  })
}
if ($('.screen')) $('.screen').onclick = () => $('#view').showModal()
all('[data-theme]').forEach(
  (button) =>
    (button.onclick = () => {
      document.body.classList.toggle('night', button.dataset.theme === 'dark')
      $('.screen').classList.toggle('dark', button.dataset.theme === 'dark')
      all('[data-theme]').forEach((el) =>
        el.setAttribute('aria-pressed', el.dataset.theme === button.dataset.theme),
      )
    }),
)
let copyTimer
if ($('.mail button'))
  $('.mail button').onclick = async () => {
    const email = $('.mail a').textContent
    try {
      await navigator.clipboard.writeText(email)
      $('.mail i.copyIcon')?.classList.replace('copyIcon', 'check')
      $('.mail span').textContent = text('copied')
      clearTimeout(copyTimer)
      copyTimer = setTimeout(() => {
        $('.mail i.check')?.classList.replace('check', 'copyIcon')
        $('.mail span').textContent = ''
      }, 2300)
    } catch {
      const range = document.createRange()
      range.selectNodeContents($('.mail a'))
      getSelection().removeAllRanges()
      getSelection().addRange(range)
    }
  }

if ($('#crystal'))
  import('/assets/crystal.min.js').then(({ initCrystal }) => initCrystal($('#crystal'))).catch(() => {})
const reveal = new IntersectionObserver(
  (entries) => {
    for (const entry of entries)
      if (entry.isIntersecting) {
        entry.target.parentElement.classList.add('inview')
        reveal.unobserve(entry.target)
      }
  },
  { rootMargin: '0px 0px -7% 0px' },
)
all('.copy').forEach((el) => reveal.observe(el))
const flows = all('.still,.idea-art,.tease,.portrait,.personal')
const stage = $('.stage'),
  story = $('#story'),
  storyText = $('.words p')
let pending = false
const clamp = (x) => Math.max(0, Math.min(1, x))
function scrollFrame() {
  pending = false
  const y = scrollY,
    h = innerHeight
  const depth = reduced || !hero ? 0 : clamp(y / hero.offsetHeight)
  const boxes = flows.map((el) => el.getBoundingClientRect())
  const progress = reduced || !stage ? 1 : clamp((h - stage.getBoundingClientRect().top) / (h * 0.68))
  const storyProgress =
    story && !reduced
      ? clamp((h * 0.65 - story.getBoundingClientRect().top) / (story.offsetHeight - h * 0.06))
      : 1
  header.classList.toggle('pinned', y > 40)
  if (hero && depth < 1) {
    hero.style.setProperty('--drift', -depth * 60 + 'px')
    hero.style.setProperty('--alpha', 1 - clamp(depth * 1.9))
  }
  flows.forEach((el, i) => {
    const b = boxes[i]
    if (reduced || (b.top < h && b.bottom > 0))
      el.style.setProperty(
        '--flow',
        reduced ? '0%' : (clamp((h - b.top) / (b.height + h)) - 0.5) * 17 + '%',
      )
  })
  if (storyText) storyText.style.setProperty('--read', storyProgress * 140 - 15 + '%')
  if (!stage) return
  stage.style.setProperty('--angle', (1 - progress) ** 2 * 21 + 'deg')
  stage.style.setProperty('--distance', 1 - (1 - progress) ** 2 * 0.18)
}
function resize() {
  if (innerWidth > 900 && root.classList.contains('open')) menu(false)
  const nav = $('#links')
  header.classList.remove('compact')
  if (
    innerWidth > 900 &&
    nav.offsetWidth + Math.max($('.actions').offsetWidth, $('.brand').offsetWidth) * 2 + innerWidth * 0.12 >
      innerWidth
  )
    header.classList.add('compact')
  if (hero) fitHero()
  scrollFrame()
}
// Preserve the one-line lockup where possible, with two lines for longer scripts.
function fitHero() {
  const heading = $('h1')
  heading.style.fontSize = ''
  heading.style.width = 'max-content'
  heading.style.maxWidth = 'none'
  const width = heading.getBoundingClientRect().width
  const ratio = (innerWidth * (innerWidth < 700 ? 0.89 : 0.82)) / width
  const size = parseFloat(getComputedStyle(heading).fontSize)
  heading.style.width = ''
  heading.style.maxWidth = ''
  if (ratio < 1) heading.style.fontSize = Math.max(size * 0.68, Math.floor(size * ratio)) + 'px'
  const block = $('.hero-text')
  if (block.offsetHeight > hero.offsetHeight - 176) {
    heading.style.fontSize = Math.max(24, Math.min(size * 0.68, innerHeight * 0.06)) + 'px'
  }
}
function setMotion() {
  const saved = get('wayv.motion')
  reduced = saved ? saved === 'reduced' : preference.matches
  root.classList.toggle('reduced', reduced)
  root.classList.toggle('motion-ok', !reduced)
  const button = $('#motion')
  button.dataset.t = reduced ? 'restore' : 'reduce'
  button.textContent = text(button.dataset.t) || 'Enable motion'
  scrollFrame()
}
$('#motion').onclick = () => {
  save('wayv.motion', reduced ? 'full' : 'reduced')
  setMotion()
}
preference.addEventListener('change', setMotion)
window.addEventListener('resize', resize)
window.addEventListener(
  'scroll',
  () => {
    if (!pending) requestAnimationFrame(scrollFrame)
    pending = true
  },
  { passive: true },
)
setMotion()
document.fonts.ready.then(resize)
const chosen =
  resolveLanguage(new URLSearchParams(location.search).get('lang')) ||
  resolveLanguage(get('wayv.language')) ||
  navigator.languages.map(resolveLanguage).find(Boolean) ||
  'en'
changeLanguage(chosen)
if (hero) initFilm({ text, setLabel, reduced: () => reduced })

// Refresh preferences when a previous document is restored from the browser cache.
window.addEventListener('pageshow', (e) => {
  if (!e.persisted) return
  menu(false)
  setMotion()
  const current = resolveLanguage(get('wayv.language'))
  if (current && current !== locale) changeLanguage(current)
})
