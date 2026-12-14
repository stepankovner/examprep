// Geometry for the subject plates, drawn in page coordinates.
export function drawing(course){
 const path=(d,style='')=>'<path d="'+d+'" '+style+'/>'
 const line=(x,y,u,v,style)=>path('M'+x+' '+y+'L'+u+' '+v,style)
 const point=(x,y,r,fill)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'"/>'
 const red='stroke="var(--red)"',dash='stroke-dasharray="4 5" opacity=".6"'
 let s=''
 if(course===0){
  const pt=(t,u,v)=>[48+246*t+56*u,92-57*t+71*t*t*t-34*u+52*v]
  const poly=(a,b,c,d)=>path('M'+[a,b,c,d].join('L')+'Z','fill="var(--paper)"')
  s+=line(48,92,351,1,dash)+line(104,58,350,1,dash)+line(48,92,294,35,dash)+line(350,1,350,72,dash)
  for(let i=0;i<9;i++)s+=line(26,79+i*10,43,68+i*10)
  s+=line(43,58,43,160,'stroke-width="3"')
  for(let i=0;i<16;i++){
   let a=i/16,b=(i+1)/16
   for(let j=0;j<4;j++){
    const u=j/4,v=(j+1)/4
    s+=poly(pt(a,u,0),pt(b,u,0),pt(b,v,0),pt(a,v,0))
    s+=poly(pt(a,0,u),pt(b,0,u),pt(b,0,v),pt(a,0,v))
   }
  }
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){
   let u=i/4,v=(i+1)/4,a=j/4,b=(j+1)/4
   s+=poly(pt(1,u,a),pt(1,v,a),pt(1,v,b),pt(1,u,b))
  }
  s+=path('M322 16V85m-7-12 7 12 7-12',red+' stroke-width="3"')
  s+=path('M48 118 Q171 89 232 110 T294 132',red+' stroke-dasharray="5 4"')
  s+='<text x="334" y="35">F</text>'
 }else if(course===1){
  s+=path('M17 93H373m-9-5 9 5-9 5M36 174V10m-5 9 5-9 5 9')
  for(let j=0;j<10;j++){
   let d='M36 93'
   for(let i=1;i<85;i++){
    const t=i/84
    d+='L'+(36+320*t)+','+(93+Math.sqrt(t)*(57*Math.sin(t*7+j*3)+15*Math.sin(t*31+j)+9*Math.sin(t*105+j*81)))
   }
   s+=path(d,j===9?red+' stroke-width="2.6"':'opacity=".42"')
  }
  s+=line(242,18,242,170,dash)+'<text x="362" y="119">t</text>'
 }else if(course===3){
  for(const [x,y,rows] of [[22,45,4],[148,16,6],[278,65,4]]){
   const w=90
   s+=path('M'+x+' '+y+'h90v'+rows*20+'h-90Z','fill="var(--paper)" stroke-width="1.6"')
   s+=path('M'+x+' '+y+'h90v20h-90Z','fill="currentColor"')
   s+=line(x+23,y+20,x+23,y+20*rows)
   for(let j=1;j<rows;j++){
    s+=line(x,y+j*20,x+w,y+j*20)
    s+=line(x+32,y+j*20+10,x+47+(j*47+x)%34,y+j*20+10,'opacity=".55" stroke-width="2"')
   }
   s+=point(x+12,y+30,3.4,'var(--red)')
  }
  s+=path('M112 75H130V66H160M238 86H257V95H290',red+' stroke-width="2.5"')
  s+=point(160,66,3.4,'var(--red)')+point(290,95,3.4,'var(--red)')
  s+=path('M137 66l10-7m-10 7 10 7M248 86l-10-7m10 7-10 7',red+' stroke-width="2"')
 }else{
  const net=[4,6,5,3].map((n,i)=>Array.from({length:n},(_,j)=>[55+i*95,90+(j-(n-1)/2)*30]))
  for(let i=1;i<net.length;i++)for(const a of net[i-1])for(const b of net[i])s+=line(...a,...b,'opacity=".36"')
  for(const row of net)for(const p of row)s+=point(...p,7,'var(--paper)')
  const route=net.map((r,i)=>r[[1,3,1,1][i]])
  s+=path('M'+route.join('L'),red+' stroke-width="3"')
  for(const p of route)s+=point(...p,7,'var(--red)')
 }
 return '<svg aria-hidden="true" viewBox="0 0 390 180" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linejoin="round">'+s+'</svg>'
}
