'use strict';
const $=(s,o=document)=>o.querySelector(s), $$=(s,o=document)=>[...o.querySelectorAll(s)];
const main=$('#content'), modal=$('dialog'), ease='cubic-bezier(.20,.74,.18,1)', reduce=matchMedia('(prefers-reduced-motion: reduce)');
const lang=s=>s?`<span lang="en">${s}</span>`:'', bi=(a,b)=>a+lang(b);
const two=n=>String(n).padStart(2,'0');
const side='<svg viewBox="0 0 32 22" aria-hidden="true"><path d="M1 11H30M20 1L30 11 20 21" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>';
const name=p=>p.en?bi(p.zh,p.en):`<b class="proper-name" lang="en">${p.zh}</b>`;
const projectID=id=>work.find(p=>p.id===id);
let base='',opened=null,items=[],anchor=null;
function motion(el,frames,duration=530){
 if(reduce.matches||!el?.animate) return;
 return el.animate(frames,{duration,easing:ease});
}
const workControl=$('.work-control');
// Only the artwork inside the print margins belongs in the frame.
const artClass=id=>id==='signposts-poster'?'print-area':'';
function cover(p,i,list,heading='h2',eager=i<3){
 const title=name(p)+(p.en?'':`<small>${bi(p.type,p.typEn)}</small>`);
 // Preserve panoramas and film posters in every filtered grid.
 const hasWideCover=columns=>{
  const start=i-i%columns;
  return list.slice(start,start+columns).some(item=>item.wide);
 };
 const shape=[1,2,3].filter(hasWideCover).map(n=>'wide-'+n).join(' ');
 return `<a id="p-${p.id}" class="work-cover ${shape}" href="#project/${p.id}">
  <span class="cover-art"><img draggable="false" src="${media[p.cover??p.imgs[0][0]]}" alt="" ${eager&&!location.hash.startsWith('#project/')?'':'loading="lazy"'}></span>
  <${heading} class="cover-title">${title}</${heading}>
 </a>`;
}
// Shared projects have one reader. List primary works first within each filter.
const categories=Object.keys(groups).filter(key=>key!=='all');
const primary=Object.fromEntries(categories.map(key=>[key,work.filter(p=>p.group===key)]));
const groupedWork=Object.fromEntries(categories.map(key=>[
 key,primary[key].concat(work.filter(p=>p.alsoIn?.includes(key)))
]));
// All lists each project in its primary section. Only filters include secondary matches.
const allWork=categories.flatMap(key=>primary[key]);
const workIn=group=>group==='all'?allWork:groupedWork[group];
function workSections(){
 return categories.map((key,section)=>{
  const projects=primary[key];
  const cards=projects.map((p,i)=>cover(p,i,projects,'h3',section===0&&i<3));
  return `<section class="work-section" aria-labelledby="category-${key}">
   <h2 id="category-${key}">${bi(...groups[key])}</h2>
   <div class="work-grid">${cards.join('')}</div>
  </section>`;
 }).join('');
}
function workPath(group){
 return group!=='all'&&Object.hasOwn(groups,group)?'work/'+group:'work';
}
function workPage(group){
 const links=Object.entries(groups).map(([key,[zh,en]])=>{
  const count=workIn(key).length;
  return `<a href="#${workPath(key)}" ${group===key?'aria-current="page"':''} aria-label="${zh} / ${en} (${count})">
   <span>${zh}</span>${lang(en)}<sup>${count}</sup>
  </a>`;
 });
 workControl.innerHTML=`<button class="back-to-grid" type="button">${side}${bi('返回作品','Back to work')}</button>`;
 $('.back-to-grid',workControl).onclick=closeCurrent;
 return `<div class="work-index">
  <h1>${bi('作品','Work')} — ${bi(...groups[group])}</h1>
  <div class="work-options" role="navigation" aria-label="作品分类 / Work categories">${links.join('')}</div>
  ${group==='all'?workSections():`<div class="work-grid">${items.map(cover).join('')}</div>`}
 </div>`;
}
const copy=(a,b)=>`<p class="prose">${bi(a,b)}</p>`;
const acheMark='<img class="ache-mark" src="media/ache.svg" alt="ACHE">';
const labMark='<img class="studio-name" src="media/ache-lab.svg" alt="ACHE LAB">';
function homePage(){
 return `<article class="philosophy">
  <div class="statement">
   <div class="studio-id">
    ${labMark}
    <p class="studio-description">${bi('跨学科设计工作室','Interdisciplinary Design Studio')}</p>
   </div>
   <div class="principle">
    <h1>${bi('因痛而感知，因感知而创造。','Perceiving through pain, creating through perception.')}</h1>
    <div class="meaning">
     <p>在英文里，<span lang="en">ache</span> 既指持续的痛感，也指一种强烈而持久的渴望。<br>我们留意日常生活中的不便，也倾听人们想要改变的事。设计就从这份「不满足」开始。</p>
     <p lang="en">An ache can be a lingering pain or a deep, persistent longing.<br> We notice everyday frustrations and listen to what people wish were different. That discontent is where design begins.</p>
    </div>
   </div>
   <section class="framework" aria-labelledby="framework-title">
    <h2 id="framework-title">${acheMark}<span>${bi('工作方法','Framework')}</span></h2>
    <ul class="methods">${methods.map(([title,word,zh,en])=>`<li>
     <h3>${bi(title,word)}</h3>
     <p>${bi(zh,en)}</p>
    </li>`).join('')}</ul>
   </section>
  </div>
  <p class="home-slogan"><span class="slogan-lead"><span>我不得劲</span><b>！</b><span>不得劲就做</span><b>！</b></span><span>爱要不要<br>不要拉倒</span></p>
 </article>`;
}
const founders=[
 {role:['创始人','Founder'],members:[
  {zh:'阿辰',en:'Chen',school:['中国美术学院','China Academy of Art'],photo:{src:'media/team-chen.jpg',width:1710,height:960}}
 ]},
 {role:['联合创始人','Co-founders'],members:[
  {zh:'俞洲',en:'Yu Zhou',school:['中国美术学院','China Academy of Art'],photo:{src:'media/team-yu-zhou-hd.webp',width:1675,height:939}},
  {zh:'彬宁',en:'Binning',school:['浙江理工大学','Zhejiang Sci-Tech University'],photo:{src:'media/team-binning.webp',width:1052,height:830}},
  {zh:'蛋蛋',en:'Dandan',school:['浙江理工大学','Zhejiang Sci-Tech University'],photo:{src:'media/team-dandan.webp',width:1280,height:1707,position:'50% 14%'}}
 ]}
];
function teamPage(){
 return `<article class="directory people">${founders.map(({role,members},i)=>{
  const heading=i===0?'h1':'h2';
  return `<section class="team-group" aria-labelledby="role-${i}">
   <${heading} class="role" id="role-${i}">${bi(...role)}</${heading}>
   ${members.map(person=>`<div class="person-info">
    ${person.photo
     ? `<img class="person-photo" src="${person.photo.src}" alt="${person.zh} / ${person.en}" width="${person.photo.width}" height="${person.photo.height}"${person.photo.position?` style="object-position:${person.photo.position}"`:''}>`
     : '<div class="person-photo" aria-hidden="true"></div>'}
    <p class="person-name">${bi(person.zh,person.en)}</p>
    ${person.school?`<p class="education">${bi(...person.school)}</p>`:''}
   </div>`).join('')}
  </section>`;
 }).join('')}</article>`;
}

