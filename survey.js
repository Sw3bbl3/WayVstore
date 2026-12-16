// Public Supabase key. The visitor role can submit one suggestion and cannot read responses.
const endpoint = 'https://abdkqojsuehsbeykiuok.supabase.co/rest/v1/app_votes'
const publishable = 'sb_publishable_1uqbwreD30TJMhZR0Mg0EA__JX7qnQn'
const section = document.getElementById('feedback')
const form = section.querySelector('form')
const app = form.elements.app
const platform = form.elements.platform
const send = form.querySelector('button[type=submit]')
const result = section.querySelector('.vote-result')
const status = section.querySelector('.vote-status')
const suggestions = [...form.querySelectorAll('[data-app]')]
const lang = () => document.documentElement.lang.slice(0,2)
const text = (en,fr) => lang()==='fr' ? fr : en
const channel = new URLSearchParams(location.search).get('via')
const known = ['github','bluesky','reddit','mastodon','video','social','newsletter']
let pending = false
let previous = ''
let id = ''
function highlight(){
  for(const b of suggestions)b.setAttribute('aria-pressed',String(app.value.trim().toLowerCase()===b.dataset.app.toLowerCase()))
  app.removeAttribute('aria-invalid')
  status.textContent=''
}
for(const b of suggestions)b.addEventListener('click',()=>{app.value=b.dataset.app;highlight()})
app.addEventListener('input',highlight)
form.hidden=false
form.addEventListener('submit', async e=>{
  e.preventDefault()
  if(pending || form.elements.company.value)return
  const name=app.value.normalize('NFC').trim()
  if(!/[\p{L}\p{N}]/u.test(name)||name.length>48||/[\u0000-\u001f@<>{}:\/\\=]|\d{7}|^[+'-]/.test(name)){
    status.textContent=text('Enter just the app name, without links or contact details.','Indiquez seulement le nom de l’application, sans lien ni coordonnées.')
    app.setAttribute('aria-invalid','true')
    app.focus()
    return
  }
  const record={app_name:name,platform:platform.value,locale:['fr','en'].includes(lang())?lang():'other',channel:known.includes(channel)?channel:'direct'}
  const payload=JSON.stringify(record)
  if(previous!==payload){previous=payload;id=crypto.randomUUID()}
  pending=true
  form.querySelector('fieldset').disabled=true
  send.setAttribute('aria-busy','true')
  status.textContent=text('Submitting…','Envoi en cours…')
  const controller=new AbortController()
  const timer=setTimeout(()=>controller.abort(),12000)
  try{
    const res=await fetch(endpoint,{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',headers:{apikey:publishable,'Content-Type':'application/json','Prefer':'return=minimal'},body:JSON.stringify({...record,submission:id}),signal:controller.signal})
    if(res.status!==201 && !(res.status===409 && (await res.json()).code==='23505'))throw Error('No confirmation')
    status.textContent=''
    form.hidden=true
    result.hidden=false
    result.focus()
  }catch{
    status.textContent=text('We couldn’t confirm your answer. Try again or use the email below.','Envoi non confirmé. Réessayez ou utilisez le courriel ci-dessous.')
  }finally{
    clearTimeout(timer);pending=false;form.querySelector('fieldset').disabled=false;send.removeAttribute('aria-busy')
  }
})
