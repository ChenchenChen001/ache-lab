'use strict';

// A circle in viewport coordinates. Normal contact with a corner uses the
// nearest point on a line box, so a glancing hit can change both components.
const ballRadius=(w,h)=>Math.min(w/6,h/6,Math.max(10,Math.min(25,Math.min(w,h)*.022)));
class SiteBallMotion {
  constructor() {
    this.vx = -.78;
    this.vy = -.63;
    this.hits = 0;
    this.age = 1;
    this.impact = null;
  }
  scene(w,h,boxes,{x,y,divider=-Infinity}={}) {
    const r=ballRadius(w,h);
    const speed = 0.49 * Math.max(172,Math.min(530,Math.hypot(w,h)*.224));
    if (this.w) {
      x=this.x*w/this.w;
      y=this.y*h/this.h;
    }
    Object.assign(this,{w,h,boxes,r,speed});
    // Pick a clear start only on entry. Font loads and resizes keep the trajectory.
    if (x==null || y==null) {
      for (let i=0;i<72;i++) {
        const margin=i<48 ? r*2.5 : r+4;
        x=margin+Math.random()*(w-2*margin);
        y=margin+Math.random()*(h-2*margin);
        if (Math.abs(y-divider)>margin && !this.contact(x,y,margin)) break;
      }
    }
    this.x=x;
    this.y=y;
    this.gravity = .39*speed*speed/h;
    this.normalize();
    this.separate();
  }
  normalize() {
    // A constant energy budget allows a curved flight without settling.
    const speed = Math.sqrt(this.speed**2+2*this.gravity*(this.y-this.h*.5));
    const k = speed/Math.hypot(this.vx,this.vy);
    this.vx *= k;
    this.vy *= k;
  }
  redirect() {
    // Rotate the current velocity without changing position or speed.
    const speed=Math.hypot(this.vx,this.vy);
    const heading=Math.atan2(this.vy,this.vx);
    const phase=Math.PI/3+Math.random()*4*Math.PI/3;
    let best=-Infinity, angle=heading;
    // Try a random heading first, then spread probes around the circle.
    // Prefer a turn of at least 60° with three clear radii of flight.
    for (let i=0;i<24;i++) {
      const turn=phase+i*11*Math.PI/12;
      const a=heading+turn, vx=speed*Math.cos(a), vy=speed*Math.sin(a);
      let clear=0;
      for (let j=1;j<=6;j++) {
        const t=j*this.r*.5/speed;
        if (this.contact(this.x+vx*t,this.y+vy*t+this.gravity*t*t/2)) break;
        clear++;
      }
      const score=clear+Math.min(1,2*(1-Math.cos(turn)));
      if (score>best) {best=score;angle=a}
      if (best===7) break;
    }
    this.vx=speed*Math.cos(angle);
    this.vy=speed*Math.sin(angle);
  }
  contact(x,y,r=this.r) {
    let best = null;
    const check = (depth,nx,ny,element=null) => {
      if (depth>0 && (!best || depth>best.depth)) best={depth,nx,ny,element};
    };
    check(r-x,1,0);
    check(x+r-this.w,-1,0);
    check(r-y,0,1);
    check(y+r-this.h,0,-1);
    for (const b of this.boxes) {
      if (x+r<=b.left || x-r>=b.right || y+r<=b.top || y-r>=b.bottom) continue;
      const dx = x-Math.max(b.left,Math.min(x,b.right));
      const dy = y-Math.max(b.top,Math.min(y,b.bottom));
      const d2 = dx*dx+dy*dy;
      if (d2>=r*r) continue;
      if (d2>0) {
        const d = Math.sqrt(d2);
        check(r-d,dx/d,dy/d,b.element);
      } else {
        // A scroll or a new line break can put the centre inside a word.
        const edge = Math.min(x-b.left,b.right-x,y-b.top,b.bottom-y);
        if (edge===y-b.top) check(r+edge,0,-1,b.element);
        else if (edge===b.bottom-y) check(r+edge,0,1,b.element);
        else if (edge===x-b.left) check(r+edge,-1,0,b.element);
        else check(r+edge,1,0,b.element);
      }
    }
    return best;
  }
  separate() {
    const x=this.x, y=this.y;
    for (let i=0;i<6;i++) {
      const c=this.contact(this.x,this.y);
      if (!c) return;
      this.x+=c.nx*(c.depth+.04);
      this.y+=c.ny*(c.depth+.04);
    }
    // Find the nearest opening if two newly wrapped lines pinch the ball.
    for (let d=4;d<Math.hypot(this.w,this.h);d+=this.r*.6) {
      for (let i=0;i<24;i++) {
        const a=i*Math.PI/12;
        const px=x+Math.sin(a)*d, py=y-Math.cos(a)*d;
        if (!this.contact(px,py)) {this.x=px;this.y=py;return}
      }
    }
  }
  // In a tight corner the next surface can be less than a diameter away.
  // Favour a nearby clear angle over bouncing between the same two lines.
  exitAngle(nx,ny,angle) {
    let best=angle, score=-Infinity;
    const stride=this.r*.45;
    for (let i=0;i<=24;i++) {
      const a=i===0?angle:(i-12.5)*Math.PI/23.2;
      const dx=nx*Math.cos(a)-ny*Math.sin(a);
      const dy=ny*Math.cos(a)+nx*Math.sin(a);
      let reach=0;
      for (let d=stride;d<=this.r*7;d+=stride) {
        const t=d/this.speed;
        if (this.contact(this.x+d*dx,this.y+d*dy+this.gravity*t*t*.5)) break;
        reach++;
      }
      const value=reach+1.8*Math.cos(a-angle);
      if (value>score) {score=value;best=a}
      if (!i && reach>=15) break;
    }
    return best;
  }
  rebound({nx,ny,element}) {
    const dot = this.vx*nx+this.vy*ny;
    if (dot>=0) return;
    const speed = Math.hypot(this.vx,this.vy);
    const strength = Math.min(1,-dot/speed);
    const tangent = (this.vy*nx-this.vx*ny)/speed;
    // A small tangential impulse breaks up repeated parallel rebounds.
    const slip = Math.sin(++this.hits*2.4)*.085;
    let a = Math.max(-1.36,Math.min(1.36,Math.asin(Math.max(-1,Math.min(1,tangent)))+slip));
    if (this.age<.34) a=this.exitAngle(nx,ny,a);
    const side=Math.sin(a),normal=Math.cos(a);
    this.vx = speed*(nx*normal-ny*side);
    this.vy = speed*(ny*normal+nx*side);
    if (this.age>.095) {
      this.age=0;
      this.impact={nx,ny,strength,element};
    } else this.age=.106;
  }
  step(dt) {
    this.age+=dt;
    const hit=this.impact;
    // Compress against the surface before releasing the normal velocity.
    let hold=0;
    if (hit && this.age<.065) {
      hold=Math.max(0,this.vx*hit.nx+this.vy*hit.ny)*(1-(this.age/.065)**3);
    }
    this.x+=(this.vx-(hit?.nx||0)*hold)*dt;
    this.y+=(this.vy-(hit?.ny||0)*hold)*dt+this.gravity*dt*dt/2;
    this.vy+=this.gravity*dt;
    const collision=this.contact(this.x,this.y);
    if (!collision) return;
    this.separate();
    this.rebound(collision);
    this.normalize();
  }
  shape() {
    const t=this.age;
    if (!this.impact || t>=.265) return {x:this.x,y:this.y,angle:0,sx:1,sy:1};
    const {nx,ny,strength}=this.impact;
    const stretch=t<.106 ? -.32*Math.sin(Math.PI*t/.106)
      : t<.198 ? .14*Math.sin(Math.PI*(t-.106)/.092)
      : -.036*Math.sin(Math.PI*(t-.198)/.067);
    const sx=1+stretch*(.34+.66*strength);
    const shift=this.r*Math.min(0,sx-1);
    return {x:this.x+nx*shift,y:this.y+ny*shift,angle:Math.atan2(ny,nx),sx,sy:1/sx};
  }
}