// Show the object before its packaging, using the existing project photographs.
const pendantPhotos=[100,98,'craft-1','craft-2'].map(id=>projectID('plain-craft').imgs.find(f=>f[0]===id));
let shopView=0;
function shopPage(){
 return `<article class="directory">
  <h1>${bi('商品','Shop')}</h1>
  <section class="product" aria-labelledby="product-name">
   <button class="product-photo" type="button"><img alt=""><span aria-hidden="true">＋</span></button>
   <div class="product-info">
    <p class="maker">${bi('素造','PLAIN CRAFT')}</p>
    <h2 id="product-name">${bi('葫芦吊坠','Gourd Pendant')}</h2>
    ${copy('黑白两半沿着一道弧线拼成葫芦。轻轻转动吊坠，黑与白的分界也随之变化。','Two halves meet along a curve to form a gourd. As the pendant turns, the line between black and white shifts.')}
    <a class="textlink" href="#project/plain-craft">${bi('查看品牌设计','View brand design')}</a>
   </div>
   <div class="product-views" role="group" aria-label="商品图片 / Product photos">
    ${pendantPhotos.map(([id,zh,en],i)=>`<button type="button" aria-label="${zh} / ${en}" aria-pressed="${i===shopView}"><img src="${media[id]}" alt=""></button>`).join('')}
   </div>
  </section>
 </article>`;
}
function startShop(){
 const photo=$('.product-photo',main),img=$('img',photo),views=$$('.product-views button',main);
 function select(i){
  shopView=i;
  const [id,zh,en]=pendantPhotos[i],caption=zh+' / '+en;
  img.src=media[id];img.alt=caption;
  photo.setAttribute('aria-label','放大 / Enlarge — '+caption);
  photo.onclick=()=>showImage(id,zh,en);
  views.forEach((button,j)=>button.setAttribute('aria-pressed',String(i===j)));
 }
 views.forEach((button,i)=>button.onclick=()=>select(i));
 select(shopView);
}

