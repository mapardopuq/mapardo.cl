(()=>{
'use strict';
const dlg=el('aim'),video=el('rear'),needle=el('needle'),ring=el('ring'),motion=el('motion'),distance=el('distance'),note=el('note');
let session=0,stream=null,heartbeat=0,listener=null,packet=null,target=null,started=0,frame=0;
const clamp=x=>Math.min(1,Math.max(-1,x));
function sky(){
 const ms=Date.now(),z=new Date(ms-10800000).toISOString(),year=Number(z.slice(0,4));
 el('skyTime').textContent='Punta Arenas · '+z.slice(11,16)+' h';
 if(year<2026||year>2029)return null;
 const days=(ms-Date.UTC(2026,11,31,4))/86400000;
 const [,ra,s,c]=coords[coords.length-1],u=(88.68382287+days*360.98564736629)%360*R-ra;
 const e=-c*sin(u),n=cl*s-sl*c*cos(u),up=sl*s+cl*c*cos(u);
 const az=(Math.atan2(e,n)/R+360)%360,alt=Math.asin(clamp(up))/R;
 el('dest').textContent='Carina · Rumbo '+Math.round(az)%360+'° · Altura '+Math.round(alt)+'°';
 // Magnetic declination in Punta Arenas, local approximation WMM2025 for 2026–29.
 const dec=(12.5982-.096*(ms-Date.UTC(2026,0,1))/(365.25*864e5))*R;
 return [e*cos(dec)-n*sin(dec),n*cos(dec)+e*sin(dec),up];
}
function offset([alpha,beta,gamma],[east,north,up],turn){
 // Inverse intrinsic Z-X'-Y'' rotation. The rear camera looks along -Z.
 const a=alpha*R,b=beta*R,g=gamma*R,t=turn*R;
 const x=cos(a)*east+sin(a)*north,y=-sin(a)*east+cos(a)*north;
 const top=cos(b)*y+sin(b)*up,z=-sin(b)*y+cos(b)*up;
 const right=cos(g)*x-sin(g)*z,front=-sin(g)*x-cos(g)*z;
 return [right*cos(t)-top*sin(t),right*sin(t)+top*cos(t),Math.acos(clamp(front))/R];
}
function show(msg){if(motion.textContent!==msg)motion.textContent=msg}
function paint(){
 frame=0;if(!packet||!target||!stream||!dlg.open)return;
 const [x,y,angle]=offset(packet.values,target,window.screen.orientation?.angle??window.orientation??0);
 const hit=angle<=5;
 ring.dataset.ok=hit?'yes':'no';
 needle.toggleAttribute("hidden",hit);
 const direction=Math.atan2(x,y)/R;
 needle.style.transform='rotate('+direction+'deg)';
 const words=['Sube un poco','Apunta arriba a la derecha','Mueve a la derecha','Apunta abajo a la derecha','Baja un poco','Apunta abajo a la izquierda','Mueve a la izquierda','Apunta arriba a la izquierda'];
 show(hit?'Ahí está tu pedacito de cielo':angle>176?'Gira hacia el otro lado':words[(Math.round(direction/45)+8)%8]);
 const line=hit?'Dirección aproximada de Carina':'Faltan unos '+Math.round(angle)+'°';
 if(distance.textContent!==line)distance.textContent=line;
}
function refresh(){
 target=sky();
 if(!target){fail('Fecha fuera de rango','El visor admite fechas de 2026 a 2029.');return}
 if(!packet||performance.now()-packet.when>4500){
  if(performance.now()-started>4500)fail('Sin señal de la brújula','Prueba en Chrome para Android con los sensores habilitados. También puedes usar la Cruz del Sur en el mapa.');
  return;
 }
 paint();
}
function stop(){
 session++; clearInterval(heartbeat); cancelAnimationFrame(frame);frame=0;
 if(listener)window.removeEventListener('deviceorientationabsolute',listener);
 listener=null; packet=null;
 if(stream)stream.getTracks().forEach(t=>t.stop());
 stream=null; video.srcObject=null; needle.setAttribute("hidden","");ring.dataset.ok='no';
}
function close(){stop();if(dlg.open)dlg.close()}
function fail(title,msg){
 stop();show(title);distance.textContent='';note.textContent=msg;el('returnSky').hidden=false;
}
async function begin(){
 if(dlg.open)return;
 stop();const id=session;dlg.showModal();dlg.scrollTop=0;
 el('returnSky').hidden=true;el('dest').textContent='';distance.textContent='';
 show('Esperando la cámara…');note.textContent='Permite el uso de la cámara y, si se solicita, el acceso a los sensores de orientación.';
 target=sky();
 if(!target){fail('Fecha fuera de rango','El visor admite fechas de 2026 a 2029.');return}
 if(!window.isSecureContext||!navigator.mediaDevices?.getUserMedia){fail('Cámara no disponible','Abre esta página en Chrome para Android con una conexión HTTPS.');return}
 if(!('ondeviceorientationabsolute' in window)){
  fail('Sin orientación absoluta','Este navegador no ofrece una brújula compatible. Puedes orientarte con la Cruz del Sur en el mapa.');return;
 }
 try{
  const D=window.DeviceOrientationEvent;
  if(typeof D?.requestPermission==='function'&&await D.requestPermission(true)!=='granted')throw new Error('permiso');
  if(session!==id)return;
  const media=await navigator.mediaDevices.getUserMedia({video:{facingMode:{exact:'environment'}},audio:false});
  if(session!==id){media.getTracks().forEach(t=>t.stop());return}
  stream=media;
  const track=stream.getVideoTracks()[0];
  track.onended=()=>{if(session===id)fail('Cámara desconectada','Vuelve al mapa y prueba otra vez.')};
  video.srcObject=media;await video.play();if(id!==session)return;
  show('Buscando el norte…');note.textContent='Guía aproximada. La brújula puede desviarse cerca de metales o imanes. La cámara no distingue el píxel.';
  started=performance.now();
  listener=e=>{
   const values=[e.alpha,e.beta,e.gamma];
   if(id!==session||!e.absolute||!values.every(Number.isFinite))return;
   packet={values,when:performance.now()};
   if(!frame)frame=requestAnimationFrame(paint);
  };
  window.addEventListener('deviceorientationabsolute',listener);
  heartbeat=setInterval(refresh,1000);refresh();
 }catch(err){
  if(id!==session)return;
  if(err.name==='NotAllowedError'||err.message==='permiso')fail('Permiso no concedido','Puedes seguir con el mapa o permitir la cámara y los sensores en el navegador.');
  else fail('No se pudo abrir la cámara trasera','Cierra otras aplicaciones que usen la cámara y vuelve a probar en Chrome para Android.');
 }
}
el('pointSky').onclick=begin;el('endSky').onclick=el('returnSky').onclick=close;
dlg.addEventListener('cancel',e=>{e.preventDefault();close()});
dlg.addEventListener('close',()=>{if(!dlg.open)stop()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&dlg.open)close()});
window.addEventListener('pagehide',close);
})();
