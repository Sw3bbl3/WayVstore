import { readPreferences, writePreferences, requestedMotion } from './preferences.js'

const $ = (selector) => document.querySelector(selector)
const all = (selector) => Array.from(document.querySelectorAll(selector))
const root = document.documentElement
const pilot = document.body.dataset.page === 'pilot'
const pilotText = all('[data-en]').map(el => [el, el.textContent])
function renderPilot(code) {
  const english = code === 'en'
  for (const [el, original] of pilotText) {
    const value = english ? el.dataset.en : original
    if (el.textContent !== value) el.textContent = value
  }
  const sum = all('#extras input:checked').reduce((n, box) => n + Number(box.value), 140)
  $('#first').textContent = english ? '$' + sum : sum + ' $'
  const home = $('#dwelling').selectedIndex
  const interval = $('#frequency').selectedIndex
  const extra = all('#extras input:checked').map(box => box.nextElementSibling.textContent.toLowerCase())
  const message = english
    ? 'Hi, how much would it cost to clean my ' + ['apartment','house','condo'][home] + ' in Sherbrooke ' + ['every two weeks','every week','every month'][interval] + '?'
    : 'Bonjour, combien coûterait le ménage de ' + ['mon appartement','ma maison','mon condo'][home] + ' à Sherbrooke ' + ['toutes les deux semaines','chaque semaine','chaque mois'][interval] + '?'
  const additions = !extra.length ? '' : english
    ? ' Could you include the ' + extra.join(' and ') + ' on the first visit only?'
    : ' Pourriez-vous inclure le nettoyage de l’' + extra.join(' et de l’') + ' à la première visite seulement?'
  $('#preview').textContent = message + additions
  const subject = english ? 'WayV Devis - Interview' : 'WayV Devis - Entrevue'
  const body = english
    ? 'Hello, I run a residential cleaning business in Québec and would like to take part in a 10-minute interview in English.'
    : 'Bonjour, je dirige une entreprise d’entretien ménager résidentiel au Québec et je souhaite participer à une entrevue de 10 minutes en français.'
  $('#participateLink').href = 'mailto:wayv@muse.ai?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body)
}
if (pilot) {
  all('#extras input, .selects select').forEach(control => control.onchange = () => renderPilot(locale))
  $('#reset').onclick = () => {
    all('#extras input').forEach(box => { box.checked = box.defaultChecked })
    renderPilot(locale)
  }
  $('#changeExample').onclick = () => {
    for (const field of all('.selects select')) {
      field.selectedIndex = (field.selectedIndex + 1) % field.options.length
    }
    renderPilot(locale)
    $('#sampleForm').scrollIntoView({ block: 'nearest' })
  }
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
    if (e.target === dialog) {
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
  if (pilot && !/^(en|fr)(-|$)/i.test(value)) return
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
    const response = await fetch('/assets/lang/' + code + '.json?v=3')
    if (!response.ok) throw Error('Translation unavailable')
    result = await response.json()
  } catch {
    if (explicit && query) query.placeholder = 'Please try again'
    if (explicit && pilot) {
      const toggle = $('.locale span')
      toggle.textContent = code === 'en' ? 'Retry' : 'Réessayer'
    }
    return
  }
  if (request !== langReq) return
  locale = code
  words = result
  if (explicit) {
    chosenLanguage = code
    saveDisplaySettings()
    const url = new URL(location.href)
    if (pilot || url.searchParams.has('lang')) {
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
    (pilot ? 'WayV ' : 'WayV — ') +
    {
      pilot: code === 'fr' ? 'Devis — Soumissions pour l’entretien ménager' : 'Devis — Residential cleaning estimates',
      home: [words.first, words.last].join(' '),
      vision: words.vision,
      aurora: 'WaveOS Aurora',
      contact: words.contact,
      terms: words.terms,
      privacy: words.privacy,
    }[document.body.dataset.page]
  $('.locale span').textContent = code.split('-')[0].toUpperCase()
  all('[data-t]').forEach((el) => (el.textContent = text(el.dataset.t)))
  all('[data-label]').forEach((el) => setLabel(el, el.dataset.label))
  if (pilot) {
    renderPilot(code)
    const toggle = $('.locale')
    toggle.setAttribute('aria-label', code === 'fr' ? 'Switch to English' : 'Passer au français')
    toggle.querySelector('span').textContent = code === 'fr' ? 'EN' : 'FR'
  }
  if (query) query.placeholder = text('find')
  if (languages?.open) languages.close()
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
  if (pilot) {
    changeLanguage(locale === 'fr' ? 'en' : 'fr', true)
    return
  }
  query.value = ''
  buildList()
  languages.showModal()
  list.querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest', behavior: 'instant' })
  if (matchMedia('(pointer:fine)').matches) query.focus()
}
if (query) query.oninput = () => {
  for (const option of list.children)
    option.hidden = !option.dataset.search.includes(normalize(query.value.trim()))
}
if (query) query.onkeydown = (event) => {
  if (event.key === 'Enter') list.querySelector('button:not([hidden])')?.click()
}
function menu(open) {
  root.classList.toggle('open', open)
  $('.menu').setAttribute('aria-expanded', open)
  setLabel($('.menu'), open ? 'close' : 'menu')
  $('main').inert = $('footer').inert = notice.inert = open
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
if (hero) {
  const product = $('.hardware')
  const concept = $('#concept')
  const picker = $('.palette')
  // Reuse the same OS artwork for the undistorted, enlarged view.
  $('.detail').append($('.desktop').cloneNode(true))
  concept.append(picker.cloneNode(true))
  $('.inspect').onclick = () => concept.showModal()
  product.style.setProperty('--fit', product.offsetWidth / 1586)
  new ResizeObserver(([{ contentRect }]) => {
    product.style.setProperty('--fit', contentRect.width / 1586)
  }).observe(product)
  const swatches = all('button[data-paper]')
  for (const swatch of swatches) {
    swatch.onclick = () => {
      const active = swatch.dataset.paper
      document.body.dataset.wall = active
      for (const option of swatches) {
        option.setAttribute('aria-pressed', option.dataset.paper === active)
      }
    }
  }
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
const flows = all('.studio,.idea-art,.tease,.portrait,.personal')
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
  if (hero) hero.style.setProperty('--depth', depth)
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
// Keep each half of the slogan together, allowing long translations to wrap.
function fitHero() {
  const heading = $('#headline')
  heading.style.fontSize = ''
  const width = heading.clientWidth
  heading.classList.add('measuring')
  const longest = Math.max(...all('#headline span').map((line) => line.offsetWidth))
  const size = parseFloat(getComputedStyle(heading).fontSize)
  heading.classList.remove('measuring')
  if (longest > width) {
    heading.style.fontSize = Math.max(size * 0.68, (width - 1) * size / longest) + 'px'
  }
}
const notice = $('#cookieNotice')
const settings = $('#cookieSettings')
const accept = $('#accept')
const decline = $('#decline')
const initialLanguage = resolveLanguage(new URLSearchParams(location.search).get('lang'))
const internalLinks = all('a[href^="/"]').map((link) => [link, link.getAttribute('href')])
let chosenLanguage = initialLanguage
let motion = requestedMotion()
let reopened = false

// Carry only explicit display choices between our pages if storage is off.
function updateLinks() {
  const saved = readPreferences()
  for (const [link, original] of internalLinks) {
    const url = new URL(original, location.origin)
    if (url.origin !== location.origin || url.pathname.endsWith('.pdf')) continue
    if (chosenLanguage && chosenLanguage !== saved.language) url.searchParams.set('lang', chosenLanguage)
    if (motion !== 'system' && motion !== saved.motion) url.searchParams.set('motion', motion)
    link.setAttribute('href', url.pathname + url.search + url.hash)
  }
}

function saveDisplaySettings() {
  if (readPreferences().accepted) writePreferences(true, locale, motion)
  updateLinks()
}

function showConsent(open, manual = false) {
  const { accepted } = readPreferences()
  if (accepted === undefined) {
    accept.removeAttribute('aria-pressed')
    decline.removeAttribute('aria-pressed')
  } else {
    accept.setAttribute('aria-pressed', accepted)
    decline.setAttribute('aria-pressed', !accepted)
  }
  notice.hidden = !open
  settings.setAttribute('aria-expanded', open)
  if (open && manual) {
    reopened = true
    const current = accepted ? accept : decline
    current.focus({ preventScroll: true })
  } else if (!open) {
    if (reopened) settings.focus({ preventScroll: true })
    reopened = false
  }
}
function chooseConsent(accepted) {
  if (!accepted && readPreferences().accepted) chosenLanguage = locale
  writePreferences(accepted, locale, motion)
  // Retire the two values saved by the previous version. Never use them to infer consent.
  try {
    localStorage.removeItem('wayv.language')
    localStorage.removeItem('wayv.motion')
  } catch {}
  updateLinks()
  showConsent(false)
}
settings.onclick = () => showConsent(true, true)
accept.onclick = () => chooseConsent(true)
decline.onclick = () => chooseConsent(false)
$('#cookieNotice .dismiss').onclick = () => showConsent(false)
notice.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') showConsent(false)
})

function setMotion() {
  reduced = motion === 'system' ? preference.matches : motion === 'reduced'
  root.classList.toggle('reduced', reduced)
  root.classList.toggle('motion-ok', !reduced)
  const button = $('#motion')
  button.dataset.t = reduced ? 'restore' : 'reduce'
  button.textContent = text(button.dataset.t) || 'Enable motion'
  scrollFrame()
}
$('#motion').onclick = () => {
  motion = reduced ? 'full' : 'reduced'
  saveDisplaySettings()
  const url = new URL(location.href)
  if (url.searchParams.has('motion')) {
    url.searchParams.set('motion', motion)
    history.replaceState(null, '', url)
  }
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
  initialLanguage ||
  resolveLanguage(readPreferences().language) ||
  navigator.languages.map(resolveLanguage).find(Boolean) ||
  (pilot ? 'fr' : 'en')
if (pilot) {
  locale = 'fr'
  renderPilot(locale)
}
updateLinks()
changeLanguage(chosen).finally(() => showConsent(readPreferences().accepted === undefined))

// Refresh preferences when a previous document is restored from the browser cache.
window.addEventListener('pageshow', (e) => {
  if (!e.persisted) return
  menu(false)
  const saved = readPreferences()
  showConsent(saved.accepted === undefined)
  if (saved.accepted) {
    motion = requestedMotion()
    setMotion()
    const current = resolveLanguage(saved.language)
    if (current && current !== locale) {
      chosenLanguage = current
      changeLanguage(current)
    }
  }
  updateLinks()
})