const zones=[{"img":122,"pos":[783,566],"poly":[[698,556],[749,526],[768,537],[800,517],[831,536],[795,558],[815,571],[749,610],[713,589]],"zh":"半开放工位","en":"Semi-enclosed desks","q":"想专心工作，也能有人作伴吗？","e":"How can we have both focus and company?","c":"桌边的隔板挡住部分视线，开口仍朝向共享空间。","ce":"Desk dividers screen part of the view while keeping the room in sight."},{"img":114,"pos":[680,763],"poly":[[590,751],[659,706],[690,721],[670,750],[698,805],[674,828],[646,798],[640,769],[610,781]],"zh":"组合座席","en":"Modular seating","q":"有人加入，座位怎么变？","e":"What changes when someone joins?","c":"小桌和座椅可以重新组合，给临时加入的人留出位置。","ce":"Small tables and seats can be rearranged to make room for others."},{"img":120,"pos":[368,815],"poly":[[270,838],[398,763],[449,796],[326,870]],"zh":"共享长桌","en":"Shared table","q":"一起讨论时，怎样看清彼此？","e":"How can everyone see one another?","c":"把座位安排在长桌两侧，让讨论的人面对面坐下。","ce":"Seats on both sides of a long table let people talk face to face."}];

let zone=0,returnZone=null,disposeTour=()=>{};
const frame=$('.zoom-frame'),large=$('#large'),widthButton=$('#fit-width');
let gallery=null,swipe=null;
function fitImage(reading=false){
 frame.classList.remove('full');
 frame.classList.toggle('reading',reading);
 large.style.width='';
 frame.scrollTo(0,0);
 widthButton.innerHTML=reading?bi('全图','Fit screen'):bi('适宽','Fit width');
 $('#scale').innerHTML=bi('放大','Zoom in');
}
function showImage(id,zh,en,context=null){
 gallery=context;
 const [width,height]=mediaSizes[id];
 large.className=artClass(id);
 large.width=width;large.height=height;
 large.src=media[id];
 large.alt=zh+' / '+en;
 const translation=document.createElement('span');
 translation.lang='en';
 translation.textContent=en;
 $('#zoom-name').replaceChildren(zh,translation);
 $('#image-nav').hidden=!gallery;
 $('#image-count').textContent=gallery?two(gallery.index+1)+' / '+two(gallery.project.imgs.length):'';
 widthButton.hidden=height<width*1.5;
 fitImage();
 if(!modal.open){modal.showModal();$('#dismiss').focus()}
}
function showSlide(project,index){
 const [id,zh,en]=project.imgs[index];
 showImage(id,zh,en,{project,index});
}
function stepSlide(direction){
 if(!gallery)return;
 const {project,index}=gallery,n=project.imgs.length;
 showSlide(project,(index+direction+n)%n);
}
function zoomAt(point){
 if(frame.classList.contains('full')){fitImage(frame.classList.contains('reading'));return}
 const r=large.getBoundingClientRect(),bx=frame.getBoundingClientRect();
 const ratio=large.classList.contains('print-area')?3/4:Number(large.getAttribute('width'))/Number(large.getAttribute('height'));
 const w=Math.min(r.width,r.height*ratio),h=w/ratio;
 const x=point?.clientX??(bx.left+bx.width/2),y=point?.clientY??(bx.top+bx.height/2);
 const fx=Math.max(0,Math.min(1,(x-r.left-(r.width-w)/2)/w));
 const fy=Math.max(0,Math.min(1,(y-r.top-(r.height-h)/2)/h));
 frame.classList.add('full');
 $('#scale').innerHTML=bi('缩小','Zoom out');
 if(!widthButton.hidden)widthButton.innerHTML=bi('适宽','Fit width');
 large.style.width=Math.max(w*2.2,Math.min(large.naturalWidth,1800))+'px';
 const b=large.getBoundingClientRect();
 frame.scrollLeft+=b.left+b.width*fx-x;
 frame.scrollTop=!point&&!widthButton.hidden?0:frame.scrollTop+b.top+b.height*fy-y;
}
widthButton.onclick=()=>fitImage(frame.classList.contains('full')||!frame.classList.contains('reading'));
$('#image-prev').onclick=()=>stepSlide(-1);
$('#image-next').onclick=()=>stepSlide(1);
modal.addEventListener('keydown',e=>{
 if(!gallery||e.altKey||e.ctrlKey||e.metaKey||frame.classList.contains('full'))return;
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
  e.preventDefault();stepSlide(e.key==='ArrowLeft'?-1:1)
 }
});
// Only turn a page when the whole picture is fitted. Zoomed views keep native panning.
frame.addEventListener('touchstart',e=>{
 swipe=gallery&&e.touches.length===1&&!frame.matches('.full,.reading')?e.touches[0]:null
},{passive:true});
frame.addEventListener('touchend',e=>{
 if(!swipe)return;
 const dx=e.changedTouches[0].clientX-swipe.clientX,dy=e.changedTouches[0].clientY-swipe.clientY;
 swipe=null;
 if(Math.abs(dx)>55&&Math.abs(dx)>2*Math.abs(dy))stepSlide(dx<0?1:-1)
},{passive:true});
frame.addEventListener('touchcancel',()=>{swipe=null});