// The lettering radiates from (50,94), the ball's centre in the drawing.
// Keep a separate layer so a rebound never flips or squashes the lettering.
function makeBallShout(sim,host) {
  const el=document.createElement('div');
  el.className='ball-shout';
  el.setAttribute('role','status');
  el.setAttribute('aria-label','痛！！ / Ouch!!');
  el.innerHTML=`<svg width="120" height="94" viewBox="0 0 120 94" aria-hidden="true">
    <g fill="#767777"><g data-glyph="痛-01G" transform="translate(29 50) rotate(-22) scale(.036) translate(-490 -487)" fill-rule="evenodd" stroke="none">
      <!-- ACHE-Hanzi-15.svg · u75db-01G, centred on the original ink bounds. -->
      <path d="M 557 12 L 557 12 C 590.137 12 617 38.863 617 72 L 617 72 C 617 105.137 590.137 132 557 132 L 557 132 C 523.863 132 497 105.137 497 72 L 497 72 C 497 38.863 523.863 12 557 12 Z"/>
      <path d="M 664 104 L 959 104 L 921.455 178 L 664 178 Z"/>
      <path d="M 37 852 C 133 776 165 694 165 535 L 165 243 C 165 155 219 104 304 104 L 450 104 L 450 178 L 302 178 C 267 178 247 199 247 235 L 247 540 C 247 740 195 861 37 961 Z"/>
      <path d="M 21 278 L 115 338 L 115 435 L 21 375 Z"/>
      <path d="M 21 593 L 188 488 L 188 588 L 21 693 Z"/>
      <path d="M 314 232 L 917 232 L 883 299 L 676 425 L 551 425 L 760 296 L 314 296 Z"/>
      <path d="M 388 348 L 512 348 L 639 425 L 515 425 Z"/>
      <path d="M 306 478 L 820 478 C 885 478 921 514 921 582 L 921 854 C 921 920 884 956 816 956 L 716 956 L 748 893 L 811 893 C 833 893 843 881 843 857 L 843 579 C 843 552 831 543 808 543 L 384 543 L 384 701 C 384 821 355 905 251 962 L 251 860 C 292 820 306 782 306 693 Z"/>
      <path d="M 576 510 L 652 510 L 652 946 L 576 946 Z"/>
      <path d="M 362 625 L 789 625 L 758.05 686 L 362 686 Z"/>
      <path d="M 465.95 764 L 864 764 L 864 825 L 435 825 Z"/>
    </g></g>
    <g fill="#e34a39"><g transform="translate(58 61) rotate(11)">
      <path d="M-5.5-44H5.5L3-9H-3Z"/><circle r="4.6"/>
    </g></g>
    <g fill="#0099ff"><g transform="translate(73 66) rotate(34)">
      <path d="M-7-64H7L4-12H-4Z"/><circle r="6.2"/>
    </g></g>
  </svg>`;
  host.append(el);
  const start=performance.now();
  // Prefer the space above the ball. Test the same line boxes as the bounce
  // and keep the chosen side for the whole shout to avoid jumping around.
  const offsets=[
    [-50,-94],[-8,-94],[-92,-94],                   // Above and diagonally above
    [18,-50],[-138,-50],[18,-20],[-138,-20],       // Beside, including narrow line gaps
    [18,-70],[-138,-70],[-50,16]                   // Beside a low obstacle or below
  ];
  let anchor;
  function place({x,y}) {
    const k=Math.min(1.3,Math.max(.76,sim.r/17),sim.w/300,sim.h/160);
    const fitX=dx=>Math.max(3,Math.min(sim.w-120*k-3,x+dx*k));
    const fitY=dy=>Math.max(3,Math.min(sim.h-94*k-3,y+dy*k));
    if (!anchor) {
      let best=Infinity;
      for (const offset of offsets) {
        const left=fitX(offset[0])+3*k,top=fitY(offset[1])+5*k;
        const right=left+114*k,bottom=top+69*k;
        if (left<x+sim.r && right>x-sim.r && top<y+sim.r && bottom>y-sim.r) continue;
        let overlap=0;
        for (const b of sim.boxes) {
          const width=Math.min(right,b.right)-Math.max(left,b.left);
          const height=Math.min(bottom,b.bottom)-Math.max(top,b.top);
          if (width>0 && height>0) overlap+=width*height;
        }
        if (overlap<best) {best=overlap;anchor=offset}
        if (!best) break;
      }
      anchor??=offsets[0];
    }
    const left=fitX(anchor[0]),top=fitY(anchor[1]);
    el.style.transform='translate3d('+left+'px,'+top+'px,0) scale('+k+')';
  }
  place(sim.shape());
  return {el,start,place};
}

