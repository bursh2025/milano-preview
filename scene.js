// The fork pivots at the bite. The two ribbons are drawn behind the food
// with independent inertia so both endpoints stay attached during gestures.
;(()=>{
 const root=document.querySelector('.service')
 if(!root)return
 const plate=root.querySelector('.plate'), fork=root.querySelector('.fork'), tip=root.querySelector('.gesture')
 const canvas=root.querySelector('canvas'), ctx=canvas.getContext('2d',{alpha:true})
 const still=matchMedia('(prefers-reduced-motion: reduce)')
 const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n))
 const axes={x:{},y:{},turn:{},tail:{}}
 let W,H,S,px,py,restX,restY,low,visible=true,frame=0,last=0,hold=null,intro=0,hoverX=0,hoverY=0
 const move=(a,x)=>{a.to=x}
 const snap=(a,x)=>{a.v=0;a.p=x;a.to=x}
 function updateAxis(a,dt,k,d){
   a.v+=((a.to-a.p)*k-d*a.v)*dt
   a.p+=a.v*dt
   if(Math.abs(a.v)<.05&&Math.abs(a.to-a.p)<.025){snap(a,a.to);return false}
   return true
 }
 function measure(){
   W=root.clientWidth;H=root.clientHeight;S=fork.offsetWidth
   if(!W||!H)return
   // CSS centres the plate with a transform on compact screens.
   // Canvas coordinates must include that translation, even after rotation.
   const bounds=root.getBoundingClientRect(), dish=plate.getBoundingClientRect()
   const P=dish.width*W/bounds.width
   px=(dish.left-bounds.left)*W/bounds.width+.475*P
   py=(dish.top-bounds.top+dish.height*.48)*H/bounds.height
   restX=fork.offsetLeft+S*.2
   restY=clamp(fork.offsetTop,S*.142,H-.48*P)
   low=Math.max(restY+H*.08,py-S*.21)
   const scale=Math.min(devicePixelRatio||1,2)
   canvas.width=Math.round(W*scale);canvas.height=Math.round(H*scale);ctx.setTransform(scale,0,0,scale,0,0)
   snap(axes.x,restX);snap(axes.y,restY);snap(axes.turn,0);snap(axes.tail,0)
   redraw();react()
 }
 function redraw(){
   const x=axes.x.p,y=axes.y.p,t=axes.turn.p,drift=axes.tail.p
   fork.style.transform='translate3d('+(x-restX)+'px,'+(y-fork.offsetTop-S*.18)+'px,0) rotate('+t+'rad)'
   ctx.clearRect(0,0,W,H)
   const s=Math.sin(t),c=Math.cos(t)
   for(const i of [1,-1]){
     const lx=i===1?.022:-.049,ly=.065
     const a=x+S*(lx*c-ly*s),b=y+S*(lx*s+ly*c)
     const end=px+S*(i===1?.022:-.062)
     const h=py-b
     if(h<=3)continue
     const u=S*(i===1?.013:.015),wave=clamp(1-h/H,.18,1)
     const cx=a+drift+wave*i*S*.047,ex=end-drift*.6-i*S*.12*wave
     ctx.lineCap='round'
     // Narrow specular edge, diffuse gold centre, and the shaded side.
     for(const [offset,width,color] of [[0,1.08,'#8e3908'],[-.06,.87,'#d76e0e'],[-.15,.62,'#ee951e'],[-.24,.32,'#ffc347'],[-.28,.104,'#ffe584']]){
       const z=offset*u
       ctx.beginPath()
       ctx.moveTo(a+z,b)
       ctx.bezierCurveTo(cx+z,b+h*.56,ex+z,b+h*.85,end+z,py)
       ctx.strokeStyle=color;ctx.lineWidth=u*width;ctx.stroke()
     }
   }
 }
 function render(now){
   frame=0
   if(!visible||document.hidden||still.matches)return
   const dt=clamp((now-last)/1000,.002,.033);last=now
   const {x,y,turn,tail}=axes
   let moving=false
   for(let n=0;n<3;n++){
    const grabbed=!!hold
    const a=updateAxis(x,dt/3,grabbed?505:61,grabbed?42:15)
    const b=updateAxis(y,dt/3,grabbed?540:66,grabbed?43:14.5)
    move(turn,clamp((restY-y.p)*.33/H-x.v*.025/W,-.115,.13))
    move(tail,clamp(-x.v*.075-y.v*.023,-S*.12,S*.12))
    const c=updateAxis(turn,dt/3,98,17)
    const d=updateAxis(tail,dt/3,86,10)
    moving=a||b||c||d
   }
   redraw()
   if(moving)wake()
 }
 function wake(){
   if(!frame&&visible&&!document.hidden&&!still.matches)frame=requestAnimationFrame(render)
 }
 function react(){
   if(!W||!H||hold||intro||still.matches)return
   const scroll=clamp(window.scrollY/root.parentElement.offsetHeight,0,1)
   move(axes.x,restX+S*(.041*hoverX+.41*scroll*scroll))
   move(axes.y,restY+H*hoverY*.09-(restY+.15*H)*scroll)
   wake()
 }
 function lift(replay){
   if(still.matches){if(replay)root.parentElement.querySelector('.special').click();return}
   clearTimeout(intro)
   if(replay)root.classList.add('touched')
   for(const [a,pos] of [[axes.x,px-.012*S],[axes.y,low]]){
    if(replay)move(a,pos)
    else snap(a,pos)
   }
   if(!replay){snap(axes.turn,-.12);redraw()}
   intro=setTimeout(()=>{intro=0;react()},replay?525:165);wake()
 }
 fork.addEventListener('pointerdown',e=>{
   if(!e.isPrimary||e.button!==0||still.matches)return
   e.preventDefault();fork.setPointerCapture(e.pointerId)
   clearTimeout(intro);intro=0
   hold={id:e.pointerId,x:e.clientX,y:e.clientY,ax:axes.x.p,ay:axes.y.p,dragged:false}
 })
 fork.addEventListener('pointermove',e=>{
   if(!hold||e.pointerId!==hold.id)return
   const dx=e.clientX-hold.x,dy=e.clientY-hold.y
   if(Math.hypot(dx,dy)>4){hold.dragged=true;root.classList.add('touched')}
   move(axes.x,clamp(hold.ax+dx,restX-.052*S,restX+.14*S))
   move(axes.y,clamp(hold.ay+dy,Math.min(restY,.113*S),low));wake()
 })
 function end(e){
   if(!hold||e.pointerId!==hold.id)return
   const dragged=hold.dragged;hold=null
   if(!dragged&&e.type==='pointerup')lift(true)
   else react()
 }
 for(const evt of ['pointerup','pointercancel','lostpointercapture'])fork.addEventListener(evt,end)
 fork.addEventListener('click',e=>{if(!e.detail||still.matches)lift(true)})
 tip.addEventListener('click',()=>lift(true))
 const hero=root.parentElement
 hero.addEventListener('pointermove',e=>{
   if(hold||e.pointerType!=='mouse'||!visible)return
   const b=hero.getBoundingClientRect()
   hoverX=(e.clientX/b.width-.5)*2;hoverY=((e.clientY-b.top)/b.height-.5)*2
   react()
 })
 hero.addEventListener('pointerleave',()=>{hoverX=0;hoverY=0;react()})
 addEventListener('scroll',()=>{if(visible)react()},{passive:true})
 document.addEventListener('visibilitychange',react)
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible)react()}).observe(root)
 const observer=new ResizeObserver(measure)
 observer.observe(root)
 observer.observe(plate)
 observer.observe(fork)
 window.addEventListener('resize',measure,{passive:true})
 still.addEventListener('change',measure)
 measure()
 Promise.all([plate,fork].map(n=>n.querySelector('img').decode())).then(()=>{
   if(!still.matches&&!hold&&visible&&scrollY<45&&!root.classList.contains('touched'))lift(false)
 }).catch(()=>{})
})()

