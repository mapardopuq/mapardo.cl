const el=id=>document.getElementById(id), ctx=el('chart').getContext('2d'),R=Math.PI/180,cos=Math.cos,sin=Math.sin,lat=-53.16*R,sl=sin(lat),cl=cos(lat),C='#ffcf81',T='#8fe3e4',PI=Math.PI;
const coords=stars.map(([i,a,d,m,b])=>[i,R*a,sin(d*R),cos(d*R),m,b]);
const stamp=()=>new Date(Date.now()-10800000).toISOString();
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
let [i,ar,ds,dc]=coords[coords.length-1],[alt,az]=horizon(ar,ds,dc),cen=Math.max(20,alt-8)*R,cc=cos(cen),sc=sin(cen);
function proj(a,b,clip=true){
 a*=R;b=(b-az)*R;let ca=cos(a),sa=sin(a),z=sa*sc+ca*cc*cos(b);if(clip&&z<.45)return [-2000,-2000];let u=990/(1+z);return [360+u*ca*sin(b),300-u*(sa*cc-ca*sc*cos(b))]
}
const names=['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSO','SO','OSO','O','ONO','NO','NNO'];
el('bear').textContent=Math.round(az)%360+'° · '+names[Math.round(az/22.5)%16];el('height').textContent=Math.round(alt)+'°';
let jd=time/864e5-10957.5,g=(357.529+.98560028*jd)*R,L=(280.459+.98564736*jd+1.915*sin(g)+.020*sin(2*g))*R,eps=23.436*R,sd=sin(eps)*sin(L),sol=horizon(Math.atan2(cos(eps)*sin(L),cos(L)),sd,Math.sqrt(1-sd*sd))[0];
el('dark').textContent=sol>-.85?'Todavía hay luz de día. Usa el control de hora para buscar un cielo más oscuro.':sol>-6?'El cielo está muy claro todavía. Prueba con otro horario.':sol>-12?'Hay luz de crepúsculo. Busca primero las estrellas más brillantes.':sol>-18?'El Sol está a más de 12° bajo el horizonte. Busca un lugar despejado, lejos de luces directas.':'Noche astronómica. Si las nubes y la Luna lo permiten, busca la franja de la Vía Láctea.';
ctx.setTransform(2,0,0,2,0,0);let sky=ctx.createLinearGradient(0,0,0,600);sky.addColorStop(0,'#060e21');sky.addColorStop(.8,'#133451');sky.addColorStop(1,'#244e67');ctx.fillStyle=sky;ctx.fillRect(0,0,720,600);
for(let a=10;a<90;a+=10){let arc=[];for(let b=-80;b<=80;b++)arc.push(proj(a,az+b,false));path(arc,'#bdd8f433',1,[3,6]);const [x,y]=proj(a,az);if(y>48&&y<555)label(21,y+6,a+'°','#adcce2',17,'left')}
let pts={};
for(let [k,r,s,c,m,B] of coords){let [a,b]=horizon(r,s,c);let [x,y]=proj(a,b);pts[k]=[x,y];if(!k||x<0||x>720||y<0||y>600||a<0)continue;
 let rad=Math.max(.55,4.5*Math.pow(10,-.16*(m-1)));let color=B>1.1?'#ffd09e':B>0.45?'#fff1d1':'#d2edff';
 ctx.globalAlpha=Math.min(1,1.55-.17*m);if(m<2.5){ctx.shadowColor='#94cbff';ctx.shadowBlur=15}circ(x,y,rad,color);ctx.shadowBlur=0;ctx.globalAlpha=1}
// Draw the visible horizon with continuous projected coordinates (no off-screen
// sentinel values). Close the ground polygon below its two actual endpoints.
if(alt<41){
 let hz=[];for(let b=-90;b<=90;b++)hz.push(proj(0,az+b,false));
 const first=hz[0],last=hz[hz.length-1],bottom=1300;
 ctx.beginPath();ctx.moveTo(...first);for(let j=1;j<hz.length;j++)ctx.lineTo(...hz[j]);
 ctx.lineTo(last[0],bottom);ctx.lineTo(first[0],bottom);ctx.closePath();
 ctx.fillStyle='#081527';ctx.fill();
 path(hz,'#f4ce9c',1.3);
}
let cr=[60718,61084,59747,62434],p=pts[0],ax=pts[60718],dx=p[0]-ax[0],dy=p[1]-ax[1],length=Math.hypot(dx,dy);
path([ax,pts[61084]],T,2.6);path([pts[59747],pts[62434]],T,2.6);path([pts[71683],pts[68702],pts[62434]],T,1.7,[5,7]);path([ax,[p[0]-dx*28/length,p[1]-dy*28/length]],C,2,[4,6]);
for(let k of cr)circk(k);function circk(k){circ(...pts[k],10,T,1.4)}
let cx=cr.reduce((v,k)=>v+pts[k][0],0)/4,cy=cr.reduce((v,k)=>v+pts[k][1],0)/4;
const tag=(x,y,word,c,size=21)=>{let left=x>360;label(Math.max(left?165:12,Math.min(left?702:555,x+(left?-25:25))),y+6,word,c,size,left?'right':'left')};
let cxLabel=cx,cyLabel=cy+68;
if(Math.abs(cyLabel-p[1])<48 || ax[1]>cy+8)cyLabel=cy-68;
label(Math.max(85,Math.min(630,cxLabel)),cyLabel,'Cruz del Sur',T,23);
let sdX=ax[0]-cx,sdY=ax[1]-cy;
label(ax[0]+(sdX>=0?19:-19),ax[1]+(sdY>=0?21:-15),'Acrux','#dfecff',20,sdX>=0?'left':'right');
let aC=pts[71683];if(aC[0]>75&&aC[0]<646&&aC[1]>35&&aC[1]<525&&Math.abs(aC[0]-360)>110&&Math.abs(aC[1]+36-cyLabel)>25)label(aC[0],aC[1]+36,'Alfa Centauri','#d6ecff',19);
let [x,y]=p;circ(x,y,19,C,2.5);for(let [u,v] of [[1,0],[-1,0],[0,1],[0,-1]])path([[x+u*13,y+v*13],[x+u*26,y+v*26]],C,2.5);circ(x,y,3,C);label(x,y+(cy<y-40 || (Math.abs(cx-x)<190 && cy<y)?56:-39),'Carina',C,26);
path([[56,548],[56,538],[142,538],[142,548]],'#adcee0',1.5);label(99,528,'10°','#adcee0',17);
label(360,578,'Rumbo '+Math.round(az)%360+'°   ·   '+names[Math.round(az/22.5)%16],C,21);
const dir=['a la derecha','abajo a la derecha','hacia abajo','abajo a la izquierda','a la izquierda','arriba a la izquierda','hacia arriba','arriba a la derecha'][(Math.round(Math.atan2(dy,dx)*4/PI)+8)%8];
el('guide').innerHTML='Busca <strong>Acrux</strong> en la Cruz del Sur. Desde ahí, mira <strong>'+dir+'</strong> hasta la marca dorada. Son unos 14°, casi un puño y medio con el brazo extendido.';
}
el('now').click();
