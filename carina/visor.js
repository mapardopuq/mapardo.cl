const el=id=>document.getElementById(id), ctx=el('chart').getContext('2d'),R=Math.PI/180,cos=Math.cos,sin=Math.sin,lat=-53.16*R,sl=sin(lat),cl=cos(lat),C='#ffcf81',T='#8fe3e4',PI=Math.PI;
const coords=stars.map(([i,a,d,m,b])=>[i,R*a,sin(d*R),cos(d*R),m,b]);
const stamp=()=>new Date(Date.now()-10800000).toISOString();
const chart=el('chart'),wrapAz=x=>((x%360)+360)%360,limitAlt=x=>Math.max(0,Math.min(85,x));
let exploration=null,trackingCenter=null,drag=null,redrawFrame=0;
function queueDraw(){if(!redrawFrame)redrawFrame=requestAnimationFrame(()=>{redrawFrame=0;update()})}
function manualCenter(){if(!trackingCenter)return false;if(!exploration)exploration={...trackingCenter};return true}
function returnCarina(){if(redrawFrame){cancelAnimationFrame(redrawFrame);redrawFrame=0}exploration=null;update()}
el('backCarina').onclick=returnCarina;
chart.addEventListener('pointerdown',e=>{
 if(!e.isPrimary||e.button!==0||!trackingCenter||drag)return;
 drag={id:e.pointerId,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,active:false};
 chart.setPointerCapture(e.pointerId);
});
chart.addEventListener('pointermove',e=>{
 if(!drag||drag.id!==e.pointerId)return;
 const total=Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY);
 if(!drag.active&&total<4)return;
 if(!drag.active){if(!manualCenter())return;drag.active=true;chart.classList.add('is-dragging')}
 const bounds=chart.getBoundingClientRect(),scaleX=720/Math.max(1,bounds.width),scaleY=600/Math.max(1,bounds.height);
 const dx=(e.clientX-drag.x)*scaleX,dy=(e.clientY-drag.y)*scaleY;
 drag.x=e.clientX;drag.y=e.clientY;
 exploration.az=wrapAz(exploration.az-dx*.115/Math.max(.32,cos(exploration.alt*R)));
 exploration.alt=limitAlt(exploration.alt+dy*.115);
 queueDraw();
});
function endDrag(e){if(!drag||drag.id!==e.pointerId)return;drag=null;chart.classList.remove('is-dragging');if(chart.hasPointerCapture(e.pointerId))chart.releasePointerCapture(e.pointerId);if(redrawFrame){cancelAnimationFrame(redrawFrame);redrawFrame=0;update()}}
chart.addEventListener('pointerup',endDrag);chart.addEventListener('pointercancel',endDrag);chart.addEventListener('lostpointercapture',endDrag);
chart.addEventListener('keydown',e=>{
 if(e.key==='Home'){e.preventDefault();returnCarina();return}
 if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)||!manualCenter())return;
 e.preventDefault();const step=e.shiftKey?15:5;
 if(e.key==='ArrowLeft')exploration.az=wrapAz(exploration.az-step);
 if(e.key==='ArrowRight')exploration.az=wrapAz(exploration.az+step);
 if(e.key==='ArrowUp')exploration.alt=limitAlt(exploration.alt+step);
 if(e.key==='ArrowDown')exploration.alt=limitAlt(exploration.alt-step);
 update();
});

