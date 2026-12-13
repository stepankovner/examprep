import {courses,topics,items,bank,shuffle,history,select,merge,numeric,correct,encode,decode,day} from './engine.mjs'
import {drawing} from './drawing.mjs'
import {qr} from './qr.mjs'
const $=s=>document.querySelector(s), main=$('main'), modal=$('dialog')
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const math=s=>esc(s).replace(/([Rr])([ₓᵧ]+)|(D|m|σ|S)([ₓᵧᵤ])/g,(_,r,rr,d,dd)=>(r||d)+'<sub>'+(rr||dd).replaceAll('ₓ','X').replaceAll('ᵧ','Y').replaceAll('ᵤ','U')+'</sub>')
const btn=(a,s,cl='',arg='')=>`<button data-a="${a}" data-v="${arg}" class="${cl}">${s}</button>`
const icon=(d)=>`<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`
const next=icon('M5 12h14m-6-6 6 6-6 6'), arrow=icon('M9 6l6 6-6 6')
const nav=[['home','Занятия','M3 4h6q3 0 3 3 0-3 3-3h6v15h-6q-3 0-3 2 0-2-3-2H3zM12 7v14'],['stats','Прогресс','M4 20V12M12 20V4M20 20V8'],['sync','Синхронизация','M21 9a9 9 0 0 0-15-4L3 8m0-5v5h5M3 15a9 9 0 0 0 15 4l3-3m0 5v-5h-5']]
const modes={test:'Тест',recall:'Карточки',oral:'Устный ответ',exam:'Пробный экзамен',review:'Повторение',errors:'Работа над ошибками'}
const steps=['Самостоятельно','Ошибка в выборе способа','Способ верный, проверь результат','Ошибка в ответе','С подсказкой или неуверенно']
const actual=['Не получилось','С подсказкой или угадал','Самостоятельно']
const key='ep-v1-'
const warn=()=>$('#warning').textContent='Браузер не сохраняет данные. Скачай копию прогресса перед выходом.'
function read(k,def){try{return JSON.parse(localStorage.getItem(key+k)??'null')??def}catch{warn();return def}}
function save(k,v){try{localStorage.setItem(key+k,JSON.stringify(v))}catch{warn()}}
let events=merge(read('log',[])), h=history(events), c=read('course',0), size=read('size',10)
let page='home', unit=-1, mode=defaultMode(), run, pending, toast, lastURL='',incoming
function defaultMode(){return c===2?'recall':'test'}
function store(data){
 events=merge(events,read('log',[]),data)
 save('log',events)
 h=history(events)
}
window.addEventListener('storage',e=>{
 if(e.key===key+'log'){
  events=merge(events,read('log',[]));h=history(events)
  if(page==='stats'||page==='home') render(page)
 }
})
const seen=i=>h[i.id], weak=i=>seen(i)?.grade<2, due=i=>seen(i)?.due<=Date.now()
const all=()=>bank.filter(i=>i.t.c===c)
const current=()=>all().filter(i=>unit===-1||i.t.u===unit)
const same=(m,i)=>m==='errors'?weak(i):m==='review'?due(i):m==='oral'?i.mode==='oral':i.mode!=='oral'
const pool=()=>current().filter(i=>same(mode,i))
const count=(n,a='вопрос',b='вопроса',d='вопросов')=>n+' '+(n%100>=11&&n%100<=14?d:n%10===1?a:n%10>1&&n%10<5?b:d)
const meter=(n,total)=>`<div class="meter"><i style="width:${100*n/(total||1)}%"></i></div>`
const status=i=>!seen(i)?'Новое':weak(i)?'Повторить':due(i)?'Пора повторить':seen(i).level>=2?'Закреплено':'Пройдено'
function top(){
 $('nav').innerHTML=nav.map(([p,t,d])=>btn(p,icon(d)+t,page===p?'on':'')).join('')
 document.body.classList.toggle('focus',page==='run')
}
function switcher(){
 return `<div class="tabs">${courses.map((x,j)=>btn('course',x.short,j===c?'on':'',j)).join('')}</div>`
}
function pop(title,body){
 modal.innerHTML=`<div class="row"><h2 id="dialogTitle">${title}</h2>${btn('close','Закрыть','text')}</div>${body}`
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
}
function msg(s){
 clearTimeout(toast);$('#notice').textContent=s
 toast=setTimeout(()=>$('#notice').textContent='',3000)
}
function render(where){
 modal.close()
 page=where;top()
 main.innerHTML=where==='run'?session():where==='stats'?stats():where==='sync'?sync():home()
 window.scrollTo(0,0)
 main.focus({preventScroll:true})
 if(where==='sync')showQR()
}
function home(){
 const x=courses[c],list=all(),worked=list.filter(seen).length
 const paused=read('run'+c,null)
 const program=x.units.map((name,u)=>{
  const members=list.filter(i=>i.t.u===u), done=members.filter(seen).length
  const tt=topics.filter(t=>t.c===c&&t.u===u)
  return `<details class="unit"><summary>${c===0?'<small>День '+(u+1)+'</small>':''}<strong>${name}</strong><span class="score">${done} / ${members.length}</span>${arrow}</summary>
    <div class="inset">${btn('unit','Заниматься по разделу '+next,'outline',u)}
    ${tt.map(t=>btn('topic','<span>№ '+t.no+'</span><b>'+math(t.title)+'</b>'+arrow,'line',t.idx)).join('')}</div></details>`
 }).join('')
 const intro=c===0?'30 тем · 6 дней':c===1?'Случайные процессы · 35 типов задач':'149 вопросов из двух списков'
 return switcher()+`<section class="cover course${c}"><div><h1>${x.title}</h1><p>${intro}</p><div class="track">${meter(worked,list.length)}<span>${worked} из ${list.length} пройдено</span></div></div><div class="art">${drawing(c)}</div></section>
 ${paused?`<div class="resume row"><span>${paused.mode==='test'&&c===1?'Решение задач':modes[paused.mode]} · ${Math.min(paused.pos+1,paused.queue.length)} из ${paused.queue.length}</span>${btn('resume','Продолжить '+next,'text')}</div>`:''}
 <section class="setup"><div class="row"><h2>Тренировка</h2>${btn('repeat','К повторению · '+list.filter(due).length,'text')}</div>
 <div class="fields">
 <label>Режим<select id="mode">${(c===2?['recall','test','exam','errors','review']:['test','oral','exam','errors','review']).map(m=>`<option value="${m}" ${mode===m?'selected':''}>${m==='test'&&c===1?'Решение задач':modes[m]}</option>`).join('')}</select></label>
 <label>Раздел<select id="unit"><option value="-1">Все разделы</option>${x.units.map((s,i)=>`<option value="${i}" ${i===unit?'selected':''}>${c===0?(i+1)+'. ':''}${s}</option>`).join('')}</select></label>
 <label>Объём<select id="size">${[5,10,20,1000].map(n=>`<option value="${n}" ${n===size?'selected':''}>${n===1000?'Все':n}</option>`).join('')}</select></label>
 ${btn('start','Начать '+next,'primary')}</div><p class="detail" id="info">${description()}</p></section>
 <div class="row program"><h2>Программа</h2>${btn('search',icon('M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0M15 15l6 6')+'Поиск','text')}</div>${program}
 <footer>${btn('sources','Материалы и методика','text')}</footer>`
}
function description(){
 const n=Math.min(size,pool().length)
 if(!n)return mode==='errors'?'Пока нет ошибок в этом разделе.':'В этом разделе пока нечего повторять.'
 return count(n)+' · '+({recall:'Сначала ответь по памяти, затем сверься с карточкой.',test:c===1?'Сначала выбери способ, потом реши задачу.':'После ответа увидишь разбор.',exam:'Без подсказок. Ответы и разбор в конце.',oral:'Расскажи тему вслух и проверь себя по конспекту.',errors:'Ошибки, догадки и ответы с подсказкой.',review:'Подошёл срок следующей попытки.'}[mode])
}
function topicView(t){
 pop(t.title,`<p class="muted">№ ${t.no} · ${t.ref}</p><p>${math(t.body)}</p>
 ${c===1?`<details><summary>Пример решения</summary><p>${math(items[t.ids[0]].task(0).question)}</p><p>${math(items[t.ids[0]].task(0).why)}</p></details>`:''}
 <div class="actions">${btn('practice','Проверить себя','primary',t.idx)}${c!==2?btn('speak','Ответить устно','outline',t.idx):''}</div>`)
}
function start(ids,m){
 if(!ids.length){msg(description());return}
 pending={mode:m,queue:ids,pos:0,records:[],q:null}
 if(read('run'+c,null))pop('Начать заново?','<p>Уже проверенные ответы сохранятся. Незавершённая серия по этому предмету закроется.</p>'+btn('replace','Начать новую серию','primary'))
 else launch()
}
function launch(){
 run=pending;pending=null;openQ()
}
const persist=()=>save('run'+c,run)
function openQ(){
 if(run.pos===run.queue.length){persist();render('run');return}
 const id=run.queue[run.pos], old=h[id]
 const seed=old? (old.seed+1+2*Math.floor(Math.random()*3))%6:Math.floor(Math.random()*6)
 const data=items[id].task(seed)
 const oral=items[id].mode==='oral'||(c===2&&!['test','exam'].includes(run.mode))
 run.q={id,seed,oral,phase:oral?'recall':data.methods?'method':'answer',hint:0,assisted:false,order:shuffle([0,1,2,3].slice(0,(data.methods||data.answers||[]).length)),choices:shuffle([0,1,2]),draft:''}
 persist();render('run')
}
function answerOf(d){
 return d.answers?d.answers[0]:Array.isArray(d.result)?d.result[0]:+d.result.toFixed(6)
}
function checkPanel(q,d){
 const r=run.records[run.pos]
 return `<section class="feedback g${r.grade}"><h3>${r.grade===2?'Верно':r.grade===1?'Ещё раз без подсказки':steps[r.err]}</h3>
 ${r.err===1&&r.resultOK?'<p>Результат верный. На повторении попробуй сам выбрать способ.</p>':''}
 ${r.err===1&&r.first!=null?'<p>Твой способ — '+math(d.methods[r.first])+'</p>':''}
 ${!r.grade&&r.answer?'<p>Твой ответ — '+esc(r.answer)+'</p>':''}
 ${d.methods?'<p>Способ — '+math(d.methods[0])+'.</p>':''}
 ${!q.oral?'<p>Ответ — <b>'+math(answerOf(d))+'</b></p>':''}<p>${math(d.why)}</p>
 ${c===1&&d.rule?'<p>'+math(d.rule)+'</p>':''}</section>
 <div class="actions">${btn('advance',run.pos+1<run.queue.length?'Дальше '+next:'Итоги','primary')}${r.grade===2&&!q.oral?btn('guess','Я угадал','text'):''}${!q.oral?btn('topic','Конспект','text',items[q.id].t.idx):''}</div>`
}
function session(){
 if(run.pos===run.queue.length)return result()
 const q=run.q,i=items[q.id],d=i.task(q.seed),exam=run.mode==='exam'
 let html=`<div class="paper"><div class="row">${btn('home','Закрыть','text')}<span>${courses[c].short} · ${run.pos+1} / ${run.queue.length}</span></div>${meter(run.pos+(q.phase==='done'?1:0),run.queue.length)}
 <section class="question"><h1>${math(d.question)}</h1>`
 if(q.phase==='done')return html+checkPanel(q,d)+'</section></div>'
 if(q.phase==='reveal'){
  return html+`${q.draft?'<p class="muted">Твой ответ</p><p>'+esc(q.draft)+'</p>':''}
  <div class="feedback"><h3>${c===2?esc(d.answers[0]):'Сверь ответ'}</h3><p>${math(d.why)}</p></div>
  <div class="actions">${btn('rate','Вспомнил','primary',2)}${btn('rate','Частично','outline',1)}${btn('rate','Не вспомнил','outline',0)}</div></section></div>`
 }
 if(q.phase==='recall'){
  return html+`<p class="muted">Ответь вслух или запиши главное.</p><textarea maxlength="2000" id="draft" placeholder="Мой ответ" aria-label="Мой ответ">${esc(q.draft)}</textarea><div class="actions">${btn('reveal','Сверить ответ','primary')}${c===2?btn('options','Показать варианты','outline'):''}</div></section></div>`
 }
 const method=q.phase==='method',answers=method?d.methods:d.answers||d.result
 if(d.methods&&!exam&&!method){
  const right=q.first===0
  html+='<div class="method '+(right?'g2':'g0')+'"><b>'+(right?'Первый шаг верный':'Нужен другой способ')+'</b><div>'+math(d.methods[0])+'</div>'+(right?'':'<p>'+math(d.cue)+'</p>')+'</div>'
 }
 if(d.methods)html+='<p class="prompt">'+(method?'1. С чего начнёшь?':'2. '+math(d.ask))+'</p>'
 if(q.hint)html+='<aside>'+math(d.cue)+(q.hint>1?'<p>'+math(d.rule)+'</p>':'')+'</aside>'
 if(Array.isArray(answers)){
  html+='<div class="options">'+(method||d.answers?q.order:q.choices).map((j,k)=>btn('choose','<span>'+(k+1)+'</span>'+math(answers[j]),q.pick===j?'choice chosen':'choice',j)).join('')+'</div>'
 }else{
  html+=`<label class="number">Дробь или число с точностью до тысячных<input id="number" autocomplete="off" type="text" inputmode="text" maxlength="45" value="${esc(q.draft)}" placeholder="Например, −1/3"></label><div id="error" role="alert"></div>`
 }
 html+=`<div class="actions">${btn('check',method?'К решению '+next:exam?'Записать':'Проверить','primary')}
 ${!exam&&d.cue&&q.hint<2?btn('hint',q.hint?'Формула':'Подсказка','outline'):''}
 ${btn('pass',exam?'Пропустить':'Не знаю','text')}</div>`
 if(!exam&&!method&&!q.assisted&&(!d.methods||q.first===0))html+='<label class="guess"><input type="checkbox" id="guess" '+(q.guess?'checked':'')+'>Отвечаю неуверенно</label>'
 return html+'</section></div>'
}
function check(){
 const q=run.q,d=items[q.id].task(q.seed)
 if(q.phase==='method'){
  if(q.pick==null){msg('Выбери первый шаг');return}
  q.first=q.pick;q.pick=null;q.phase='answer'
  persist();render('run');return
 }
 if(q.phase!=='answer')return
 if(typeof d.result==='number'){
  const val=numeric(q.draft)
  if(!Number.isFinite(val)){$('#error').textContent='Нужно одно число или дробь с ненулевым знаменателем.';return}
  finish(correct(val,d.result)?2:0,q.draft)
 }else{
  if(q.pick==null){msg('Выбери ответ');return}
  finish(q.pick===0?2:0,(d.answers||d.result)[q.pick])
 }
}
function finish(score,answer=''){
 const q=run.q
 if(q.phase==='done')return
 const d=items[q.id].task(q.seed)
 const methodWrong=d.methods&&q.first!==0
 const grade=methodWrong?0:score===2&&(q.assisted||q.guess)?1:score
 const err=methodWrong?1:!grade?d.methods?2:3:grade===1?4:0
 const t=Date.now()
 const r={id:q.id,grade,seed:q.seed,time:t,err,answer,resultOK:score===2,first:q.first,oral:q.oral}
 run.records.push(r)
 store([[t,r.id,grade,err,q.seed]])
 if(run.mode==='exam'){advance();return}
 q.phase='done'
 if(grade<2&&!run.retries?.includes(q.id)){
  run.retries??=[]
  run.retries.push(q.id)
  run.queue.splice(run.pos+4,0,q.id)
 }
 persist()
 if(q.oral){advance();return}
 render('run')
}
function advance(){run.pos++;openQ()}
function result(){
 const rs=run.records
 const first=rs.filter((r,i)=>rs.findIndex(x=>x.id===r.id)===i)
 const passed=first.filter(r=>r.grade===2).length
 const problems=[...new Set(rs.filter(r=>weak(items[r.id])).map(r=>r.id))]
 save('run'+c,null)
 return `<div class="paper"><p class="muted">${courses[c].short} · ${modes[run.mode]}</p><h1>${passed} из ${first.length} самостоятельно</h1><p>С первой попытки. ${first.filter(r=>r.grade===1).length} с подсказкой или неуверенно, ${first.filter(r=>!r.grade).length} с ошибкой.</p>
 ${c===1&&first.some(r=>!r.oral)?`<p>Ошибки на первом шаге — ${first.filter(r=>r.err===1).length}. При вычислении или выводе — ${first.filter(r=>r.err===2).length}.</p>`:''}
 <div class="actions">${problems.length?btn('retry','Повторить ошибки','primary'):''}${btn('home','К занятиям','outline')}</div>
 <h2 class="program">Разбор</h2>${rs.map((r,i)=>{
  const d=items[r.id].task(r.seed)
  return `<details class="review"><summary><span class="mark g${r.grade}">${['×','~','✓'][r.grade]}</span>${i+1}. ${math(d.question)}${arrow}</summary><div class="inset"><b>${r.grade===2?actual[2]:steps[r.err]}</b>
  ${d.methods?'<p>Твой способ — '+math(d.methods[r.first]||'пропуск')+'<br>Верный способ — '+math(d.methods[0])+'</p><p>'+math(d.ask)+'</p>':''}
  ${r.oral?'':'<p>Твой ответ — '+esc(r.answer||'пропуск')+'</p>'}
  ${d.answers||d.methods?'<p>Ответ — <b>'+math(answerOf(d))+'</b></p>':''}
  <p>${math(d.why)}</p>${d.rule?'<p>'+math(d.rule)+'</p>':''}</div></details>`
 }).join('')}</div>`
}
function stats(){
 const list=all(), done=list.filter(seen), errors=list.filter(weak)
 const nextDue=done.map(i=>seen(i).due).sort((a,b)=>a-b)[0]
 return switcher()+`<div class="sheet"><h1>Прогресс</h1><div class="metrics">${[[done.length+' / '+list.length,'Пройдено'],[done.filter(i=>seen(i).level>=2).length,'Закреплено'],[list.filter(due).length,'К повторению']].map(([v,l])=>'<div><b>'+v+'</b>'+l+'</div>').join('')}</div>
 <p class="muted">Закреплено, если ответил самостоятельно и подтвердил результат на следующем повторении.</p>
 ${nextDue&&nextDue>Date.now()?'<p>Следующий повтор — '+new Date(nextDue).toLocaleString('ru',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'})+'</p>':''}
 <div class="actions">${btn('repeat','Повторить сейчас','primary')}${btn('errors','Разобрать ошибки · '+errors.length,'outline')}</div>
 <h2 class="program">По разделам</h2>
 ${courses[c].units.map((s,u)=>{
  const a=list.filter(i=>i.t.u===u),b=a.filter(i=>seen(i)?.grade===2)
  return `<details class="unit"><summary><strong>${s}</strong>${meter(b.length,a.length)}<span class="score">${b.length} / ${a.length}</span>${arrow}</summary><div class="inset">${a.map(i=>btn('single','<b>'+math(i.mode==='test'&&c===0?i.task().question:i.t.title)+'</b><span>'+status(i)+'</span>','line',i.id)).join('')}</div></details>`
 }).join('')}<p class="muted">Сколько заданий в каждом разделе удалось выполнить самостоятельно с последней попытки.</p></div>`
}
function sync(){
 lastURL=location.origin+location.pathname+'#p='+encode(events)
 return `<div class="sheet"><h1>Синхронизация</h1><div class="transfer"><div><h2>На другое устройство</h2><p>Сохранено попыток по всем предметам — ${events.length}. Открой ссылку на втором устройстве или наведи камеру на код. Там нажми «Объединить».</p>
 <p>Ссылка передаёт результаты на момент создания. После занятия отправь новую в обратную сторону. Повторные записи не дублируются.</p>
 <div class="actions">${btn('copy','Скопировать ссылку','primary')}${navigator.share?btn('share','Поделиться','outline'):''}</div>
 <p class="muted">Результаты доступны каждому, у кого есть ссылка. Черновики и незавершённые серии остаются на этом устройстве.</p></div><div id="code"></div></div>
 <h2 class="program">Резервная копия</h2><p>Прогресс хранится в этом браузере. Перед очисткой данных скачай файл. Для большой истории файл надёжнее длинной ссылки.</p>
 <div class="actions">${btn('download','Скачать файл','outline')}<label class="upload">Загрузить файл<input type="file" id="file" accept="application/json,.json"></label></div>
 <details><summary>Как заниматься без интернета</summary><p>Открой приложение с интернетом и дождись первой загрузки. В Safari на iPhone выбери «Поделиться» → «На экран Домой». В Chrome на Android открой меню и выбери установку приложения. Если в установленной версии отдельное хранилище, перенеси туда файл.</p></details></div>`
}
function showQR(){
 const node=$('#code')
 try{
  if(lastURL.length>1750)throw Error()
  const grid=qr(lastURL),n=grid.length+8
  let path=''
  grid.forEach((row,y)=>row.forEach((v,x)=>{if(v)path+='M'+(x+4)+' '+(y+4)+'h1v1h-1z'}))
  node.innerHTML=`<svg viewBox="0 0 ${n} ${n}" role="img" aria-label="QR-код для переноса" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="white"/><path d="${path}"/></svg>`
 }catch{node.textContent='История не помещается в один QR-код. Используй файл или ссылку.'}
}
function importData(data){
 incoming=merge(events,data)
 pop('Объединить результаты?',`<p>Сейчас здесь ${events.length} попыток. Добавится ${incoming.length-events.length}. При совпадении вопроса расписание определит последняя попытка. Текущая тренировка сохранится.</p>${btn('merge','Объединить','primary')}`)
}
function linkImport(){
 if(location.hash.startsWith('#p=')){
  const s=location.hash.slice(3)
  window.history.replaceState(null,'',location.pathname)
  try{importData(decode(s))}catch{msg('Ссылка повреждена. Попробуй передать файл.')}
 }
}
function sources(){
 pop('Материалы и методика',`<p>Вычмех охватывает 30 теоретических вопросов пятого семестра. Номера лекций и имена файлов расчётной системы относятся к программе курса.</p>
 <p>Тервер — учебные аналоги задач из 25 вариантов по случайным процессам. Здесь КФ означает ковариацию. Взаимная КФ Rₓᵧ(t,s) = Cov(X(t),Y(s)). Задания на один принцип меняют параметры, а в части вопросов меняется и вывод.</p>
 <p>МОИИС — два списка из 50 и 99 пунктов, включая повтор вопроса о переменной. Ответы составлены для самопроверки. В открытых вопросах возможны другие корректные примеры.</p>
 <h3>Как строится повторение</h3><p>В обычной серии сначала идут просроченные ошибки, затем другие повторы, новые задания и уже знакомые. При ошибке вопрос возвращается в конце короткой серии или через три задания. Если без подсказки снова не получилось, следующая попытка назначается через 5 минут, при частичном ответе — через 30 минут.</p>
 <p>После самостоятельного ответа интервалы составляют 1, 3, 7, 14, 30 и 60 дней. Досрочный успех не увеличивает интервал. Это настройки тренажёра. Отдельно учитываются устные ответы и тесты по механике и терверу.</p>
 <h3>Дальше по теме</h3>${[
 ['IES · Практика, примеры и повторение','https://ies.ed.gov/ncee/wwc/Docs/PracticeGuide/20072004.pdf'],
 ['AERO · Воспроизведение по памяти','https://www.edresearch.edu.au/guides-resources/practice-guides/spacing-and-retrieval-practice-guide-full-publication'],
 ['MIT · Случайные процессы и шум','https://ocw.mit.edu/courses/6-450-principles-of-digital-communications-i-fall-2006/49163236e20779bae41639ff9dec1ac4_book_7.pdf'],
 ['LibreTexts · Механика конструкций','https://eng.libretexts.org/Bookshelves/Mechanical_Engineering/Structural_Mechanics_(Wierzbicki)'],
 ['Google · Словарь машинного обучения','https://developers.google.com/machine-learning/glossary'],
 ['Google · Рекомендательные системы','https://developers.google.com/machine-learning/recommendation/'],
 ['Кинопоиск · Подборки','https://www.kinopoisk.ru/lists/movies/recommendation/'],
 ['YouTube · Рекомендации','https://support.google.com/youtube/answer/16533387'],
 ['Python · Документация','https://docs.python.org/3/'],
 ['Scikit-learn · Методы и метрики','https://scikit-learn.org/stable/user_guide.html'],
 ['Dive into Deep Learning · Нейросети','https://d2l.ai/'],
 ['IBM · Архитектура Data Fabric','https://www.ibm.com/think/architectures/patterns/data-fabric'],
 ['Google Cloud · AutoML','https://docs.cloud.google.com/gemini-enterprise-agent-platform/machine-learning/tabular-data/tabular-workflows/e2e-automl']
 ].map(([title,url])=>'<p><a href="'+url+'" target="_blank" rel="noopener noreferrer">'+title+'</a></p>').join('')}`)
}
function search(s=''){
 const found=topics.filter(t=>t.c===c&&(t.no+' '+t.title+' '+t.body).toLowerCase().includes(s.trim().toLowerCase()))
 $('#matches').innerHTML=found.map(t=>btn('topic','<span>№ '+t.no+'</span><b>'+math(t.title)+'</b>'+arrow,'line',t.idx)).join('')||'<p>Совпадений нет</p>'
}
document.addEventListener('input',e=>{
 const {id,value,checked}=e.target
 if(id==='find')search(value)
 if(id==='draft'||id==='number'){run.q.draft=value;persist()}
 if(id==='guess'){run.q.guess=checked;persist()}
})
document.addEventListener('change',async e=>{
 const {id,value}=e.target
 if(id==='mode')mode=value
 if(id==='unit')unit=+value
 if(id==='size'){size=+value;save('size',size)}
 if(['size','mode','unit'].includes(id))$('#info').textContent=description()
 if(id==='file'&&e.target.files[0]){
  try{
   const file=e.target.files[0]
   if(file.size>6000000)throw Error()
   const data=JSON.parse(await file.text())
   if(data.examprep!==1)throw Error()
   importData(data.events)
  }catch{msg('Не удалось прочитать копию examprep.')}
  e.target.value=''
 }
})
document.addEventListener('click',async e=>{
 const el=e.target.closest('[data-a]')
 if(!el)return
 const action=el.dataset.a,v=+el.dataset.v,q=run?.q
 switch(action){
 case 'close':modal.close();break
 case 'home':case 'stats':case 'sync':render(action);break
 case 'course':c=v;save('course',v);unit=-1;mode=defaultMode();render(page);break
 case 'sources':sources();break
 case 'search':pop('Поиск по предмету','<input id="find" type="search" aria-label="Поиск" placeholder="Номер, тема или формула"><div id="matches"></div>');search();$('#find').focus();break
 case 'topic':topicView(topics[v]);break
 case 'unit':unit=v;mode=defaultMode();render('home');$('.setup').scrollIntoView({block:'center'});break
 case 'practice':case 'speak':{
  const m=action==='speak'?'oral':defaultMode()
  start(shuffle(topics[v].ids.filter(id=>same(m,items[id]))),m);break
 }
 case 'single':start([v],items[v].mode);break
 case 'start':{
  if(!pool().length){msg(description());break}
  const list=mode==='exam'?shuffle(pool()).slice(0,size):select(pool(),h,size)
  start(list.map(i=>i.id),mode);break
 }
 case 'errors':case 'repeat':{
  const a=all().filter(action==='errors'?weak:due)
  if(!a.length){msg(action==='errors'?'Нет неразобранных ошибок':'Срок повторения пока не наступил');break}
  start(select(a,h,size).map(i=>i.id),action==='errors'?'errors':'review');break
 }
 case 'replace':launch();break
 case 'resume':run=read('run'+c,null);if(run)render('run');else render('home');break
 case 'hint':q.hint++;q.assisted=true;persist();render('run');break
 case 'choose':q.pick=v;persist();document.querySelectorAll('.choice').forEach(b=>{b.classList.toggle('chosen',b===el);b.setAttribute('aria-pressed',b===el)});break
 case 'options':q.oral=false;q.assisted=true;q.phase='answer';persist();render('run');break
 case 'reveal':q.phase='reveal';persist();render('run');break
 case 'rate':finish(v);break
 case 'check':check();break
 case 'pass':finish(0);break
 case 'advance':advance();break
 case 'guess':{
  const r=run.records[run.pos]
  r.grade=1;r.err=4
  store([[r.time,r.id,1,4,r.seed]])
  if(!run.retries?.includes(q.id)){
   run.retries??=[];run.retries.push(q.id);run.queue.splice(run.pos+4,0,q.id)
  }
  persist();render('run');break
 }
 case 'retry':start([...new Set(run.records.map(r=>r.id).filter(id=>weak(items[id])))],'errors');break
 case 'copy':try{await navigator.clipboard.writeText(lastURL);msg('Ссылка скопирована')}catch{pop('Скопируй ссылку','<textarea readonly>'+esc(lastURL)+'</textarea>');$('dialog textarea').select()}break
 case 'share':try{await navigator.share({title:'examprep',url:lastURL})}catch(err){if(err.name!=='AbortError')msg('Используй копирование ссылки или файл')}break
 case 'download':{
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([JSON.stringify({examprep:1,events})],{type:'application/json'}))
  a.download='examprep-'+new Date().toISOString().slice(0,10)+'.json';a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000);break
 }
 case 'merge':store(incoming);render('stats');msg('Результаты объединены');break
 }
})
document.addEventListener('keydown',e=>{
 if(page!=='run'||modal.open||e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.target.matches('textarea,select'))return
 if(!e.target.matches('input')&&/^[1-4]$/.test(e.key))document.querySelectorAll('.choice')[+e.key-1]?.click()
 if(e.key==='Enter'&&!e.target.matches('button')){e.preventDefault();$('.question .primary')?.click()}
})
render('home')
linkImport()
window.addEventListener('hashchange',linkImport)
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>msg('Офлайн-режим пока недоступен'))
