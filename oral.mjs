import {B,forms,keys} from './oral-bank.mjs'
export function mount(node,getHistory,store,isStats){
const root=node.attachShadow({mode:'open'})
root.innerHTML=`<style>
*{box-sizing:border-box}:host{display:block;margin:0;color:#162841;background:transparent;font:16px/1.48 -apple-system,BlinkMacSystemFont,"Segoe UI",Arial,sans-serif}header{background:white;border-bottom:1px solid #dfe4eb}main{padding:0!important;margin:16px auto}button:focus-visible{outline:3px solid #477cd9;outline-offset:2px}nav,.row{display:flex;align-items:center;justify-content:space-between;gap:10px}nav{height:76px}button,input{font:inherit;color:inherit;cursor:pointer}button{border:1px solid #d6dfe9;background:white;padding:12px 16px;border-radius:11px;font-weight:550;min-height:46px;touch-action:manipulation}button:disabled{cursor:default;opacity:.64}button:hover:enabled{border-color:#1957cd;color:#1957cd}.link{background:none;border:0;padding:4px;color:#2556af}.brand{font-size:22px;letter-spacing:-1px;color:#172b4e;display:flex;gap:9px;align-items:center}.brand i{display:block;width:30px;height:28px;border:solid #235ae1;border-width:0 7px;transform:skew(-18deg);box-shadow:inset 0 0 0 3px #235ae1}small,.muted,#sync{color:#52657b;font-size:14px;font-weight:450}main{padding-top:30px;padding-bottom:90px}h1,h2,h3,p{margin:0 0 15px}h1{font-size:clamp(27px,4vw,37px);letter-spacing:-1.2px;line-height:1.14}h2{font-size:23px;line-height:1.3;letter-spacing:-.55px}h3{font-size:18px}section,.card,details{border:1px solid #dce3ec;background:white;border-radius:16px;padding:22px;margin-bottom:15px}section{padding:30px}.hero{background:#1c3343;color:white;overflow:hidden;position:relative;border:0;margin-bottom:22px}.hero svg{position:absolute;right:1%;top:0;height:100%;width:42%}.hero div{position:relative;width:59%}.hero p,.hero small{color:#c9dcfa}.hero h1{margin-top:12px}.hero button{background:#b5f3cc;color:#113c33;border:none;padding:14px 24px}b{font-weight:650}.stats,.grid,.rate,.wrap{display:flex;gap:12px;flex-wrap:wrap}.stats{margin-bottom:30px}.stats div{flex:1;padding-left:18px;border-left:2px solid #cfdbee}.stats b{font-size:24px;display:block}.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}.tile,.choice{text-align:left;width:100%;display:flex;align-items:center;gap:14px}.tile{padding:17px}.tile span:first-child{background:#eaf1fc;color:#2354ac;min-width:45px;text-align:center;padding:8px 0;border-radius:10px;font:22px Georgia}.tile small{display:block;margin-top:3px}.primary,.primary:hover:enabled{background:#b83621;color:white;border-color:#b83621}.focus{max-width:720px;margin:auto}.focus>.row{margin-bottom:16px}.bar{background:#dce5ee;height:5px;border-radius:8px;margin-bottom:22px}.bar div{height:100%;border-radius:8px;background:#2c67d9}.choice{margin:9px 0;font-weight:450}.ok,.bad,.hint{padding:14px;border-radius:10px;margin:10px 0}.ok{background:#e3f6ec;color:#165e44;border-color:#98d2b8}.bad{background:#ffece7;color:#932e20;border-color:#f1b2aa}.hint{background:#eff4fc}.rate{gap:6px;margin:12px 0}.rate button{flex:1;font-size:14px;padding:8px 4px}.rate button.on,.on{color:#184894;background:#dceaff;border-color:#5684d5}.eq{font:24px/1.9 Georgia,serif;background:#f1f5fb;border-radius:10px;margin:18px 0;padding:14px;overflow-wrap:anywhere}.eq button{min-width:39px;font:inherit;font-size:20px;padding:0 6px;vertical-align:middle;color:#184894}summary{cursor:pointer;font-weight:600}details p,details div{margin:12px 0 0}.entry{border-bottom:1px solid #dee5ed;padding:12px 0}.entry button{flex:1;text-align:left;padding:6px;border:none;font-size:16px}.entry input{width:23px;height:23px;accent-color:#1952bf;flex-shrink:0}.label{font-size:14px;color:#2556af;margin-bottom:9px;font-weight:600}.map{display:flex;gap:5px;align-items:center;justify-content:center;flex-wrap:wrap;padding:15px 0;color:#214d90;font-size:15px}.map span{background:#edf4ff;padding:6px;border-radius:5px}.diagram{max-width:440px;margin:auto;display:block;width:100%}.full{width:100%;margin-top:12px}#sync{font-size:13px;text-align:right;max-width:48%;line-height:1.2}button:disabled.ok,button:disabled.bad{opacity:1}hr{border:none;border-top:1px solid #dce3ec;margin:18px 0}input[type=search]{width:100%;border:1px solid #cdd7e4;padding:12px;border-radius:10px;margin:10px 0}summary,button{overflow-wrap:anywhere}
@media(max-width:650px){main,nav{padding-left:15px;padding-right:15px}nav{height:63px}main{padding-top:16px}.grid{grid-template-columns:1fr;gap:9px}section,.card,details{padding:16px}.hero{padding:21px}.hero div{width:100%}.hero svg{width:40%;height:92px;top:auto;bottom:2px;right:-8px}.hero button{padding:13px 14px;font-size:15px}.stats{gap:5px;margin-bottom:22px}.stats div{padding-left:8px}.stats small{display:block;font-size:13px;line-height:1.22}.tile{padding:12px}.tile span:first-child{min-width:39px}.wrap{gap:7px}.wrap button{padding:10px}.brand{font-size:20px}h2{font-size:21px}.rate button{font-size:13px}#sync{font-size:12px}}
</style><main id="main"></main>`
const $=s=>root.querySelector(s),box=$('#main'),now=()=>Date.now(),pick=a=>a[Math.floor(Math.random()*a.length)],shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const btn=(t,fn,c='')=>'<button class="'+c+'" data-cmd="'+fn+'">'+t+'</button>',back=()=>btn('К началу','home()','link'),show=x=>{box.innerHTML=x;scrollTo(0,0)}
let S={},view='',session,mode,queue,current,count,good,review,missed,stage,marks,vals,options,attempt,choice,peek

function reload(){
 const h=getHistory()
 S={}
 for(const [k,id] of keys){
  let x=h[id]
  if(x)S[k]={ts:x.time,r:x.grade,next:x.due,streak:x.level,on:x.grade===2}
 }
}
function save(k,v){
 const grade=v.r??(v.on?2:0)
 store([[v.ts,keys.get(k),grade,grade===0?3:grade===1?4:0,0]])
 reload()
}
reload()
let all=[]
for(let b of B){
function add(type,i,item){all.push({b,type,i,item,k:b.n+type+i})}
b.parts.forEach((x,i)=>add('p',i,x))
b.quiz.forEach((q,i)=>add(q.kind,i,q))
forms.filter(x=>+x[0]===b.n).forEach((x,i)=>add('f',i,x))
add('o',0,b.title)}
const openB=b=>S[b.n+'t0']?.on??b.day<=3,active=()=>all.filter(t=>openB(t.b)),weak=t=>S[t.k]?.r<2,due=t=>S[t.k]?.next<=now(),ready=b=>S[b.n+'o0']?.r===2&&b.parts.every((_,i)=>S[b.n+'p'+i]?.r===2)
const modes={p:['≡','Конструктор билета','План и самопроверка по пунктам'],o:['◎','Устный экзамен','Три билета без подсказок'],f:['Σ','Формулы','Собери выражение по памяти'],q:['А','Понятия','Различай близкие термины'],c:['↗','Физический смысл','Объясни, что изменится и почему'],w:['↻','Работа над ошибками','Вернись к трудным вопросам'],m:['','Повторение','']}
const art='<svg viewBox="0 0 320 210" aria-hidden="true"><defs><pattern id="grid" width="18" height="18" patternUnits="userSpaceOnUse"><path d="M18 0H0V18" fill="none" stroke="#87baf0" opacity=".25"/></pattern></defs><rect width="320" height="210" fill="url(#grid)"/><g transform="translate(23 35)" stroke="#bcdffd" stroke-width="2" fill="none"><path d="M22 0V137 M22 38H252" stroke-dasharray="5 6"/><path d="M22 25 Q147 25 252 94L252 119 Q147 50 22 50Z" fill="#22559a"/><path d="M22 25l24 -15Q171 10 276 79L252 94M276 79V104L252 119M22 50L4 68M22 30L4 48M22 10L4 28M22 70L4 88M22 90L4 108M22 110L4 128"/><path d="M22 38Q147 38 252 107" stroke-dasharray="5 6"/><path d="M264 15V78m-7 -11 7 11 7 -11M22 145H252m0 -21v27M22 139v12" stroke="#b5f3cc" stroke-width="3"/></g><g fill="#b5f3cc" font-family="Georgia" font-style="italic" font-size="23"><text x="277" y="39">F</text><text x="150" y="202">L</text></g></svg>'
function home(){reload();
view='home';let bs=B.filter(openB),n=bs.length,d=active().filter(due).length
show('<section class=hero>'+art+'<div><small>Вычислительная механика</small><h1>Устный экзамен</h1><p>'+(n?'Короткая тренировка по изученным билетам. Сначала попробуй ответить вслух.':'Выбери билеты для повторения.')+'</p>'+btn(n?'Начать повторение':'Выбрать билеты',n?"start(\'m\')":'list()')+'</div></section><div class=stats><div><b>'+n+' / 30</b><small>Включено билетов</small></div><div><b>'+d+'</b><small>Пора повторить</small></div><div><b>'+bs.filter(ready).length+'</b><small>Рассказано уверенно</small></div></div><div class=row><h2 style="margin:0">Тренировки</h2>'+btn('Все билеты','list()','link')+'</div><div class=grid style="margin:12px 0 22px">'+Object.entries(modes).slice(0,6).map(([k,[i,t,d]])=>btn('<span>'+i+'</span><span>'+t+'<small>'+(k==='w'?active().filter(weak).length+' к разбору':d)+'</small></span>',"start('"+k+"')",'tile')).join('')+'</div><details><summary>Как устроено повторение</summary><p>Сначала идут просроченные и трудные задания. Ошибка вернётся через несколько карточек, частичный ответ — через 30 минут. Уверенный ответ повторяется через 1, 3, 7, 14, 30 и 60 дней. Если срок ещё не подошёл, можно потренироваться раньше.</p><p>Билет засчитывается как уверенный только после устного ответа с оценкой «Вспомнил» по каждому пункту. Тесты на этот счётчик не влияют.</p><p>Результаты хранятся в этом браузере. Для другого устройства открой «Перенос» в examprep и отправь ссылку, QR-код или файл. На втором устройстве нажми «Объединить». Повтори перенос после следующего занятия.</p></details>')
}
function list(q=''){reload();view='list';show(back()+'<h1>Все билеты</h1><p>Галочка включает билет в тренировки. Нажми на название, чтобы открыть конспект.</p><input type=search id=find placeholder="Номер или тема" aria-label="Номер или тема"><div id=rows></div>');$('#find').value=q;rows(q)}
function rows(q){$('#rows').innerHTML=[1,2,3,4,5,6].map((g,i)=>{let arr=B.filter(b=>b.day===g&&(!q||b.n==q.trim()||b.title.toLowerCase().includes(q.toLowerCase())));return arr.length?'<section><h3>'+['Основные понятия','Теория упругости','Равновесие и стержни','Прочность и перемещения','Метод конечных элементов и метод перемещений','Расчётные программы'][i]+'</h3>'+arr.map(b=>'<div class="row entry"><input type=checkbox aria-label="Включить билет '+b.n+'" '+(openB(b)?'checked':'')+' data-number="'+b.n+'">'+btn(b.n+'. '+b.title+'<br><small>'+(ready(b)?'Рассказан уверенно':b.parts.filter((_,i)=>S[b.n+'p'+i]?.r===2).length+' из '+b.parts.length+' пунктов')+'</small>','ticket('+b.n+')')+'</div>').join('')+'</section>':''}).join('')||'Билетов не найдено'}
function toggleB(n,on){save(n+'t0',{on,ts:now()})}
function map(b){return '<div class=map>'+b.parts.map(p=>'<span>'+p[0]+'</span>').join(' · ')+'</div>'}
function diagram(b){if(b.n===6)return '<svg class=diagram viewBox="0 0 320 140"><g transform="translate(160 295)" stroke="#19406a" stroke-width="2" fill="none"><path fill="#e0eff7" d="M-140 -224 A264 264 0 0 1 140 -224 L118 -190 A224 224 0 0 0 -118 -190Z"/><path stroke-dasharray="5 4" d="M-129 -207 A244 244 0 0 1 129 -207"/>'+[-24,-12,0,12,24].map(a=>'<path transform="rotate('+a+')" stroke="'+(a===24?'#cd4824':'#19406a')+'" d="M0 -264V-224"/>').join('')+'</g><text x="160" y="130" text-anchor="middle" font-size="13">Сечение поворачивается и остаётся прямым</text></svg>'
if([2,3,14,16,18].includes(b.n))return '<svg class=diagram viewBox="0 0 320 92"><path fill="#dcebff" stroke="#17427c" d="M66 20H254V55H66Z"/><path stroke="#2057cf" stroke-width="2" fill="none" d="M66 37H9l8 -6m-8 6 8 6M254 37H311l-8 -6m8 6 -8 6"/><path stroke="#ce5425" stroke-width="3" d="M160 14V61"/><text x="25" y="26">F</text><text x="280" y="26">F</text><text x="160" y="80" text-anchor="middle" font-size="13">Сечение A · продольная сила N = F</text></svg>'
return ''}
function full(b){return diagram(b)+b.parts.map(([t,a])=>'<p><b>'+t+'.</b> '+a+'</p>').join('')+'<hr><p>'+b.answer+'</p><small>Лекции '+b.lectures.join(', ')+'</small>'}
function ticket(n){view='ticket';let b=B[n-1];show('<div class=focus>'+btn('Все билеты','list()','link')+'<section><h2>'+n+'. '+b.title+'</h2><div class=wrap>'+(openB(b)?btn('Собрать ответ',"start('p',"+n+")",'primary')+btn('Ответить устно',"start('o',"+n+")"):btn('Включить в тренировки','toggleB('+n+',true);ticket('+n+')','primary'))+'</div>'+map(b)+full(b)+'</section></div>')}

const rank=t=>due(t)?(weak(t)?0:1):weak(t)?2:!S[t.k]?3:4
function start(m,n){
mode=m;view='train';count=good=0;missed=[];let a=shuffle(active().filter(t=>!n||t.b.n===n)).sort((a,b)=>rank(a)-rank(b))
if(m==='m'){
let bag=a.filter(t=>t.type!=='o')
queue=[]
for(let type of ['p','f','c','q','p','f','c','p']){
let x=bag.find(t=>weak(t)&&due(t))||bag.find(t=>t.type===type&&rank(t)<=3)||bag[0]
if(x){queue.push(x);bag.splice(bag.indexOf(x),1)}
}
}else if(m==='p'){
let ns=[...new Set(a.filter(t=>t.type==='p').map(t=>t.b.n))].slice(0,3)
queue=ns.map(n=>({...all.find(t=>t.type==='o'&&t.b.n===n),type:'plan'}))
}else queue=a.filter(t=>m==='w'?weak(t):t.type===m).slice(0,m==='o'?3:10)
session=queue.length
if(!session)return show(back()+'<section><h2>'+(m==='w'?'Среди включённых билетов ошибок пока нет':'Нет заданий в выбранных билетах')+'</h2>'+btn('Выбрать билеты','list()','primary')+'</section>')
next()}
function next(){
if(!queue.length){view='done';return show('<div class=focus>'+back()+'<section><h1>Серия завершена</h1><p>Уверенно или верно с первой попытки — '+good+' из '+count+'.</p>'+(missed.length?'<h3>Вернуться к билетам</h3>'+[...new Set(missed)].map(n=>btn(n+'. '+B[n-1].title,'ticket('+n+')','choice')).join(''):'<p>Следующую тренировку можно начать с другого режима.</p>')+btn('На главную','home()','primary full')+'</section></div>')}
current=queue.shift();stage=0;attempt=0;marks=[];peek=false;choice=null
let {type,item,b,k}=current
if(type==='f'){vals=[];options=shuffle([...new Set([...tokens(),...shuffle(['N','A','E','G','σ','τ','ε','γ','L','μ','I','Q','qₓ'].filter(x=>!tokens().includes(x))).slice(0,4)])]);if(S[k]?.r===2)stage=-1}
if(type==='q'||type==='c')options=shuffle([1,2,3,4])
render()}
function shell(body){let t=current;show('<div class=focus><div class=row>'+back()+'<small>'+modes[mode][1]+' · '+(count+1)+' / '+(count+1+queue.length)+'</small></div><div class=bar><div style="width:'+100*count/(count+queue.length+1)+'%"></div></div><section><div class=label>Билет № '+t.b.n+'</div>'+body+'</section></div>')}
const rates=fn=>'<div class=rate>'+['Забыл','Частично','Вспомнил'].map((v,i)=>btn(v,fn+'('+i+')')).join('')+'</div>'
const tokens=()=>[...current.item[2].matchAll(/{([^}]+)}/g)].map(x=>x[1])
function render(){
let {type,item,b,i,k}=current
if(type==='c'||type==='q'){
shell('<h2>'+item[0]+'</h2>'+options.map(j=>'<button class="choice '+(choice===null?'':j===1?'ok':j===choice?'bad':'')+'" '+(choice===null?'data-cmd="choose('+j+')"':'disabled')+'>'+item[j]+'</button>').join('')+(choice===null?'':'<div class=hint><b>'+(choice===1?'Верно':'Правильно — '+item[1])+'</b><br>'+item[5]+'</div>'+btn('Дальше','next()','primary full')));return}
if(type==='f'){
let index=0,eq=item[2].replace(/{([^}]+)}/g,(_,x)=>{let j=index++;return stage===2?x:btn(vals[j]||'□','erase('+j+')')})
shell('<h2>'+item[1]+'</h2>'+(stage===-1?'<p>Воспроизведи формулу вслух или на бумаге.</p>'+btn('Перейти к сборке','reveal(0)','primary'): '<div class=eq>'+eq+'</div>'+(stage===2?'<div class="'+(attempt?'hint':'ok')+'"><b>'+(attempt?'Правильная запись':'Верно')+'</b><br>'+item[3]+'</div>'+btn('Дальше','next()','primary full'):'<p class=muted>Выбирай символы по порядку. Нажми на вставленный символ, чтобы убрать его.</p><div class=wrap>'+options.map((x,j)=>btn(x,'insert('+j+')')).join('')+'</div>'+(attempt?'<p class=bad>Пока не совпало. Попробуй ещё раз.</p>':'')+(vals.length===tokens().length?btn('Проверить','checkF()','primary full'):'')+btn('Показать ответ','revealF()','link full'))));return}
if(type==='p'){shell('<h2>'+b.title+'</h2><div class=hint>'+item[0]+'</div>'+(stage?'<p>'+item[1]+'</p>'+diagram(b)+rates('grade'): '<p>Раскрой этот пункт своими словами.</p>'+btn('Сверить ответ','reveal(1)','primary full')));return}
shell('<h2>'+b.title+'</h2>'+(stage===0?'<p>'+(type==='plan'?'Вспомни план ответа. Какие пункты обязательно нужно назвать?':'Расскажи билет вслух без конспекта. Затем проверь себя по каждому пункту.')+'</p>'+btn(type==='plan'?'Открыть план':'Сверить ответ','reveal(1)','primary full'): (type==='o'?'<b>Короткий ответ</b>':'<b>План ответа</b>')+map(b)+diagram(b)+'<p class=muted>Оцени, что вспомнил до подсказки.</p>'+b.parts.map(([t,a],j)=>'<div class=entry><b>'+(j+1)+'. '+t+'</b>'+(type==='plan'?'<details style="margin:8px 0;padding:10px"><summary>Сверить пункт</summary><p>'+a+'</p></details>':'<p>'+a+'</p>')+'<div class=rate>'+['Забыл','Частично','Вспомнил'].map((v,r)=>btn(v,'mark('+j+','+r+',this)')).join('')+'</div></div>').join('')+'<details><summary>Подробнее · лекции '+b.lectures.join(', ')+'</summary><p>'+b.answer+'</p></details><button id=finish class="primary full" disabled data-cmd="finish()">Оцени все пункты</button>'))
}
function mark(j,r,node){marks[j]=r;for(let b of node.parentNode.children)b.classList.toggle('on',b===node);let done=marks.filter(Number.isInteger).length===current.b.parts.length;$('#finish').disabled=!done;if(done)$('#finish').textContent='Сохранить и продолжить'}
function record(t,r){save(t.k,{ts:now(),r})}
function finish(){let t=current,m=Math.min(...marks)
marks.forEach((r,i)=>{let p=all.find(x=>x.k===t.b.n+'p'+i);record(p,r);if(r===0&&mode==='p')queue.push({...p,retry:true})})
if(t.type==='o')record(t,m)
tally(m);next()}
function tally(r){count++;if(r===2)good++;else missed.push(current.b.n)}
function assess(r){record(current,r);tally(r);if(!r&&!current.retry&&mode!=='o')queue.splice(Math.min(3,queue.length),0,{...current,retry:true})}
function choose(j){choice=j;assess(j===1?2:0);render()}
function grade(r){assess(r);next()}
function insert(j){if(vals.length<tokens().length){vals.push(options[j]);render()}}
function erase(j){vals.splice(j,1);render()}
function checkF(){
let a=tokens(),v=vals.slice(),s=current.item[2]
if(s.includes(' · ')&&!s.startsWith('R =')||s.startsWith('γₓᵧ')){a.splice(0,2,...a.slice(0,2).sort());v.splice(0,2,...v.slice(0,2).sort())}
if(s.startsWith('ΔL')){a.splice(2,2,...a.slice(2).sort());v.splice(2,2,...v.slice(2).sort())}
if(a.join('|')===v.join('|')){stage=2;assess(attempt?1:2)}
else {attempt++;vals=[];if(attempt>=2){revealF();return}}
render()}
function revealF(){attempt++;stage=2;assess(0);render()}

