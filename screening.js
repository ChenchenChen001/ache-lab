// The first action also covers the poster so it always opens the full cut.
function screeningMarkup(p){
 const [id,zh,en]=p.imgs[0],poster=media[id];
 const artwork=p.id==='bad-child'?bi('片头','Title frame'):bi('海报','Poster');
 const cuts=[{slug:'',zh:'正片',en:'Full film',duration:p.duration}];
 if(p.preview)cuts.push(p.preview);
 const buttons=cuts.map(cut=>{
  const seconds=Math.floor(cut.duration);
  const runtime=two(Math.floor(seconds/60))+':'+two(seconds%60);
  return `<button type="button" class="film-action" aria-controls="project-film"
   data-cut="${cut.slug}" data-zh="${cut.zh}" data-en="${cut.en}"
   aria-label="播放${cut.zh} / Play ${cut.en.toLowerCase()} · ${runtime}">
   <span class="cut-label">${bi(cut.zh,cut.en)}</span>
   <time datetime="PT${cut.duration}S">${runtime}</time>
  </button>`;
 });
 return `<section class="screening${p.preview?' with-preview':''}" aria-label="${p.zh} / ${p.en}">
  <div class="screening-bar">
   ${buttons.join('')}
   <button type="button" class="film-artwork" data-view="0" aria-label="放大 / Enlarge — ${zh} / ${en}">${artwork}</button>
  </div>
  <video id="project-film" playsinline preload="none" width="960" height="540" poster="${poster}" aria-hidden="true" aria-label="${p.zh} / ${p.en}"></video>
  <p class="film-status" role="status"></p>
 </section>`;
}

function mountScreening(panel,slug){
 const actions=[...panel.querySelectorAll('.film-action')],status=panel.querySelector('.film-status');
 let video=panel.querySelector('video'),session=null;
 const template=video.cloneNode(false),title=video.getAttribute('aria-label');
 const native=video.canPlayType('application/vnd.apple.mpegurl');
 const useNative=native&&(!window.MediaSource||video.webkitSupportsPresentationMode);
 // Warm only the player code. The two cuts never load in parallel.
 const prepare=()=>import('./vendor/hls.light.min.js');
 if(!useNative)prepare().catch(()=>{});

 function label(action,state,zh,en){
  const {zh:cn,en:eng}=action.dataset;
  action.dataset.state=state;
  action.setAttribute('aria-label',zh+cn+' / '+en+' '+eng.toLowerCase()+' · '+action.querySelector('time').textContent);
 }
 function release(){
  if(!session)return;
  const {action,player}=session;
  session=null;
  video.pause();
  player?.destroy();
  video.removeAttribute('src');
  video.load();
  panel.classList.remove('started');
  action.removeAttribute('aria-current');
  label(action,'idle','播放','Play');
 }
 function fail(current){
  if(session!==current)return;
  const {action}=current;
  release();
  label(action,'error','重试','Retry');
  status.innerHTML=bi(action.dataset.zh+'加载失败，请重试。',action.dataset.en+' could not load. Please try again.');
 }
 async function attach(current){
  const {action}=current;
  const path=['films',slug,action.dataset.cut,'stream.m3u8'].filter(Boolean).join('/');
  const url=new URL(path,document.baseURI).href;
  if(!useNative){
   try{await prepare()}catch(error){if(!native)throw error}
   if(session!==current)return;
   if(window.Hls?.isSupported()){
    const instance=current.player=new window.Hls({enableWorker:false,backBufferLength:24,maxBufferLength:20,maxMaxBufferLength:40});
    instance.on(window.Hls.Events.ERROR,(_,data)=>{if(data.fatal)fail(current)});
    instance.loadSource(url);
    instance.attachMedia(video);
    return
   }
  }
  if(!native)throw new Error('No video stream support');
  video.src=url;
 }
 function sync(current){
  if(session!==current)return;
  if(video.ended)label(current.action,'ended','重新播放','Replay');
  else if(video.paused)label(current.action,'paused','继续播放','Resume');
  else label(current.action,'playing','暂停','Pause');
 }
 async function toggle(action){
  if(session?.action===action){
   if(session.loading)return;
   if(!video.paused&&!video.ended){video.pause();return}
  }else{
   release();
   status.textContent='';
   // Isolate late pause/error events from the previous cut, even during startup.
   const next=template.cloneNode(false);
   video.replaceWith(next);
   video=next;
   const current=session={action,player:null,loading:true};
   video.setAttribute('aria-label',title+' · '+action.dataset.zh+' / '+action.dataset.en);
   video.addEventListener('error',()=>{if(next.error)fail(current)});
   for(const event of ['playing','pause','ended'])video.addEventListener(event,()=>sync(current));
   action.setAttribute('aria-current','true');
   label(action,'loading','正在加载','Loading');
   try{await attach(current)}catch{fail(current);return}
   if(session!==current)return;
   video.removeAttribute('aria-hidden');
   video.controls=true;
   panel.classList.add('started');
   panel.scrollIntoView({block:'nearest',behavior:reduce.matches?'instant':'smooth'});
  }
  const current=session;
  current.loading=true;
  try{await video.play()}
  catch(error){
   if(session!==current)return;
   if(error.name==='NotAllowedError'||error.name==='AbortError')sync(current);
   else fail(current)
  }finally{current.loading=false}
 }
 for(const action of actions)action.onclick=()=>toggle(action);
 return ()=>{
  for(const action of actions)action.onclick=null;
  release()
 }
}