function tourPage(){
 return `<article class="tour" aria-label="Co-Cell 空间导览 / Spatial tour">
 <div class="tour-head"><h1>Co-Cell</h1><div class="project-kind">${bi('社区共享办公空间提案','Community coworking proposal')}</div>
 <button id="play-tour" type="button" aria-pressed="false"></button></div>
 <div class="route-tabs" role="group" aria-label="选择分区 / Select an area">${zones.map((z,i)=>`<button data-zone="${i}" aria-pressed="${i===zone}"><b>${two(i+1)}</b><span>${bi(z.zh,z.en)}</span></button>`).join('')}<i></i></div>
 <div class="tour-spread">
 <div class="drawing">
 <div class="plan"><img draggable="false" src="${media[124]}" alt="Co-Cell 分区轴测图 / Co-Cell zoning axonometric">
 <svg aria-hidden="true" viewBox="0 337 1185 878">${zones.map((z,i)=>`<polygon class="area" points="${z.poly.join(' ')}"></polygon>`).join('')}</svg>
 ${zones.map((z,i)=>`<button class="spot" data-zone="${i}" aria-label="${two(i+1)} ${z.zh} / ${z.en}" style="left:${z.pos[0]/1185*100}%;top:${(z.pos[1]-337)/878*100}%"><b>${two(i+1)}</b></button>`).join('')}
 </div>
 <div class="plan-footer"><span>${bi('选择图中编号','Select a number')}</span><button class="plan-zoom">${bi('完整轴测图','Full drawing')}</button></div></div>
 <div class="focus">
 <button class="scene" aria-label="放大场景图 / Enlarge rendering">${zones.map((z,i)=>`<img class="photo ${zone===i?'current':''}" src="${media[z.img]}" draggable="false" alt="${z.zh} / ${z.en}">`).join('')}<span aria-hidden="true">＋</span></button>
 <div class="tour-info" aria-live="polite" aria-atomic="true"></div>
 </div>
 </div>
 <div class="tour-bottom"><div>${bi('图中为设计提案，点位与透视图按使用场景对应，隔声效果尚待验证。','Each marker links to a rendering of the proposed use. Sound isolation has yet to be tested.')}</div>
 <a class="textlink" id="to-gallery" href="#project/co-cell">${bi('项目图集','Gallery')}</a>
 <a class="textlink" href="#home">${bi('工作室首页','Home')}</a></div>
 </article>`
}
function startTour(){
 const tour=$('.tour'),btn=$('#play-tour'),photo=$('.scene'),blurb=$('.tour-info');
 const pics=$$('.photo',tour),areas=$$('.area',tour),marks=$$('[data-zone]',tour);
 let timer=0,anim=null,txtAnim=null,pointer=null,blocked=false;
 function autoplay(on){
  clearTimeout(timer);timer=0;btn.setAttribute('aria-pressed',String(on));
  btn.innerHTML=on?`<b aria-hidden="true">Ⅱ</b>${bi('暂停导览','Pause')}`:`<b aria-hidden="true">▷</b>${bi('播放导览','Play tour')}`;
  if(on){let count=0;const step=()=>{if(++count>=3){autoplay(false);return}choose((zone+1)%3);timer=setTimeout(step,4600)};timer=setTimeout(step,4600)}
 }
 function choose(i,first=false){
  if(!Number.isInteger(i)||i<0||i>=zones.length)return;
  const last=zone;zone=i;
  const z=zones[i];
  $('.route-tabs i').style.transform='translateX('+100*i+'%)';
  marks.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.zone===zone)));
  areas.forEach((a,j)=>a.classList.toggle('selected',j===i));
  if(!first&&last===i)return;
  if(anim)anim.cancel();if(txtAnim)txtAnim.cancel();
  pics.forEach((a,j)=>{a.classList.toggle('current',j===i);a.classList.toggle('behind',j===last&&last!==i);a.setAttribute('aria-hidden',String(j!==zone))});
  blurb.innerHTML=`<h2>${bi(z.q,z.e)}</h2>${copy(z.c,z.ce)}`;
  if(!first){
   const edge=i>last?'0 100% 0 0':'0 0 0 100%';
   anim=motion(pics[i],[{clipPath:'inset('+edge+')'},{clipPath:'inset(0 0 0 0)'}],550);
   txtAnim=motion(blurb,[{opacity:.15,transform:'translateY(8px)'},{opacity:1,transform:'translateY(0px)'}],410);
  }
 }
 function manual(i){autoplay(false);choose((i+zones.length)%zones.length)}
 btn.onclick=()=>autoplay(!timer);
 for(const mark of marks)mark.onclick=()=>manual(+mark.dataset.zone);
 $('.plan-zoom',tour).onclick=()=>{autoplay(false);showImage(124,'Co-Cell   分区轴测图','Zoning axonometric')};
 photo.addEventListener('pointerdown',e=>{
  if(!e.isPrimary)return;
  blocked=false;pointer={x:e.clientX,y:e.clientY};photo.setPointerCapture?.(e.pointerId)
 });
 photo.addEventListener('pointerup',e=>{
  if(!pointer||!e.isPrimary)return;
  const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;pointer=null;
  if(Math.abs(dx)>34&&Math.abs(dx)>1.4*Math.abs(dy)){blocked=true;manual(zone+(dx>0?-1:1))}
 });
 photo.addEventListener('pointercancel',()=>{pointer=null;blocked=false});
 photo.onclick=e=>{
  if(blocked&&e.detail){blocked=false;return}
  autoplay(false);const z=zones[zone];showImage(z.img,z.zh,z.en)
 };
 const key=e=>{
  if(e.defaultPrevented||e.metaKey||e.ctrlKey||e.altKey||modal.open||!['ArrowLeft','ArrowRight'].includes(e.key))return;
  if(e.target.closest?.('header,footer,a,input,textarea,select,[contenteditable]'))return;
  e.preventDefault();manual(zone+(e.key==='ArrowRight'?1:-1));
  if(e.target.hasAttribute?.('data-zone'))marks[zone+(e.target.classList.contains('spot')?3:0)].focus({preventScroll:true});
 };
 const stop=()=>{if(timer)autoplay(false)};
 const visibility=()=>{if(document.hidden)stop()};
 document.addEventListener('keydown',key);document.addEventListener('visibilitychange',visibility);
 choose(zone,true);autoplay(false);
 disposeTour=()=>{clearTimeout(timer);document.removeEventListener('keydown',key);document.removeEventListener('visibilitychange',visibility);anim?.cancel();txtAnim?.cancel()}
}