function reveal(n){stage=n;render()}
function progress(){
 view='stats';reload()
 show('<h1>Прогресс по вычмеху</h1><p>По каждому билету видны пункты, которые удалось вспомнить без подсказок. Нажми на название для разбора.</p>'+B.filter(openB).map(b=>btn('<span>'+b.n+'. '+b.title+'<br><small>'+b.parts.filter((_,i)=>S[b.n+'p'+i]?.r===2).length+' из '+b.parts.length+' пунктов · '+(ready(b)?'рассказан уверенно':S[b.n+'o0']?'нужно повторить':'устный ответ впереди')+'</small></span>','ticket('+b.n+')','choice')).join('')+btn('Все билеты','list()','primary full'))
}
const actions={home,list,ticket,toggleB,start,mark,finish,choose,next,reveal,insert,erase,checkF,revealF,grade}
root.addEventListener('input',e=>{if(e.target.id==='find')rows(e.target.value)})
root.addEventListener('change',e=>{if(e.target.type==='checkbox')toggleB(Number(e.target.dataset.number),e.target.checked)})
root.addEventListener('click',e=>{
 const el=e.target.closest('button[data-cmd]')
 if(!el||el.disabled)return
 for(const call of el.dataset.cmd.split(';')){
  const m=call.match(/^(\w+)\((.*)\)$/)
  if(!m||!Object.hasOwn(actions,m[1]))throw Error(call)
  const args=m[2]?m[2].split(',').map(x=>x==='this'?el:x.startsWith("'")?x.slice(1,-1):Number(x)):[]
  actions[m[1]](...args)
 }
})
if(isStats)progress();else home()
return ()=>{if(view==='home')home();else if(view==='stats')progress();else reload()}
}