function setdt(d,t){el('date').value=d;el('clock').value=t;update()}
el('now').onclick=()=>{let z=stamp();setdt(z.slice(0,10),z.slice(11,16))};
el('start').onclick=()=>setdt('2026-12-31','01:00');
el('winter').onclick=()=>setdt('2027-06-01','20:00');
el('evening').onclick=()=>{let z=stamp();setdt(z.slice(0,10),'23:30')};
el('slider').oninput=()=>{let v=+el('slider').value;el('clock').value=[Math.floor(v/60),v%60].map(n=>String(n).padStart(2,'0')).join(':');update()};
el('date').oninput=el('clock').oninput=update;
function label(x,y,s,c='#f6f4eb',z=20,a='center'){ctx.textAlign=a;ctx.font='600 '+(z*1.16)+'px system-ui';ctx.lineWidth=5;ctx.strokeStyle='#0b1b30';ctx.lineJoin='round';ctx.strokeText(s,x,y);ctx.fillStyle=c;ctx.fillText(s,x,y)}
function circ(x,y,r,c,w=0){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);if(w){ctx.lineWidth=w;ctx.strokeStyle=c;ctx.stroke()}else{ctx.fillStyle=c;ctx.fill()}}
function path(P,c,w=1,d=[]){ctx.beginPath();ctx.setLineDash(d);P.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke();ctx.setLineDash([])}
function update(){
let d=el('date').value,h=el('clock').value;if(!d||!h||!el('date').validity.valid||!el('clock').validity.valid){
 trackingCenter=null;el('backCarina').disabled=true;
 el('local').textContent='Elige una fecha y una hora válidas';
 el('chart').hidden=true;el('chart').style.display='none';el('bear').textContent=el('height').textContent='—';
 el('guide').textContent='El visor admite fechas de 2026 a 2029.';el('dark').textContent='';return;
}
el('chart').style.display='block';el('chart').hidden=false;
if(h.length>5)h=h.slice(0,5);
let time=Date.parse(d+'T'+h+':00-03:00'),days=(time-Date.UTC(2026,11,31,4))/864e5,lst=((88.68382287+days*360.98564736629)%360)*R;
const [hour,min]=h.split(':').map(Number);el('slider').value=hour*60+min;
el('local').textContent=d.split('-').reverse().join('/')+'  ·  '+h+' h';
function horizon(a,s,c){
 let u=lst-a,up=sl*s+cl*c*cos(u),north=cl*s-sl*c*cos(u),east=-c*sin(u);
 return [Math.asin(up)/R,(Math.atan2(east,north)/R+360)%360]
}
let [i,ar,ds,dc]=coords[coords.length-1],[alt,az]=horizon(ar,ds,dc);
trackingCenter={az,alt:Math.max(20,alt-8)};const view=exploration||trackingCenter,viewAz=view.az,viewAlt=view.alt,cen=viewAlt*R,cc=cos(cen),sc=sin(cen);
function proj(a,b,clip=true){
 a*=R;b=(b-viewAz)*R;let ca=cos(a),sa=sin(a),z=sa*sc+ca*cc*cos(b);if(clip&&z<.45)return [-2000,-2000];let u=990/(1+z);return [360+u*ca*sin(b),300-u*(sa*cc-ca*sc*cos(b))]
}
const names=['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSO','SO','OSO','O','ONO','NO','NNO'];
const bearing=x=>Math.round(x)%360+'° · '+names[Math.round(x/22.5)%16],isManual=!!exploration;
el('bearLabel').textContent=isManual?'RUMBO DEL CENTRO':'RUMBO DESDE EL NORTE';el('heightLabel').textContent=isManual?'ALTURA DEL CENTRO':'ALTURA EN EL CIELO';
const modeLabel=isManual?'Explorando el cielo':'Siguiendo a Carina';if(el('mapMode').textContent!==modeLabel)el('mapMode').textContent=modeLabel;
el('backCarina').disabled=!isManual;el('bear').textContent=bearing(isManual?viewAz:az);el('height').textContent=Math.round(isManual?viewAlt:alt)+'°';
let jd=time/864e5-10957.5,g=(357.529+.98560028*jd)*R,L=(280.459+.98564736*jd+1.915*sin(g)+.020*sin(2*g))*R,eps=23.436*R,sd=sin(eps)*sin(L),sol=horizon(Math.atan2(cos(eps)*sin(L),cos(L)),sd,Math.sqrt(1-sd*sd))[0];
el('dark').textContent=sol>-.85?'Todavía hay luz de día. Usa el control de hora para buscar un cielo más oscuro.':sol>-6?'El cielo está muy claro todavía. Prueba con otro horario.':sol>-12?'Hay luz de crepúsculo. Busca primero las estrellas más brillantes.':sol>-18?'El Sol está a más de 12° bajo el horizonte. Busca un lugar despejado, lejos de luces directas.':'Noche astronómica. Si las nubes y la Luna lo permiten, busca la franja de la Vía Láctea.';
ctx.setTransform(2,0,0,2,0,0);let sky=ctx.createLinearGradient(0,0,0,600);sky.addColorStop(0,'#060e21');sky.addColorStop(.8,'#133451');sky.addColorStop(1,'#244e67');ctx.fillStyle=sky;ctx.fillRect(0,0,720,600);
for(let a=10;a<90;a+=10){let arc=[];for(let b=-80;b<=80;b++)arc.push(proj(a,viewAz+b,false));path(arc,'#bdd8f433',1,[3,6]);const [x,y]=proj(a,viewAz);if(y>48&&y<555)label(21,y+6,a+'°','#adcce2',17,'left')}
let pts={};
for(let [k,r,s,c,m,B] of coords){let [a,b]=horizon(r,s,c);let [x,y]=proj(a,b);pts[k]=[x,y];if(!k||x<0||x>720||y<0||y>600||a<0)continue;
 let rad=Math.max(.55,4.5*Math.pow(10,-.16*(m-1)));let color=B>1.1?'#ffd09e':B>0.45?'#fff1d1':'#d2edff';
 ctx.globalAlpha=Math.min(1,1.55-.17*m);if(m<2.5){ctx.shadowColor='#94cbff';ctx.shadowBlur=15}circ(x,y,rad,color);ctx.shadowBlur=0;ctx.globalAlpha=1}
// Draw the visible horizon with continuous projected coordinates (no off-screen
// sentinel values). Close the ground polygon below its two actual endpoints.
if(isManual?viewAlt<45:alt<41){
 let hz=[];for(let b=-90;b<=90;b++)hz.push(proj(0,viewAz+b,false));
 const first=hz[0],last=hz[hz.length-1],bottom=1300;
 ctx.beginPath();ctx.moveTo(...first);for(let j=1;j<hz.length;j++)ctx.lineTo(...hz[j]);
 ctx.lineTo(last[0],bottom);ctx.lineTo(first[0],bottom);ctx.closePath();
 // The illustration is strictly clipped to the existing geometric ground.
 // It is inspired by Magallanes, not an actual topographic panorama.
 ctx.save();
 ctx.clip();
 function horizonY(x){
  let k=1;while(k<hz.length-1&&hz[k][0]<x)k++;
  const a=hz[k-1],b=hz[k],f=(x-a[0])/(b[0]-a[0]);
  return a[1]+(b[1]-a[1])*Math.max(0,Math.min(1,f));
 }
 const water=cos((viewAz-125)*R)>.38,phase=viewAz*R;
 const grad=ctx.createLinearGradient(0,0,0,600);
 grad.addColorStop(0,water?'#648b90':'#879078');
 grad.addColorStop(.66,water?'#486f76':'#61725e');
 grad.addColorStop(1,water?'#2d555f':'#384c3b');
 ctx.fillStyle=grad;ctx.fillRect(0,0,720,600);
 // Layered vector ridges: small distant ranges, a lower shoreline or steppe.
 function ripple(x,period,offset){return Math.abs(sin(x/period+phase+offset))}
 function ridge(color,depth,amplitude,period,offset){
  ctx.beginPath();for(let x=0;x<=720;x+=8){
   const y=horizonY(x)+depth+amplitude*(.65*ripple(x,period,offset)+.35*ripple(x,period*.43,offset+1.2));
   x?ctx.lineTo(x,y):ctx.moveTo(x,y);
  }
  ctx.lineTo(720,bottom);ctx.lineTo(0,bottom);ctx.closePath();ctx.fillStyle=color;ctx.fill();
 }
 ridge(water?'#3a565a':'#46594d',3,17,33,.7);
 ridge(water?'#254b57':'#35483a',water?23:30,water?5:19,water?51:43,2.1);
 if(water){
  for(let row=0;row<6;row++){
   let wave=[];for(let x=0;x<=720;x+=9)wave.push([x,horizonY(x)+32+row*17+1.4*sin(x/21+phase+row)]);
   path(wave,row%2?'#8eb7b655':'#b5d0c64d',1.4);
  }
 }else{
  ridge('#293e32',63,26,52,4.1);
  // A few short bunches of steppe grass; no animated or invented landmarks.
  for(let k=0;k<24;k++){
   const x=13+k*31,y=horizonY(x)+86+(k%4)*13;
   if(y<595)path([[x-4,y-5],[x,y],[x+2,y-9],[x,y],[x+5,y-3]],'#a5aa795e',1.2);
  }
 }
 const middle=horizonY(360);
 if(middle<510)label(360,middle+25,water?'Agua · ilustración':'Tierra · ilustración','#f3e4bd',13);
 ctx.restore();
 path(hz,'#f4ce9c',1.5);
}
let cr=[60718,61084,59747,62434],p=pts[0],ax=pts[60718],dx=p[0]-ax[0],dy=p[1]-ax[1],length=Math.hypot(dx,dy);
const valid=q=>q&&q.every(Number.isFinite)&&q[0]!==-2000&&q[1]!==-2000;
const visible=(q,pad=0)=>valid(q)&&q[0]>-pad&&q[0]<720+pad&&q[1]>-pad&&q[1]<600+pad;
const line=(q,r,col,w,dash=[])=>{if(valid(q)&&valid(r))path([q,r],col,w,dash)};
line(ax,pts[61084],T,2.6);line(pts[59747],pts[62434],T,2.6);line(pts[71683],pts[68702],T,1.7,[5,7]);line(pts[68702],pts[62434],T,1.7,[5,7]);
if(valid(ax)&&valid(p)&&length>0)line(ax,[p[0]-dx*28/length,p[1]-dy*28/length],C,2,[4,6]);
for(let k of cr)if(visible(pts[k],10))circ(...pts[k],10,T,1.4);
let cross=cr.map(k=>pts[k]).filter(valid),cx=cross.reduce((v,q)=>v+q[0],0)/Math.max(1,cross.length),cy=cross.reduce((v,q)=>v+q[1],0)/Math.max(1,cross.length);
let cxLabel=cx,cyLabel=cy+68;
if((valid(p)&&Math.abs(cyLabel-p[1])<48)||ax[1]>cy+8)cyLabel=cy-68;
if(cross.length>=2&&visible([cx,cy],20)&&cyLabel>18&&cyLabel<592)label(Math.max(85,Math.min(630,cxLabel)),cyLabel,'Cruz del Sur',T,23);
if(visible(ax,0)){let sdX=ax[0]-cx,sdY=ax[1]-cy;label(ax[0]+(sdX>=0?19:-19),ax[1]+(sdY>=0?21:-15),'Acrux','#dfecff',20,sdX>=0?'left':'right')}
let aC=pts[71683];if(aC[0]>75&&aC[0]<646&&aC[1]>35&&aC[1]<525&&Math.abs(aC[0]-360)>110&&Math.abs(aC[1]+36-cyLabel)>25)label(aC[0],aC[1]+36,'Alfa Centauri','#d6ecff',19);
if(visible(p,18)){let [x,y]=p;circ(x,y,19,C,2.5);for(let [u,v] of [[1,0],[-1,0],[0,1],[0,-1]])path([[x+u*13,y+v*13],[x+u*26,y+v*26]],C,2.5);circ(x,y,3,C);const yy=y+(cy<y-40 || (Math.abs(cx-x)<190 && cy<y)?56:-39);label(Math.max(56,Math.min(664,x)),Math.max(25,Math.min(565,yy)),'Carina',C,26)}
if(isManual){path([[348,300],[358,300],[358,310]],'#bde5ef88',1.4);path([[372,300],[362,300],[362,290]],'#bde5ef88',1.4);circ(360,300,3,'#bde5ef88')}
path([[56,548],[56,538],[142,538],[142,548]],'#adcee0',1.5);label(99,528,'10°','#adcee0',17);
label(360,578,(isManual?'Centro ':'Rumbo ')+Math.round(isManual?viewAz:az)%360+'°   ·   '+names[Math.round((isManual?viewAz:az)/22.5)%16],C,21);
const dir=['a la derecha','abajo a la derecha','hacia abajo','abajo a la izquierda','a la izquierda','arriba a la izquierda','hacia arriba','arriba a la derecha'][(Math.round(Math.atan2(dy,dx)*4/PI)+8)%8];
if(isManual)el('guide').innerHTML=visible(p,0)?'Explorando el cielo. <strong>Carina está visible</strong>, marcada en dorado. Pulsa "Volver a Carina" para recentrar.':'Explorando el cielo. <strong>Carina está fuera del mapa:</strong> rumbo '+bearing(az)+', altura '+Math.round(alt)+'°. Pulsa "Volver a Carina" para recuperarla.';
else el('guide').innerHTML='Busca <strong>Acrux</strong> en la Cruz del Sur. Desde ahí, mira <strong>'+dir+'</strong> hasta la marca dorada. Son unos 14°, casi un puño y medio con el brazo extendido.';
}
el('now').click();
