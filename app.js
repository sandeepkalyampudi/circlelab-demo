'use strict';
const el=id=>document.getElementById(id), canvas=el('board'), ctx=canvas.getContext('2d');
let geo, fit=false, circle=null, solution=null, drag=null, selected=new Set(), error='';
const scale=30, origin=65, X=x=>origin+x*scale, Y=y=>700-X(y), blue='#2157d9', red='#df3544';
const fmt=n=>n==null?'—':n.toFixed(2);
function ring(c,r,color,width){
 if(!(r>0))return;
 ctx.beginPath();ctx.arc(X(c.x),Y(c.y),r*scale,0,2*Math.PI);ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();
}
function render(){
 let size=Math.round(canvas.clientWidth*devicePixelRatio)||700;
 if(canvas.width!==size)canvas.width=canvas.height=size;
 ctx.setTransform(size/700,0,0,size/700,0,0);ctx.clearRect(0,0,700,700);
 ctx.fillStyle='#f8faff';ctx.fillRect(42,42,616,616);
 ctx.font='15px system-ui';ctx.fillStyle='#61708d';ctx.textAlign='center';ctx.textBaseline='middle';
 for(let i of [0,5,10,15,19]){ctx.fillText(i,X(i),679);ctx.fillText(i,21,Y(i))}
 const c=fit?solution:circle, done=!fit&&drag===null&&circle&&circle.r>0;
 if(c)ring(c,c.r,blue,4);
 let count=0;
 if(done){for(let i=0;i<400;i++)count+=geo.marked(i);if(count){ring(c,geo.bound(0),red,1.5);ring(c,geo.bound(1),red,1.5)}}
 for(let i=0;i<400;i++){
  let on=fit?selected.has(i):done&&geo.marked(i);
  ctx.beginPath();ctx.arc(X(i%20),Y(Math.floor(i/20)),on?5.4:3.6,0,Math.PI*2);
  ctx.fillStyle=on?'#0000ff':'#979da8';ctx.fill();
 }
 el('raster').setAttribute('aria-pressed',!fit);el('fit').setAttribute('aria-pressed',fit);
 el('title').textContent=fit?'Best-fit circle':'Circle rasterization';
 el('hint').textContent=fit?'Select points on the grid. Tap a selected point again to remove it.':'Press and drag from the center. Release to highlight the circumference.';
 el('generate').hidden=!fit;
 let status=fit?(error||(solution?'Circle fitted to '+selected.size+' points.':selected.size<3?'Choose at least three non-collinear points.':'Press G or choose Fit circle.')):drag!==null?'Release to calculate the boundaries.':!done?'Draw a circle or try an example.':count?count+' points within half a grid step.':'No points within half a grid step.';
 el('msg').textContent=geo?status:'Loading geometry…';
 let rows=[['Center',c?'('+fmt(c.x)+', '+fmt(c.y)+')':'—'],['Radius',fmt(c?.r)]];
 if(fit)rows.push(['Selected',selected.size]);else rows.push(['Inner radius',fmt(count?geo.bound(0):null)],['Outer radius',fmt(count?geo.bound(1):null)]);
 el('data').innerHTML=rows.map(([a,b])=>'<div><dt>'+a+'</dt><dd>'+b+'</dd></div>').join('');
 el('legend').innerHTML='<span><i></i>'+(fit?'Fitted circle':'Original')+'</span><span><i class="dot"></i>'+(fit?'Selected':'Highlighted')+'</span>'+(fit?'':'<span><i class="red"></i>Boundaries</span>');
}
function point(e){let b=canvas.getBoundingClientRect();return {x:((e.clientX-b.left)*700/b.width-origin)/scale,y:((b.bottom-e.clientY)*700/b.height-origin)/scale}}
function toggle(i){if(geo.toggle(i))selected.add(i);else selected.delete(i);solution=null;error=''}
function cancel(){if(drag!==null){drag=null;circle=null}}
function mode(f){cancel();fit=f;render()}
function clearAll(){cancel();circle=solution=null;for(let i of selected)toggle(i);error='';render()}
function solve(){
 if(!fit||!geo)return;
 let code=geo.solve();
 solution=code===1?{x:geo.parameter(0),y:geo.parameter(1),r:geo.parameter(2)}:null;
 error=['','','Select at least three points.','These points lie on a line. Choose a point off the line.','No stable fit. Change the selection.'][code];render();
}
canvas.onpointerdown=e=>{
 if(!geo||e.button!==0||drag!==null)return;
 let p=point(e);
 if(fit){
  let x=Math.round(p.x),y=Math.round(p.y);
  if(x>=0&&y>=0&&x<20&&y<20&&Math.hypot(p.x-x,p.y-y)<=Math.min(.49,8*700/canvas.clientWidth/scale))toggle(y*20+x);
 }else{drag=e.pointerId;canvas.setPointerCapture(drag);circle={...p,r:0}}
 render();
};
canvas.onpointermove=canvas.onpointerup=e=>{
 if(e.pointerId!==drag)return;
 let p=point(e);circle.r=Math.hypot(p.x-circle.x,p.y-circle.y);
 if(e.type==='pointerup'){drag=null;geo.draw(circle.x,circle.y,circle.r)}
 render();
};
canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(e.pointerId===drag){cancel();render()}};
el('raster').onclick=()=>mode(false);el('fit').onclick=()=>mode(true);
el('clear').onclick=clearAll;el('generate').onclick=solve;
el('example').onclick=()=>{
 if(!geo)return;cancel();
 if(fit){for(let i of selected)toggle(i);for(let i of [89,112,153,194,253,292,309,286,245,184,145,106])toggle(i);solve()}
 else{circle={x:9.5,y:9.5,r:6.05};geo.draw(circle.x,circle.y,circle.r);render()}
};
window.onkeydown=e=>{if(e.ctrlKey||e.altKey||e.metaKey)return;switch(e.key.toLowerCase()){case '1':mode(false);break;case '2':mode(true);break;case 'g':solve();break;case 'c':clearAll()}};
window.onresize=render;render();
fetch('./geometry.wasm').then(r=>r.arrayBuffer()).then(b=>WebAssembly.instantiate(b)).then(({instance})=>{geo=instance.exports;render()}).catch(()=>el('msg').textContent='Could not load geometry. Refresh to retry.');