function renderPage(key){
 if(base===key)return;
 disposeTour();disposeTour=()=>{};
 const parts=key.split('/'),section=parts[0],g=Object.hasOwn(groups,parts[1])?parts[1]:'all';
 items=section==='work'?workIn(g):[];
 const navSection=section==='space'?'work':section;
 $$('nav a').forEach(a=>{if(a.hash==='#'+navSection)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
 const intro=section==='intro';
 $('.masthead').hidden=intro;
 $('.masthead .signature').hidden=section==='home';
 workControl.hidden=section!=='work';
 if(workControl.hidden)workControl.replaceChildren();
 main.parentElement.hidden=intro;
 $('footer').hidden=intro||section==='home';
 switch(section){
  case 'intro': main.replaceChildren(); break;
  case 'home': main.innerHTML=homePage(); break;
  case 'team': main.innerHTML=teamPage(); break;
  case 'shop': main.innerHTML=shopPage(); startShop(); break;
  case 'space': main.innerHTML=tourPage(); break;
  case 'work': main.innerHTML=workPage(g); break;
 }
 film.show(intro, !base);
 document.documentElement.classList.remove('deep');
 base=key;
 if(section==='space')startTour();
}
function projectImage([id,zh,en],i){
 const [width,height]=mediaSizes[id];
 const shape=height>width*1.5?' board':artClass(id)||height>width*1.2?' portrait':'';
 return `<button type="button" class="project-image${shape}" data-view="${i}" aria-label="放大 / Enlarge — ${zh} / ${en}">
  <img class="${artClass(id)}" width="${width}" height="${height}" src="${media[id]}" alt="${zh} / ${en}" ${i?'loading="lazy" decoding="async"':'fetchpriority="high"'}>
 </button>`;
}
function projectNote({title,titleEn,zh,en}){
 return `<section class="project-note">
  <h2>${bi(title,titleEn)}</h2>
  <p lang="en">${en}</p><p>${zh}</p>
 </section>`;
}
// Keep the notes beside their evidence even when a pair unfolds on mobile.
function pictureRows(p){
 const rows=[];
 // A poster or lead photograph is already shown in the introduction.
 for(let i=(p.duration||p.leadImage)?1:0;i<p.imgs.length;i++){
  const note=p.notes.find(item=>item.before===p.imgs[i][0]);
  const first=projectImage(p.imgs[i],i);
  if(note?.beside){
   rows.push(`<div class="project-spread text-${note.beside}">${projectNote(note)}${first}</div>`);
   continue;
  }
  if(note)rows.push(projectNote(note));
  const pair=p.pairs?.find(([a,b])=>a===p.imgs[i][0]&&b===p.imgs[i+1]?.[0]);
  if(!pair){rows.push(first);continue}
  const columns=pair.slice(0,2).map(id=>{
   const [w,h]=mediaSizes[id];
   return (artClass(id)?3/4:w/h)+'fr'
  }).join(' ');
  i++;
  rows.push(`<div class="project-pair${pair[2]==='joined'?' joined':''}" style="--columns:${columns}">${first}${projectImage(p.imgs[i],i)}</div>`);
 }
 return rows.join('');
}
function adjacentProject(p,delta){
 if(items.length<2)return '';
 const other=items[(items.indexOf(p)+delta+items.length)%items.length];
 const label=delta<0?bi('上一个项目','Previous'):bi('下一个项目','Next');
 return `<a class="adjacent" rel="${delta<0?'prev':'next'}" href="#project/${other.id}">
  <span class="adjacent-label">${side}${label}</span>
  <span class="adjacent-name">${name(other)}</span>
 </a>`;
}
function exhibitionFacts(facts){
 return `<dl class="exhibition-facts">${facts.map(([label,labelEn,zh,en])=>
  `<div><dt>${bi(label,labelEn)}</dt><dd>${bi(zh,en)}</dd></div>`
 ).join('')}</dl>`;
}
function reader(p){
 const credits=p.team?`<p class="credits">${bi(...p.team)}</p>`:'';
 const tour=p.id==='co-cell'?'<a href="#space" class="tour-jump"><i></i>空间导览 '+lang('Explore the plan')+'</a>':'';
 return `<article class="reader${p.duration?' with-film':''}${p.exhibition?' with-exhibition':''}" tabindex="-1">
  <div class="reader-heading">
   <div class="project-facts"><h1>${name(p)}</h1><p class="project-kind">${bi(p.type,p.typEn)}</p>${credits}${tour}</div>
   <div lang="en"><h2>${p.qEn}</h2><p>${p.bodyEn}</p></div>
   <div><h2>${p.q}</h2><p>${p.body}</p></div>
   ${p.duration?screeningMarkup(p):''}
   ${p.leadImage?projectImage(p.imgs[0],0):''}
  </div>
  <div class="project-images" role="group" aria-label="项目图集 / Project images">${pictureRows(p)}</div>
  ${p.closing?projectNote(p.closing):''}
  ${p.exhibition?exhibitionFacts(p.exhibition):''}
  <div class="reader-foot">
   ${adjacentProject(p,-1)}
   <button class="ctrl" data-collapse>${bi('返回作品','Back to work')}</button>
   ${adjacentProject(p,1)}
  </div>
 </article>`;
}
let stopScreening=()=>{};
function bindReader(p,page){
 $('[data-collapse]',page).onclick=closeCurrent;
 if(p.duration)stopScreening=mountScreening($('.screening',page),p.id);
 page.onclick=e=>{
  const button=e.target.closest('[data-view]');
  if(button){
   $('video',page)?.pause();
   showSlide(p,Number(button.dataset.view));
  }
 };
}

document.addEventListener('keydown',e=>{
 if(opened&&e.key==='Escape'&&!modal.open&&!document.fullscreenElement&&!e.defaultPrevented){
  e.preventDefault();
  closeCurrent();
 }
});
function collapse(){
 stopScreening();
 stopScreening=()=>{};
 $('.reader').remove();
 $('.work-index').hidden=false;
 workControl.classList.remove('in-project');
 opened=null;
}
function place(y){window.scrollTo({top:Math.max(0,y),behavior:'instant'})}
function update(isInitial=false){
 if(modal.open)modal.close();
 const [route,slug]=(location.hash.slice(1)||'intro').split('/');
 // Old studio bookmarks open Team. Co-Cell retains its own #space tour.
 const section=route==='studio'?'team':route;
 const kept=history.state?.snapshot; if(kept&&Number.isInteger(kept.zone))zone=kept.zone;
 const tourZone=returnZone;
 returnZone=null;
 if(tourZone!=null)zone=tourZone;
 const p=section==='project'?projectID(slug):null, old=opened,prevBase=base;
 let nextBase=p?(history.state?.origin||base):section==='work'?workPath(slug):['intro','team','shop','space'].includes(section)?section:'home';
 if(p){
  const [k,g]=(nextBase||'').split('/');
  const origin=k==='work'?workPath(g):'work';
  nextBase=origin!=='work'&&workIn(g).includes(p)?origin:'work';
 }
 if(opened)collapse();
 renderPage(nextBase);
 const workTitle=nextBase.startsWith('work/')?groups[nextBase.split('/')[1]].join(' / ')+' · 作品 / Work':'作品 / Work';
 document.title='ACHE LAB — '+(p?[p.zh,p.en||p.type+' / '+p.typEn].join(' / '):({work:workTitle,space:'Co-Cell 空间导览 / Spatial tour',team:founders[0].role.join(' / '),shop:'商品 / Shop',home:'首页 · 核心理念 / Home · Philosophy',intro:'开场 / Intro'})[nextBase.split('/')[0]]);
 if(p){
  if(!old||nextBase!==prevBase){
   anchor=prevBase===nextBase?{where:window.scrollY,w:innerWidth,id:p.id,tile:history.state?.tile}:kept?.anchor||null;
  }
  $('.work-index').hidden=true;
  workControl.classList.add('in-project');
  main.insertAdjacentHTML('beforeend',reader(p));
  const page=$('.reader');
  opened=p;
  bindReader(p,page);
  if(p.id==='co-cell'&&(tourZone!=null||history.state?.fromTour&&!kept)){
   const i=p.imgs.findIndex(([id])=>id===zones[zone].img);
   const image=$('[data-view="'+i+'"]',page);
   image?.scrollIntoView({block:'start',behavior:'instant'});
  }else place(kept?.id===p.id&&kept.w===innerWidth?kept.y:0);
  motion(page,[{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'none'}],350);
  page.focus({preventScroll:true});
 }else if(old&&nextBase===prevBase){
  const tile=document.getElementById(anchor?.tile||kept?.tile)||$('#p-'+(anchor?.id||old.id));
  if(kept?.w===innerWidth)place(kept.y);
  else if(anchor?.w===innerWidth)place(anchor.where);
  else tile.scrollIntoView({block:'center'});
  tile.focus({preventScroll:true});
  anchor=null;
 }else{
  place(kept?.w===innerWidth?kept.y:0);
  if(!isInitial){
   if(nextBase==='intro') $('.enter-site').focus({preventScroll:true});
   else {
    main.focus({preventScroll:true});
    motion(main,[{opacity:.68,transform:'translateY(6px)'},{opacity:1,transform:'none'}],280)
   }
  }
 }
}
function navigate(hash,replace=false,tile=null){
 if(!hash)return;
 const id=hash.split('/')[1];
 const fromTour=base==='space'&&hash==='#project/co-cell';
 if(fromTour&&history.state?.tourOrigin){
  // Return to the existing reader entry so Back still reaches the filtered list.
  returnZone=zone;
  history.replaceState({...history.state,snapshot:{zone,y:window.scrollY,w:innerWidth}},'');
  history.back();
  return
 }
 const tourOrigin=hash==='#space'&&opened?.id==='co-cell'?base:null;
 const origin=hash.startsWith('#project/')&&items.some(p=>p.id===id)?base:null;
 if(location.hash===hash){place(0);return}
 try{
  if(!replace){const snapshot={id:opened?.id||null,anchor:opened?anchor:null,tile,zone,y:window.scrollY,w:innerWidth};
    history.replaceState({...history.state,snapshot},'')}
  const openedFromList=!!origin&&(opened?!!history.state?.openedFromList:base.startsWith('work'));
  history[replace?'replaceState':'pushState']({origin,openedFromList,fromTour,tourOrigin,tile:tile||anchor?.tile},'',hash)
 }
 catch{if(replace)location.replace(hash);else location.hash=hash;return}
 update()
}
function closeCurrent(){
 if(!opened)return;
 if(history.state?.openedFromList)history.back();else navigate('#'+base,true);
}
document.addEventListener('click',e=>{
 const a=e.target.closest('a[href^="#"]');
 if(!a||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey||e.defaultPrevented)return;
 e.preventDefault();
 const fromFilter=a.closest('.work-options');
 navigate(a.hash,!!opened&&a.hash.startsWith('#project/'),a.matches('.work-cover')?a.id:null);
 if(fromFilter) $('.work-options [aria-current]').focus({preventScroll:true});
});
$('#up').onclick=()=>window.scrollTo({top:0,behavior:reduce.matches?'instant':'smooth'});
$('#large').onclick=e=>zoomAt(e);$('#scale').onclick=()=>zoomAt();
$('#dismiss').onclick=()=>modal.close();
modal.addEventListener('close',()=>{
 if(modal.open)return;
 gallery=swipe=null;
 large.removeAttribute('src');
 large.style.width='';
});
if('scrollRestoration' in history)history.scrollRestoration='manual';
window.addEventListener('hashchange',()=>update());
update(true);
mountSiteBall(main,modal,reduce,base==='intro'?film.ballDiameter():null);

