import {campaign,countLoad} from '/campaign.js'
const tasks = {
 'Everyday': [
 ['Get back to a page','Bookmark a public article. Close the browser, reopen it and find the same paragraph.'],
 ['Find a download','Save a sample PDF, rename it, then find it by searching for part of its name.'],
 ['Check audio and video','In your usual call app, test the camera preview, microphone meter and headset output.'],
 ['Work without a connection','Open a local copy of a document while offline. Edit it and make sure the changes survive reopening.'],
 ['Use a real accessory','Connect a spare mouse, monitor or printer and try the feature you use most.']
 ],
 'Development': [
 ['Open your editor','Create a scratch project, trigger completion and use your usual keyboard shortcuts.'],
 ['Build from the terminal','Compile a small example with your usual tools. Fix one error and run it again.'],
 ['Run a local service','Start a local preview, open it in your browser and confirm a saved change appears.'],
 ['Review a change','In a disposable offline repository, edit two files and inspect the differences with your preferred tool.'],
 ['Resume after a break','Save the files and close your tools. Reopen the project and run the same test without rebuilding your setup.']
 ],
 'Office': [
 ['Round-trip a document','Open a sample document with a table, edit a cell and reopen the exported copy on your usual desktop.'],
 ['Check the numbers','Recalculate a sample spreadsheet with dates and one lookup formula. Compare the totals with the original.'],
 ['Share a single window','In a private test meeting, confirm only the selected window is visible to the audience.'],
 ['Check a printout','Export a one-page invoice using fictional data. Inspect margins, fonts and page breaks in print preview.'],
 ['Hand off a file','Copy a sample folder to a spare drive. Confirm the folder names and files open on both systems.']
 ],
 'Creative': [
 ['Open an existing project','Use a duplicate project with sample assets. Check the fonts, layers and linked media.'],
 ['Try a shortcut','Use a familiar key combination or tablet gesture to make a precise change, then undo it.'],
 ['Check colour and sound','Preview a reference image or short clip on your usual display or headphones. Compare it with the original.'],
 ['Export a sample','Render a small section in your delivery format and check the result in another viewer.'],
 ['Reopen your work','Save a copy and reopen it. Confirm your edits, linked assets and effects are still there.']
 ]
}
const el=id=>document.getElementById(id)
let active='Everyday'
const results=Object.fromEntries(Object.keys(tasks).map(k=>[k,Array(5).fill('')]))
function tag(name,content){const node=document.createElement(name);node.textContent=content;return node}
function display(){
 const list=tasks[active], states=results[active]
 const passed=states.filter(s=>s==='pass').length, blocked=states.filter(s=>s==='block').length
 const left=states.indexOf(''), issue=states.indexOf('block')
 el('label').textContent=active+' checklist'
 el('score').textContent=(passed+blocked)+' of 5 tested'
 el('counts').textContent=passed+' worked · '+blocked+' blocked · '+(5-passed-blocked)+' untested'
 el('next').textContent=blocked?'Resolve this first — '+list[issue][0]+'. Retest it before you switch.':left>=0?'Try next — '+list[left][0]+'.':'All five worked in your test. Check any other essential tools before you switch.'
 el('progress').replaceChildren(...states.map(s=>{const i=tag('i','');i.className=s;return i}))
 Array.from(el('steps').children).forEach((row,i)=>row.querySelectorAll('button').forEach(b=>{
  const selected=states[i]===b.className
  b.setAttribute('aria-pressed',String(selected))
  b.textContent=(selected?'✓ ':'')+(b.className==='pass'?'Worked':'Blocked')
 }))
}
function render(){
 for(const btn of el('workflows').children)btn.setAttribute('aria-pressed',String(btn.textContent===active))
 el('steps').replaceChildren(...tasks[active].map(([title,detail],i)=>{
  const row=tag('div',''), copy=tag('div',''), buttons=tag('div','')
  row.className='step'
  copy.append(tag('h3',title),tag('p',detail))
  buttons.setAttribute('role','group');buttons.setAttribute('aria-label',title)
  for(const state of ['pass','block']){
   const button=tag('button','')
   button.className=state
   button.onclick=()=>{const r=results[active];r[i]=r[i]===state?'':state;display()}
   buttons.append(button)
  }
  row.append(copy,buttons);return row
 }))
 display()
}
for(const workflow of Object.keys(tasks)){
 const b=tag('button',workflow);b.onclick=()=>{active=workflow;render()};el('workflows').append(b)
}
el('download').onclick=()=>{
 const lines=['WayV Switch Check · '+active,el('counts').textContent,'']
 tasks[active].forEach(([title,detail],i)=>{
  const outcome={'pass':'Worked','block':'Blocked','':'Untested'}[results[active][i]]
  lines.push('['+outcome+'] '+title,detail,'')
 })
 lines.push(el('next').textContent,'','Personal checklist only. No OS compatibility guarantee.','https://wayvstore.com/switch-check/')
 const a=tag('a','');a.download='WayV-'+active+'-checklist.txt'
 a.href=URL.createObjectURL(new Blob([lines.join('\n')],{type:'text/plain;charset=utf-8'}))
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
if(new URLSearchParams(location.search).get('work')==='dev')active='Development'
for(const id of ['learn','feedback'])el(id).href='/?lang=en&via='+campaign+'&from=check#feedback'
render()
countLoad()