function mountSiteBall(main,modal,reduced,initialDiameter) {
  const landing=document.querySelector('.landing'), footer=document.querySelector('footer');
  const header=document.querySelector('.masthead');
  const dot=document.createElement('button');
  dot.type='button';
  dot.className='home-ball';
  dot.setAttribute('aria-label','点一下小球 / Tap the ball');
  const sim=new SiteBallMotion();
  const burstMs=1200, peakSpeedFactor=3;
  let burstEnd=0;
  let raf=0, last=0, dirty=true, start=0;
  let colorCycle=null, lastImpact=null, shout=null;
  function clearShout() {
    shout?.el.remove();
    shout=null;
  }
  function ouch() {
    if (!sim.w) return;
    if (!reduced.matches) sim.redirect();
    clearShout();
    shout=makeBallShout(sim,dot.parentNode);
    if (!raf) raf=requestAnimationFrame(frame);
    burstEnd=shout.start+burstMs; // Restart on each tap, never stack boosts.
  }
  // The ball may have moved out from under the pointer by the time it lifts.
  dot.addEventListener('pointerdown',e=>{
    if (e.button===0 && e.isPrimary) ouch();
  });
  dot.addEventListener('click',e=>{
    if (!e.detail) ouch(); // Keyboard and assistive activation.
  });
  const recoil=new Map();
  // Read only the visible layer. Scroll can move the article while its
  // toolbar stays pinned, so update their viewport rectangles together.
  function measure() {
    const w=document.documentElement.clientWidth,h=innerHeight;
    if (!w || !h) return;
    const r=ballRadius(w,h), pad=Math.max(3,22-r);
    const boxes=[];
    const add=({left,top,right,bottom},element=null,gap=0)=>{
      if (right<=left || bottom<=top || bottom+gap<0 || top-gap>h) return;
      boxes.push({left:left-gap,right:right+gap,top:top-gap,bottom:bottom+gap,element});
    };
    const protect=(area,selector,gap=pad)=>{
      for (const el of area.querySelectorAll(selector)) add(el.getBoundingClientRect(),null,gap);
    };
    // Wide artwork can fill the entire window. Keep a lane at the two
    // outside edges so a tall photo never traps the ball between frames.
    function artwork(el) {
      let {left,top,right,bottom,width,height}=el.getBoundingClientRect();
      // In fit mode the actual picture may occupy only part of its box.
      if (el.id==='large' && !el.closest('.full,.reading') && !el.classList.contains('print-area')) {
        const ratio=Number(el.getAttribute('width'))/Number(el.getAttribute('height'));
        const dx=Math.max(0,(width-height*ratio)/2);
        const dy=Math.max(0,(height-width/ratio)/2);
        left+=dx;right-=dx;top+=dy;bottom-=dy;
      }
      const edge=3*r;
      add({left:Math.max(left,edge),right:Math.min(right,w-edge),top,bottom});
    }
    function textLines(area) {
      const range=document.createRange();
      for (const block of area.querySelectorAll('p,h1,h2,h3,.tour-bottom > div,.plan-footer > span')) {
        if (block.matches('.cover-title,.work-index > h1')) continue;
        const bounds=block.getBoundingClientRect();
        if (!bounds.width || bounds.bottom<0 || bounds.top>h) continue;
        const walk=document.createTreeWalker(block,NodeFilter.SHOW_TEXT);
        for (let node=walk.nextNode();node;node=walk.nextNode()) {
          const content=node.data.trim();
          if (!content) continue;
          const offset=node.data.indexOf(content);
          range.setStart(node,offset);
          range.setEnd(node,offset+content.length);
          for (const {left,right,top,bottom} of range.getClientRects())
            add({left,right,top:top+1,bottom:bottom-1},block);
        }
      }
    }
    let divider;
    if (modal.open) {
      protect(modal,'.zoom-head');
      artwork(modal.querySelector('#large'));
    } else {
      const page=main.querySelector('.reader') || main.firstElementChild;
      if (!page) return;
      protect(header,'a,.back-to-grid');
      protect(footer,'a,button');
      // In phone landscape, leave the side margins open even if the
      // poster and controls together are taller than the viewport.
      const panel=page.querySelector('.screening')?.getBoundingClientRect();
      if (panel) add(panel,null,Math.min(pad,Math.max(0,panel.left-2.5*r)));
      protect(page,'.work-options,.adjacent,.ctrl,.tour-jump,.route-tabs,.plan-zoom,#play-tour,.textlink,.product-views');
      protect(page,'.studio-name,.ache-mark',0);
      for (const el of page.querySelectorAll('.work-cover,.project-image,.person-photo,.product-photo,.scene,.plan')) artwork(el);
      textLines(page);
      divider=page.querySelector('.statement')?.getBoundingClientRect().bottom;
    }
    sim.scene(w,h,boxes,{divider});
    dot.style.width=dot.style.height=sim.r*2+'px';
    dirty=false;
  }
  function react(hit) {
    const el=hit.element;
    if (!el || !el.animate || hit.strength<.2) return;
    const pull=-2.4*hit.strength;
    const move=v=>'translate('+hit.nx*pull*v+'px,'+hit.ny*pull*v+'px)';
    recoil.get(el)?.cancel();
    const anim=el.animate([
      {transform:move(0)},{transform:move(1),offset:.23},
      {transform:move(-.28),offset:.61},{transform:move(0)}
    ],{duration:260,easing:'ease-out'});
    recoil.set(el,anim);
    anim.onfinish=()=>recoil.delete(el);
  }
  function frame(time) {
    raf=0;
    if (dirty) measure();
    if (sim.w) {
      if (!colorCycle) {
        start=time;
        const red='#e34a39', gray='#767777', blue='#0099ff';
        const inks=[red,gray,blue];
        const duration=10000, fade=600;
        const hold=duration/inks.length-fade;
        const frames=[];
        let at=0;
        for (const backgroundColor of inks) {
          frames.push({backgroundColor,offset:at/duration});
          at+=hold;
          frames.push({backgroundColor,offset:at/duration,easing:'ease-in-out'});
          at+=fade;
        }
        // End the blue-to-red fade exactly where the next red hold begins.
        frames.push({backgroundColor:inks[0],offset:1});
        colorCycle=dot.animate(frames,{duration,iterations:Infinity});
        if (reduced.matches) colorCycle.pause();
      }
      // Sample the speed at mid-frame. Advancing the physics clock keeps
      // the burst through rebounds without altering the normal flight speed.
      const frameMs=last?Math.min(50,time-last):0;
      const remaining=Math.max(0,Math.min(1,(burstEnd-time+frameMs/2)/burstMs));
      const elapsed=frameMs/1000*(1+(peakSpeedFactor-1)*remaining**2);
      let flinch=1;
      if (shout) {
        const age=Math.max(0,time-shout.start);
        if (age>=900) clearShout();
        else {
          if (age<180) flinch-=.24*Math.sin(Math.PI*age/180);
          if (age>680) shout.el.style.opacity=(900-age)/220;
        }
      }
      const steps=reduced.matches?0:Math.max(1,Math.ceil(elapsed*144));
      for (let i=0;i<steps;i++) sim.step(elapsed/steps);
      if (sim.impact!==lastImpact) {lastImpact=sim.impact;react(lastImpact)}
      const s=sim.shape(), r=sim.r;
      const intro=initialDiameter?Math.max(0,1-(time-start)/190)**2:0;
      const scale=reduced.matches?1:flinch*(intro?1+intro*(Math.min(1,initialDiameter/(2*r))-1):1);
      dot.style.transform='translate3d('+(s.x-r)+'px,'+(s.y-r)+'px,0) rotate('+s.angle+'rad) scale('+s.sx*scale+','+s.sy*scale+')';
      shout?.place(s);
    }
    last=time;
    if (!reduced.matches || shout) raf=requestAnimationFrame(frame);
  }
  // Finishing or skipping the film only reveals Enter. Wait until the
  // landing page itself closes, including on history navigation.
  function ballHost() {
    if (!landing.hidden) return null;
    return modal.open ? modal : document.body;
  }
  function invalidate() {
    dirty=true;
    if (!raf && dot.isConnected && !document.hidden) raf=requestAnimationFrame(frame);
  }
  function sync() {
    const host=ballHost();
    if (!host) dot.remove();
    else if (dot.parentNode!==host) {
      host.append(dot);
      if (shout) host.append(shout.el);
    }
    last=0;
    cancelAnimationFrame(raf);
    raf=0;
    if (!host || reduced.matches || document.hidden) {
      sim.age=1;
      burstEnd=0;
      clearShout();
      for (const anim of recoil.values()) anim.cancel();
      recoil.clear();
      colorCycle?.pause();
    } else colorCycle?.play();
    invalidate();
  }
  const resize=new ResizeObserver(invalidate);
  for (const el of [header,main,footer,modal.querySelector('.zoom-head')]) resize.observe(el);
  // Routes, image changes and film cuts can replace content at equal height.
  const changes=new MutationObserver(invalidate);
  changes.observe(main,{childList:true,subtree:true});
  changes.observe(modal.querySelector('#large'),{attributes:true,attributeFilter:['src','style']});
  changes.observe(modal.querySelector('.zoom-frame'),{attributes:true,attributeFilter:['class']});
  const layers=new MutationObserver(()=>{
    if (dot.parentNode!==ballHost()) sync();
  });
  layers.observe(landing,{attributes:true,attributeFilter:['hidden']});
  layers.observe(modal,{attributes:true,attributeFilter:['open']});
  window.addEventListener('resize',invalidate);
  window.addEventListener('scroll',invalidate,{capture:true,passive:true});
  document.fonts.ready.then(invalidate);
  document.fonts.addEventListener('loadingdone',invalidate);
  reduced.addEventListener('change',sync);
  document.addEventListener('visibilitychange',sync);
  sync();
}
