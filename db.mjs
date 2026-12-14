import {dbBank,sources,archive} from './db-bank.mjs'
export {dbBank,sources,archive}
export const dbUnits=['Банк данных и его компоненты','Администрирование и восстановление','SQL и транзакции','Проектирование и ER-модели','MongoDB и NoSQL','Распределённые БД и репликация','OLAP и кубы данных','Хранилища данных и ETL']
export const dbRef=d=>d.refs.map(([key,no])=>sources[key]+' № '+no).join(' · ')
export const dbAnswer=d=>d.kind==='match'?d.left.map((s,i)=>s+' → '+d.solution[i]):d.kind==='text'?[...new Map(d.solution.map(s=>[s.toLowerCase(),s])).values()]:d.solution
export const dbLabel=d=>({source:'Ключ SyncShare',votes:'По голосам пользователей',review:'Спорный ключ · самопроверка'})[d.confidence]
export function dbNorm(s){
 const t=s.normalize('NFKC').trim().replace(/[.;]+$/,'').trim().replace(/[«»“”]/g,'"').replace(/[‘’]/g,"'")
 if(/^db\s*\./i.test(t)){
  // Compare only text. Preserve case and spaces inside string literals.
  return t.replace(/"([^"]*)"|'([^']*)'|\s+/g,(m,a,b)=>m.trim()?JSON.stringify(a??b):'')
   .replace(/([,{])"([\w$]+)":/g,'$1$2:')
 }
 return t.toLowerCase().replaceAll('ё','е').replace(/\s+/g,' ')
}
export function dbGrade(d,picks){
 if(!picks?.length||picks.some(s=>!s?.trim()))return false
 if(d.kind==='text')return d.solution.some(x=>dbNorm(x)===dbNorm(picks[0]))
 if(d.kind==='match')return d.left.length===picks.length&&d.solution.every((a,i)=>picks[i]===a)
 return d.solution.length===picks.length&&d.solution.every(a=>picks.includes(a))
}
// Keep the same seeded ticket order as the standalone trainer.
export function dbDeck(pool,source){
 let seed=2166136261
 for(const ch of source)seed=Math.imul(seed^ch.charCodeAt(0),16777619)
 const a=pool.filter(i=>source==='all'||i.task().refs.some(([s])=>s===source))
 for(let i=a.length-1;i>0;i--){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  const j=Math.floor(seed/4294967296*(i+1))
  ;[a[i],a[j]]=[a[j],a[i]]
 }
 return a
}
export const contrasts=[
 ['Операции OLAP','Продажи за год разбили по месяцам — детализация. Месяцы свернули в год — консолидация. Оставили один регион — срез. Поменяли оси отчёта местами — вращение.',['exam-1','exam-6','exam-23','exam-5']],
 ['Где лежат данные','R в ROLAP — реляционные таблицы. M в MOLAP — многомерная структура. H в HOLAP — гибрид, где подробности могут лежать в таблицах, а итоги в кубе.',['exam-2','exam-74','exam-3','exam-17']],
 ['Изменение схемы и строк','ALTER меняет структуру. UPDATE правит данные в строках. INSERT добавляет строки. CREATE создаёт объект.',['exam-44','exam-59','exam-100','exam-85']],
 ['Транзакции и права','COMMIT подтверждает изменения. ROLLBACK отменяет их, SAVEPOINT ставит точку возврата. GRANT выдаёт права, REVOKE отзывает.',['l35-17','l35-11','exam-72','l35-12','exam-52']],
 ['Фрагментация','Разделили заказы по городам — у каждого узла свои строки. Это горизонтальная фрагментация. Вынесли часть полей в отдельную таблицу с общим ключом — вертикальная.',['exam-79','exam-53']],
 ['Этапы проектирования','Сущности и связи предметной области определяют на концептуальном этапе. Ключи и отношения уточняют на логическом. Настройку хранения в выбранной СУБД проводят на физическом.',['l35-18','l35-27','exam-105','exam-92']],
 ['Массивы MongoDB','$push добавляет элемент, $addToSet проверяет его отсутствие, $pull убирает подходящие элементы. Чтобы убрать поле целиком, используй $unset.',['l12-38','l12-50','l12-87','l12-90']],
 ['Свойства атрибутов','Одно значение для экземпляра — однозначный атрибут, несколько — многозначный. Если возраст вычислили по дате рождения, он производный.',['l35-29','l35-31','l35-33']]
]
