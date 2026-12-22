(()=>{
'use strict'
const $=(s,root=document)=>root.querySelector(s), $$=(s,root=document)=>Array.from(root.querySelectorAll(s))
const body=document.body, menu=$('#menu'), home=body.classList.contains('home'), panel=$('#panel'), viewer=$('#viewer'), inside=$('.inside'), thumbs=$('.thumbs'), slides=$('.slides')
const reduce=matchMedia('(prefers-reduced-motion: reduce)'), behavior=()=>reduce.matches?'instant':'smooth'
const offline=location.protocol==='file:'||!!window.MILANO_OFFLINE
const goTo=(el,smooth=true)=>el?.scrollIntoView({block:'start',behavior:smooth?behavior():'instant'})
const fx=(el,frames,duration=350)=>el.animate(frames,{duration:reduce.matches?0:duration,easing:'cubic-bezier(.19,.75,.19,1)'})
const txt=(sel,root)=>$(sel,root)?.textContent||''
const fmt=n=>new Intl.NumberFormat('ru-RU',{maximumFractionDigits:2}).format(n)+' BYN'
for(const extra of $$('template[data-menu-template]'))extra.replaceWith(extra.content)
const cards=$$('.dish'),byId=new Map(cards.map(d=>[d.dataset.id,d]))
const query=$('#query'),tabs=$('.tabs'), headings=$$('.course h3'), groups=$$('.selection'),start=menu&&(home||body.dataset.page==='menu'?'all':menu.dataset.start)
// Editor's tasting list, not a sales ranking. Move existing cards, never copy them.
const featured=[]
const tasting=document.createElement('section')
if(menu){
 const ids=[
  '01a1a3ac-2b2c-7535-87e9-1fff2a8d2bb6', // Равиоли с креветкой и шалфеем
  '01a1a3ae-0b13-7c81-8036-d28f76f271d5', // Ризотто Помадоро с морепродуктами
  '01a1a3a3-99af-7e64-83d4-1fdd90b471f5', // Вителло Тоннато
  '01a1a3a7-7a37-7e38-8560-b34735e67f31', // Салат с креветками и авокадо
  '01a1a3a9-cb38-7115-ab35-4632140663e9', // Стейк Миньон с перечным соусом и бататом фри
  '01a1a3ae-ed67-7983-93aa-b661b488fc7a', // Маргарита
 ]
 for(const id of ids){
  const card=byId.get(id)
  if(!card)continue
  const anchor=document.createComment('menu-place')
  card.before(anchor)
  featured.push({card,anchor,kind:txt('h3',card.closest('.course'))})
 }
 tasting.className='course recommendations'
 tasting.hidden=true
 tasting.innerHTML='<h3>Что попробовать</h3><div class="tiles"></div>'
 $('.offerings').prepend(tasting)
 tabs.insertAdjacentHTML('afterbegin','<a href="/milano-preview/menu/" data-group="all" aria-label="Все разделы">Все · '+cards.length+'</a>')
 $('.catlist').insertAdjacentHTML('afterbegin','<a href="/milano-preview/menu/" data-group="all">Все разделы<small>'+cards.length+'</small></a>')
 const frame=document.createElement('div')
 frame.className='course-photo'
 const caption=document.createElement('div')
 caption.className='course-caption'
 $('#enlarge').before(frame)
 caption.append($('#kind'),$('#dishName'),$('#dishCost'))
 frame.append($('#enlarge'),caption)
}
function featureDishes(show){
 if(tasting.hidden===!show)return
 tasting.hidden=!show
 for(const {card,anchor} of featured){
  if(show)$('.tiles',tasting).append(card)
  else anchor.after(card)
 }
}
const norm=s=>s.toLowerCase().replaceAll('ё','е').replace(/[^a-zа-я0-9]+/g,' ').trim()
const mobile=matchMedia('(max-width:860px), (max-width:1000px) and (max-height:520px)')
const categoryTitle=$('.menu-head h1')?.textContent
const searchText=new Map(cards.map(d=>[d,norm(txt('.dish-name',d)+' '+txt('.desc',d))]))
const matching=value=>{
 const words=norm(value).split(' ').filter(Boolean)
 return cards.filter(d=>words.every(word=>searchText.get(d).includes(word)))
}
const dock=$('.dock')
let draft
if(menu){
 // Both the home page and the ten direct section links use the same menu.
 const searchButton=$('.tools [data-search]').cloneNode(true)
 searchButton.setAttribute('aria-controls','panel')
 searchButton.removeAttribute('aria-expanded')
 searchButton.setAttribute('aria-haspopup','dialog')
 const sectionsButton=$('.dock [data-menu]').cloneNode(true)
 sectionsButton.removeAttribute('data-menu')
 sectionsButton.dataset.open='categories'
 sectionsButton.lastChild.textContent='Разделы'
 const quick=document.createElement('div')
 quick.className='quick-menu'
 quick.append(sectionsButton,searchButton)
 dock.prepend(quick)
 const address=$('[data-open=loc]',dock)
 address.lastChild.textContent=''
 address.insertAdjacentHTML('beforeend','<span class="address-long">Как найти</span><span class="address-short">Адрес</span>')
 const sectionTrigger=$('.tools [data-open=categories]')
 sectionTrigger.insertAdjacentHTML('beforeend','<svg class="down" viewBox="0 0 16 16" aria-hidden="true" width="16" height="16"><path d="m3 6 5 5 5-5" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>')
 $('.search-summary').insertAdjacentHTML('beforebegin',
  '<div class="search-bar" hidden><button data-search></button><button data-clear aria-label="Сбросить поиск"></button></div>')
 $('.search-bar [data-search]').append($('svg',searchButton).cloneNode(true),document.createElement('span'))
 $('.search-bar [data-clear]').append($('.closer svg').cloneNode(true))
 inside.insertAdjacentHTML('beforeend',`
  <section data-view="search" hidden>
   <h2>Поиск по меню</h2>
   <form role="search">
    <label class="search-field"></label>
    <div class="search-buttons">
     <button type="button" class="btn outline" data-close>Отмена</button>
     <button class="btn" type="submit" aria-live="polite">Показать</button>
    </div>
   </form>
  </section>`)
 draft=query.cloneNode()
 draft.id='menu-search'
 draft.autocomplete='off'
 draft.maxLength=80
 $('.search-field').append($('.lookup svg').cloneNode(true),draft)
 draft.addEventListener('input',previewSearch)
 draft.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!e.isComposing){e.preventDefault();dismiss()}
 })
 $('.inside form').addEventListener('submit',e=>{
  e.preventDefault()
  const value=draft.value.trim()
  afterPanel(()=>applySearch(value,true))
 })
 panel.insertAdjacentHTML('beforeend',`
  <div class="panel-foot">
   <div class="dish-steps">
    <button data-dish-step="-1" aria-label="Предыдущее блюдо"></button>
    <button data-dish-step="1" aria-label="Следующее блюдо"></button>
   </div>
   <button class="btn return" data-close>К меню</button>
  </div>`)
 for(const button of $$('.dish-steps button')){
  button.append($('[data-step="'+button.dataset.dishStep+'"] svg').cloneNode(true))
 }
 const foot=$('.panel-foot')
 foot.append($('#choose'),$('[data-view=saved] .actions'))
 $('#dishName').setAttribute('aria-live','polite')
 $('.catlist').setAttribute('aria-label','Разделы меню')
 for(const b of $$('[data-open],.look')){
  b.setAttribute('aria-haspopup','dialog')
  b.setAttribute('aria-controls','panel')
 }
}
function previewSearch(){
 const value=draft.value.trim(), count=matching(value).length
 $('[data-view=search] [type=submit]').textContent=!value?'К меню':count?'Показать · '+count:'Ничего не нашли'
}
function fitSearch(){
 const viewport=window.visualViewport
 if(!viewport||panel.dataset.screen!=='search'||viewport.scale!==1)return
 panel.style.setProperty('--keyboard',Math.max(0,innerHeight-viewport.height-viewport.offsetTop)+'px')
 panel.style.setProperty('--available',viewport.height+'px')
}
window.visualViewport?.addEventListener('resize',fitSearch)
window.visualViewport?.addEventListener('scroll',fitSearch)
const emit=(event,params={})=>window.dispatchEvent(new CustomEvent('milano',{detail:{event,...params}}))
const photoList=$$('.exhibit button[data-gallery] > img').map(img=>[
 img.dataset.defer||img.getAttribute('src'),img.alt,null,img.dataset.thumbSrc
])
let current=start, selected, layers=[], dialogFocus, flashTimer, viewIndex=0, gesture
const hydrate=img=>{if(!img.dataset.defer)return;img.src=img.dataset.defer;delete img.dataset.defer}
if('IntersectionObserver' in window){
 const io=new IntersectionObserver(entries=>{
  for(const entry of entries)if(entry.isIntersecting){io.unobserve(entry.target);hydrate(entry.target)}
 },{rootMargin:'165px'})
 $$('img[data-defer]:not([src])').forEach(img=>io.observe(img))
}else $$('img[data-defer]:not([src])').forEach(hydrate)
const favorites=new Set()
try{for(const key of JSON.parse(localStorage.getItem('milano-list-v1')||'[]'))if(byId.has(key)) favorites.add(key)}catch{}
const flags=()=>{
 body.classList.toggle('scrolled',!home||scrollY>$('.hero')?.offsetHeight*.44)
 if(menu){
  const rect=menu.getBoundingClientRect()
  const visible=!home||rect.top<innerHeight*.45&&rect.bottom>110
  body.classList.toggle('menu-visible',visible)
 }
 body.classList.toggle('end',scrollY+innerHeight>=body.offsetHeight-45)
}
addEventListener('scroll',flags,{passive:true});addEventListener('resize',flags);flags()
const pageFor=(n)=>offline?'#menu-'+n:'/milano-preview/menu/'+(n==='all'?'':n+'/')
const writeState=(group)=>{if(history.state?.section!==group||location.search)history.pushState({section:group},'',pageFor(group))}
function setGroup(id,push=false,scroll=false){
 if(!menu)return
 const previous=current
 current=id==='all'||groups.some(g=>g.dataset.section===id)?id:start
 resetSearch()

 $$('.catlist a').forEach(a=>{
  if(a.dataset.group===current)a.setAttribute('aria-current','true')
  else a.removeAttribute('aria-current')
 })
 $$('.tabs a').forEach(tab=>{
  if(tab.dataset.group===current){
   tab.setAttribute('aria-current','true')
   tabs.scrollTo({left:tab.offsetLeft-(tabs.clientWidth-tab.offsetWidth)/2,behavior:behavior()})
  }else tab.removeAttribute('aria-current')
 })
 if(push)writeState(current)
 if(scroll)goTo(menu)
 if(previous!==current){revealItems($('.selection.current'));emit('menu_view',{category:current})}
}
function resetSearch(){
 if(!query)return
 query.value=''
 query.closest('.lookup').hidden=true
 $('.tools [data-search]').setAttribute('aria-expanded','false')
 $('.search-bar').hidden=true
 rememberCategory()
 $('.search-summary').hidden=true
 tabs.hidden=false
 cards.forEach(d=>d.hidden=false)
 $$('.selection .course,.selection .tiles,.selection .rows').forEach(s=>s.hidden=false)
 featureDishes(current==='all')
 headings.forEach(h=>h.classList.toggle('visually',current!=='all'&&h.closest('.selection').children.length===1))
 groups.forEach(g=>g.classList.toggle('current',current==='all'||g.dataset.section===current))
}
function runSearch(){
 featureDishes(false)
 const result=new Set(matching(query.value))
 for(const d of cards)d.hidden=!result.has(d)
 $$('.selection .rows,.selection .tiles,.selection .course').forEach(g=>g.hidden=!$('.dish:not([hidden])',g))
 groups.forEach(g=>g.classList.toggle('current',!!$('.dish:not([hidden])',g)))
 headings.forEach(h=>h.classList.remove('visually'))
 tabs.hidden=true
 const stats=$('.search-summary');stats.hidden=false;stats.toggleAttribute('data-empty',!result.size)
 stats.textContent=result.size?'Найдено в меню · '+result.size:'Ничего не нашли. Попробуйте другое название.'
 $('.search-bar').hidden=false
 $('.search-bar span').textContent='«'+query.value+'» · '+result.size
 const title=$('.menu-head h1')
 if(title)title.textContent='Поиск по меню'
}
function searchURL(value){
 const url=new URL(location.href)
 if(value)url.searchParams.set('q',value)
 else url.searchParams.delete('q')
 return url
}
function applySearch(value,push=false,scroll=true){
 if(!value)resetSearch()
 else{
  query.value=value
  query.closest('.lookup').hidden=false
  $('.tools [data-search]').setAttribute('aria-expanded','true')
  runSearch()
 }
 if(push&&location.search!==searchURL(value).search)
  history.pushState({section:current},'',searchURL(value))
 if(scroll)goTo(menu,false)
}
query?.addEventListener('input',()=>{
 runSearch()
 history.replaceState({section:current},'',searchURL(query.value))
 if(menu.getBoundingClientRect().top < -120)goTo(menu,false)
})
function toggleSearch(){
 if(!query)return
 if(mobile.matches){show('search');return}
 if(!query.closest('.lookup').hidden){applySearch('',true);return}
 query.closest('.lookup').hidden=false
 $('.tools [data-search]').setAttribute('aria-expanded','true')
 goTo(menu,false);query.focus({preventScroll:true});runSearch()
}
function savedState(){
 cards.forEach(d=>$('.save',d).setAttribute('aria-pressed',favorites.has(d.dataset.id)))
 $$('[data-count]').forEach(n=>{n.hidden=!favorites.size;n.textContent=favorites.size})
 if(selected&&$('#choose')){
  const has=favorites.has(selected.dataset.id)
  const text=has?'Убрать из выбора':'Добавить в мой выбор'
  $('#choose span').textContent=text
  $('#choose').setAttribute('aria-label',text)
  $('#choose').setAttribute('aria-pressed',String(has))
  $('#choose').classList.toggle('on',has)
 }
}
function toggle(id,notice=false){
 favorites.has(id)?favorites.delete(id):favorites.add(id)
 try{localStorage.setItem('milano-list-v1',JSON.stringify([...favorites]))}catch{}
 savedState()
 if(notice){const el=$('#message');el.textContent=favorites.has(id)?'Добавлено в «Мой выбор»':'Убрано из выбора';el.classList.add('active');clearTimeout(flashTimer);flashTimer=setTimeout(()=>el.classList.remove('active'),1450)}
}
function drawSaved(){
 const list=$('#list');list.replaceChildren()
 $('.panel-foot .sum')?.remove()
 let sum=0
 favorites.forEach(key=>{
  const d=byId.get(key),row=document.createElement('div'), item=document.createElement('button'),remove=document.createElement('button')
  row.className='savedline'
  const img=$('img',d)
  if(img){
   if(img.dataset.defer)hydrate(img)
   const thumb=img.cloneNode()
   thumb.alt=''
   item.append(thumb)
  }
  item.dataset.savedDish=key
  const label=document.createElement('span');label.textContent=txt('.dish-name',d);item.append(label)
  const amt=document.createElement('small');amt.textContent=txt('.price',d);item.append(amt)
  remove.dataset.del=key;remove.setAttribute('aria-label','Убрать '+txt('.dish-name',d));remove.textContent='−'
  row.append(item,remove);list.append(row);sum+=Number(d.dataset.cost)
 })
 if(favorites.size){
  const total=document.createElement('div');total.className='sum';total.innerHTML='<span>Итого</span><strong>'+fmt(sum)+'</strong>';$('.panel-foot').insertBefore(total,$('.panel-foot .actions'))
 }
 const sub=document.createElement('p');sub.textContent=favorites.size?'По одной порции каждого блюда. Заказ можно сделать у официанта.':'Отмечайте блюда сердечком. Здесь появятся ваш список и сумма.';list.append(sub)
}
function detail(id){
 selected=byId.get(id)
 const img=$('img',selected);$('#enlarge').hidden=!img
 if(img){
  if(!img.hasAttribute('src')&&img.dataset.defer)hydrate(img)
  const big=img.cloneNode()
  big.id='big';big.loading='eager';big.decoding='sync'
  $('#big').replaceWith(big)
  if(img.dataset.full){
   const high=new Image();high.src=img.dataset.full
   high.decode().then(()=>{if(big.isConnected)big.src=high.src}).catch(()=>{})
  }
 }
 const rows=layers.at(-1).rows
 $('#kind').textContent=featured.find(item=>item.card===selected)?.kind||txt('h3',selected.closest('.course'))
 $('#kind').dataset.position=(rows.indexOf(selected)+1)+' / '+rows.length
 $('#dishName').textContent=txt('.dish-name',selected)
 $('#dishText').textContent=txt('.desc',selected);$('#dishText').hidden=!$('#dishText').textContent
 const cost=document.createElement('strong')
 cost.textContent=txt('.price',selected)
 const portion=document.createElement('span')
 portion.textContent=txt('.weight',selected)
 $('#dishCost').replaceChildren(portion,cost)
 savedState()
}
function moveDish(step){
 const state=layers.at(-1)
 if(state?.kind!=='dish'||state.rows.length<2||waitingBack||leaving)return
 const n=state.rows.indexOf(selected)
 state.key=state.rows[(n+step+state.rows.length)%state.rows.length].dataset.id
 detail(state.key)
 panel.setAttribute('aria-label',txt('#dishName'))
 inside.scrollTop=0
 if(!reduce.matches){
  const block=$('[data-view=dish]')
  block.getAnimations().forEach(a=>a.cancel())
  fx(block,[{opacity:.54,transform:'translateX('+step*30+'px)'},{opacity:1,transform:'none'}],190)
 }
}
function syncFoot(kind){
 panel.dataset.screen=kind
 const hasBack=layers.length>1
 const back=$('.panel-foot .return')
 back.textContent=hasBack?(layers.at(-2).kind==='saved'?'К выбору':'Назад'):kind==='dish'?'К меню':'Закрыть'
 $('#choose').hidden=kind!=='dish'
 $('.dish-steps').hidden=kind!=='dish'||layers.at(-1).rows.length<2
 $('.panel-foot .actions').hidden=kind!=='saved'
 back.hidden=kind==='saved'||kind==='search'
 $('.panel-foot').hidden=kind==='search'
}
function rememberCategory(){
 const first=$('.menu-head h1')
 if(!first)return
 first.textContent=current==='all'?'Меню и цены':current===start?categoryTitle:txt('.tabs [data-group="'+current+'"]')
}
let activeMotion,leaving=false,waitingBack=false,afterClose=null
function stopMotion(){
 activeMotion?.cancel()
 activeMotion=null
}
function revealItems(group){
 if(reduce.matches||!group)return
 const cards=$$('.dish:not([hidden])',group).slice(0,8)
 cards.forEach((card,i)=>{
  card.getAnimations().forEach(a=>a.cancel())
  card.animate([{transform:'translate3d(0,13px,0)',opacity:.18},{transform:'none',opacity:1}],
   {duration:395,delay:Math.min(i,5)*27,easing:'cubic-bezier(.16,.76,.21,1)',fill:'backwards'})
 })
}
function showState(state){
 const {kind,key,scroll}=state
 if(kind==='photo'){
  const items=state.items
  viewIndex=state.index||0;slides.replaceChildren();thumbs.replaceChildren()
  slides.style.transform=''
  thumbs.hidden=items.length<2
  items.forEach(([src,alt,id,thumbnail],n)=>{
   const f=document.createElement('figure'),i=document.createElement('img')
   if(thumbnail&&thumbnail!==src)i.onerror=()=>{i.onerror=null;i.src=thumbnail}
   i.loading=Math.abs(viewIndex-n)<2?'eager':'lazy';i.src=src;i.alt=alt;f.append(i);slides.append(f)
   if(items.length>1){
    const t=document.createElement('button');t.dataset.thumb=String(n)
    t.setAttribute('aria-label',alt)
    const ti=document.createElement('img'),card=byId.get(id),pic=card && $('img',card)
    ti.alt='';ti.src=thumbnail||pic?.dataset.defer||pic?.src||src
    t.append(ti);thumbs.append(t)
   }
  })
  $$('[data-step]').forEach(btn=>btn.hidden=items.length<2)
  if(!viewer.open)viewer.showModal()
  slides.scrollTo({left:viewIndex*slides.clientWidth,behavior:'instant'});viewerLabel(false)
  fx(viewer,[{opacity:.08},{opacity:1}],220);return
 }
 if(viewer.open)viewer.close()
 const first=!panel.open
 stopMotion();panel.style.transform='';panel.classList.remove('leaving')
 if(menu)syncFoot(kind)
 if(kind==='search'){draft.value=query.value;previewSearch()}
 if(kind==='saved'){
  const key=state.trigger?.dataset.savedDish
  drawSaved()
  if(key)state.trigger=$$('[data-saved-dish]').find(b=>b.dataset.savedDish===key)||$('[data-saved-dish]')
 }
 if(kind==='dish')detail(key)
 $$('[data-view]').forEach(v=>v.hidden=v.dataset.view!==kind)
 const target=$('[data-view="'+kind+'"]')
 panel.setAttribute('aria-label',txt('h2',target)||'Навигация')
 $('[data-prev]').hidden=layers.length<2
 if(first)panel.showModal()
 if(kind==='search'){draft.focus({preventScroll:true});draft.select();fitSearch()}
 else if(state.trigger?.isConnected&&target.contains(state.trigger))state.trigger.focus({preventScroll:true})
 else panel.focus({preventScroll:true})
 inside.scrollTop=scroll||0
 if(reduce.matches)return
 const wide=!mobile.matches
 if(first){
  const frames=wide?[{transform:'translateY(25px) scale(.93)',opacity:.05},{opacity:1,offset:.49},{transform:'none',opacity:1}]:
   [{transform:'translate3d(0,100%,0)'},{transform:'translate3d(0,0,0)'}]
  activeMotion=panel.animate(frames,{duration:wide?340:425,easing:'cubic-bezier(.18,.84,.21,1)'})
 }else{
  activeMotion=fx(target,[{opacity:.1,transform:'translateY(10px)'},{opacity:1,transform:'none'}],230)
 }
}
function show(kind,props={}){
 if(waitingBack||leaving)return
 if(!layers.length)dialogFocus=document.activeElement
 else{
  layers.at(-1).scroll=inside.scrollTop
  layers.at(-1).trigger=document.activeElement
 }
 if(kind==='dish'){
  const source=byId.get(props.key)
  const saved=layers.at(-1)?.kind==='saved'
  const inGroup=d=>d.closest('.selection')===source.closest('.selection')
  props.rows=saved?Array.from(favorites,id=>byId.get(id)):
   $$('.offerings .dish').filter(d=>tabs.hidden ? !d.hidden : current==='all'||inGroup(d))
  if(!props.rows.includes(source))props.rows=cards.filter(inGroup)
 }
 history.pushState({...history.state,milanoPanel:true},'',location.href)
 const state={kind,...props};layers.push(state)
 showState(state)
}
function dismiss(all=false){
 if(!layers.length||waitingBack||leaving)return
 if(history.state?.milanoPanel){
  waitingBack=true
  history.go(all?-layers.length:-1)
 }else finish()
}
function previousLayer(){
 waitingBack=false
 const last=layers.pop(),prev=layers.at(-1)
 if(last.kind==='photo'){
  const key=last.items[viewIndex]?.[2]
  if(key&&prev.kind==='dish'&&prev.key!==key){prev.key=key;detail(key);inside.scrollTop=0;panel.setAttribute('aria-label',txt('#dishName'))}
  viewer.close()
  return
 }
 showState(prev)
}
function finish(){
 if(leaving)return
 waitingBack=false;leaving=true;layers=[]
 const callback=afterClose;afterClose=null
 const done=()=>{
  stopMotion()
  if(viewer.open)viewer.close()
  if(panel.open)panel.close()
  panel.style.transform='';panel.classList.remove('leaving')
  leaving=false
  if(!callback)dialogFocus?.focus?.({preventScroll:true})
  // Run after the browser restores the previous history entry's scroll position.
  if(callback)requestAnimationFrame(callback)
 }
 if(reduce.matches||!panel.open){done();return}
 if(viewer.open)viewer.close()
 const from=getComputedStyle(panel).transform,opacity=getComputedStyle(panel).opacity
 stopMotion()
 panel.classList.add('leaving')
 const wide=!mobile.matches
 const end=wide?{opacity:0,transform:'translateY(18px) scale(.96)'}:{transform:'translateY(104%)'}
 activeMotion=panel.animate([{transform:from,opacity},end],{duration:wide?185:panel.style.transform?180:265,easing:'cubic-bezier(.42,0,.7,.42)',fill:'forwards'})
 activeMotion.onfinish=done
}
function afterPanel(callback){
 if(!layers.length){callback();return}
 afterClose=callback;dismiss(true)
}
addEventListener('popstate',e=>{
 // Back from a photo or the reservation panel returns to the previous sheet.
 if(layers.length){
  if(layers.length>1&&e.state?.milanoPanel)previousLayer()
  else finish()
  return
 }
 if(e.state?.milanoPanel){history.replaceState({section:current},'',location.href);return}
 if(menu){
  setGroup(e.state?.section||start)
  applySearch(new URLSearchParams(location.search).get('q'),false,false)
 }
})
for(const el of [panel,viewer]){
 el.addEventListener('cancel',e=>{e.preventDefault();dismiss()})
 el.addEventListener('click',e=>{if(e.target===el&&!gesture)dismiss()})
}
function viewerLabel(animate=true){
 const showing=slides.children[viewIndex];if(!showing)return
 $('.viewer-foot p').textContent=(slides.children.length>1?(viewIndex+1)+' / '+slides.children.length+' · ':'')+$('img',showing).alt
 if(thumbs.hidden)return
 const focus=thumbs.children[viewIndex]
 if(!focus)return
 for(const thumb of thumbs.children)thumb.setAttribute('aria-current',thumb===focus?'true':'false')
 thumbs.scrollTo({left:focus.offsetLeft+focus.offsetWidth/2-thumbs.clientWidth/2,behavior:animate?behavior():'instant'})
}
function jump(box,n){box.scrollTo({left:box.clientWidth*n,behavior:behavior()})}
function step(n){jump(slides,(viewIndex+n+slides.children.length)%slides.children.length)}
slides.addEventListener('scroll',()=>{
 const next=Math.round(slides.scrollLeft/slides.clientWidth)||0
 if(next!==viewIndex&&slides.children[next]){viewIndex=next;viewerLabel()}
},{passive:true})
addEventListener('resize',()=>{if(viewer.open)slides.scrollTo({left:viewIndex*slides.clientWidth,behavior:'instant'})})
addEventListener('keydown',e=>{
 if(['ArrowRight','ArrowLeft'].includes(e.key)){
  const direction=e.key==='ArrowRight'?1:-1
  if(viewer.open){e.preventDefault();step(direction)}
  else if(panel.open&&layers.at(-1)?.kind==='dish'){e.preventDefault();moveDish(direction)}
 }
 if(e.key==='Escape'&&!panel.open&&!viewer.open&&query&&!query.closest('.lookup').hidden)applySearch('',true)
})
function drag(area,target,lock){
 let startX,startY,t,dx,dy,moving,oriented,turn
 area.addEventListener('touchstart',e=>{
   t=0;turn=false
   if(e.touches.length!==1||window.visualViewport?.scale>1.01||e.target.closest('input'))return
   startX=e.touches[0].clientX;startY=e.touches[0].clientY;t=performance.now();dx=0;dy=0;moving=false;oriented=false
 },{passive:true})
 area.addEventListener('touchmove',e=>{
   if(!t||e.touches.length!==1||leaving||waitingBack)return
   dx=e.touches[0].clientX-startX;dy=e.touches[0].clientY-startY
   if(!oriented&&Math.hypot(dx,dy)>7){
    turn=area===inside&&layers.at(-1)?.kind==='dish'&&Math.abs(dx)>Math.abs(dy)*1.4
    oriented=true;moving=Math.abs(dy)>Math.abs(dx)*1.3&&(lock||dy>0&&inside.scrollTop<1)
   }
   if(turn){if(e.cancelable)e.preventDefault();return}
   if(!moving)return
   if(e.cancelable)e.preventDefault()
   if(target===panel&&activeMotion?.playState==='running'){return}
   const step=target===panel?Math.max(0,dy):dy
   target.style.transform='translate3d(0,'+step+'px,0)'
   gesture=true
 },{passive:false})
 const done=(e)=>{
   if(!t)return
   const velocity=Math.abs(dy)/(performance.now()-t||1)
   t=0
   if(turn&&e.type==='touchend'&&Math.abs(dx)>44&&Math.abs(dx)>Math.abs(dy)*1.4){
    moveDish(dx<0?1:-1);return
   }
   if(!moving)return
   const from=target.style.transform
   setTimeout(()=>gesture=false,60)
   if(e.type==='touchend'&&(target!==panel||dy>0)&&(Math.abs(dy)>90||Math.abs(dy)>27&&velocity>.51)){
    if(target===slides){
     fx(slides,[{transform:from},{transform:'translateY('+(dy>0?'':'-')+'100%)'}],190).finished.then(()=>{slides.style.transform='';dismiss()})
    }else dismiss()
   }else{target.style.transform='';fx(target,[{transform:from},{transform:'none'}],205)}
 }
 area.addEventListener('touchend',done);area.addEventListener('touchcancel',done)
}
drag($('.handle'),panel,true);drag(inside,panel,false);drag(slides,slides,true)
function click(e){
 const b=e.target.closest('button,a')
 if(!b||e.ctrlKey||e.shiftKey||e.metaKey||e.altKey||e.button>0)return
 const p=b.dataset
 if(b.href?.startsWith('tel:'))emit('phone_click')
 if(p.event)emit(p.event)
 if(p.dishStep){moveDish(Number(p.dishStep));return}
 if(p.open){e.preventDefault();show(p.open);return}
 if(p.close!=null||p.prev!=null){dismiss();return}
 if(p.top!=null&&(home||!b.href)){e.preventDefault();afterPanel(()=>window.scrollTo({top:0,behavior:behavior()}));return}
 if(p.menu!=null&&isMenu()){
  e.preventDefault()
  const rect=menu.getBoundingClientRect()
  if(b.closest('.dock')&&rect.top<70&&rect.bottom>180){show('categories');return}
  afterPanel(()=>{goTo(menu);emit('menu_view',{category:current})});return
 }
 if(p.hall!=null&&$('#hall')){e.preventDefault();afterPanel(()=>goTo($('#hall')));return}
 if(p.group){e.preventDefault();afterPanel(()=>setGroup(p.group,true,true));return}
 if(p.sample){show('dish',{key:p.sample});return}
 if(p.gallery!=null){show('photo',{items:photoList,index:Number(p.gallery)});return}
 if(p.thumb!=null){jump(slides,Number(p.thumb));return}
 if(p.roll){
  const rail=$('.exhibit'),step=rail.children[1].offsetLeft-rail.children[0].offsetLeft
  const to=rail.scrollLeft+Number(p.roll)*step
  const max=rail.scrollWidth-rail.clientWidth
  rail.scrollTo({left:rail.scrollLeft>=max-2&&p.roll==='1'?0:rail.scrollLeft<2&&p.roll==='-1'?max:to,behavior:behavior()});return
 }
 if(p.step){step(+p.step);return}
 if(p.clear!=null){applySearch('',true);return}
 if(p.search!=null){toggleSearch();return}
 if(p.del){
  const index=$$('[data-del]').indexOf(b)
  toggle(p.del);drawSaved()
  const next=$$('[data-del]')
  ;(next[index]||next.at(-1)||$('.panel-foot [data-close]:not([hidden])')).focus({preventScroll:true})
  return
 }
 if(p.savedDish){show('dish',{key:p.savedDish});return}
 if(b.id==='choose'){toggle(selected.dataset.id);return}
 if(b.id==='enlarge'){
  const withPhotos=layers.at(-1).rows.filter(d=>$('img',d))
  if(!withPhotos.includes(selected))withPhotos.push(selected)
  const items=withPhotos.map(d=>{const img=$('img',d);return [img.dataset.full||img.src,img.alt,d.dataset.id,img.dataset.defer||img.src]})
  show('photo',{index:withPhotos.indexOf(selected),items});return
 }
 const d=b.closest('.dish')
 if(!d)return
 if(b.classList.contains('save'))toggle(d.dataset.id,true)
 else show('dish',{key:d.dataset.id})
}
function isMenu(){return !!menu}
document.addEventListener('click',click)
if(menu){
 savedState()
 if(offline&&location.hash.startsWith('#menu-')){setGroup(location.hash.slice(6));goTo(menu,false)}
 else setGroup(current)
 const term=new URLSearchParams(location.search).get('q')
 if(term)applySearch(term.slice(0,80),false,false)
}
if(history.state?.milanoPanel)history.replaceState({section:current},'',location.href)

})()

