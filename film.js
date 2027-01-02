// Keep the first 198 frames of the 48 fps master, then hold the original still.
const film = (() => {
  const hero = document.querySelector('.landing');
  const screen = hero.querySelector('.screen');
  const movie = hero.querySelector('video');
  const portrait = matchMedia('(max-aspect-ratio: 1/1)');
  const quiet = matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;
  const stop = 198 / 48;
  let serial = 0, tick = 0, watchdog = 0;
  // On wide stages the first close-up would lose the C. Fit its height and
  // extend only the blank stock between C and H. By frame 26 the full shot
  // occupies the viewport again, before the four letters come together.
  const opening = document.createElement('canvas');
  opening.className = 'opening';
  opening.hidden = true;
  opening.setAttribute('aria-hidden','true');
  screen.append(opening);
  const first = new Image();
  const compose = (source, seconds) => {
    const frame = seconds * 48;
    if (portrait.matches || frame >= 26) {
      opening.hidden = true;
      return;
    }
    const width = screen.clientWidth, height = screen.clientHeight;
    if (!height || width / height <= 16 / 9) {
      opening.hidden = true;
      return;
    }
    const ctx = opening.getContext('2d', {alpha:false});
    if (!ctx) return;
    const w = 1920, h = Math.round(w * height / width);
    if (opening.width !== w || opening.height !== h) {
      opening.width = w;
      opening.height = h;
    }
    const t = Math.max(0,(frame-16)/10);
    const ease = t*t*(3-2*t);
    const paper = (1080-h)*(1-ease);
    const scale = 1 - paper/1080;
    const y = (h-1080*scale)*parseFloat(getComputedStyle(screen).getPropertyValue('--trim'))/100;
    const seam = Math.round(w * (.35 + .14*t));
    const left = (w-w*scale)*.658;
    ctx.fillStyle = '#fbfbfb';
    ctx.fillRect(0,0,w,h);
    ctx.drawImage(source,0,0,seam,1080,0,y,seam*scale,1080*scale);
    ctx.drawImage(source,seam,0,w-seam,1080,left+seam*scale,y,(w-seam)*scale,1080*scale);
    // The blue stroke arrives from beyond the right edge of the master.
    const edge = left+w*scale;
    ctx.drawImage(source,w-4,0,4,1080,edge-1,y,w-edge+1,1080*scale);
    opening.hidden = false;
  };
  first.onload = () => {
    if (screen.classList.contains('loading')) compose(first,0);
  };

  function clear() {
    ++serial;
    clearTimeout(watchdog);
    cancelAnimationFrame(tick);
    movie.pause();
  }
  function rest() {
    clear();
    opening.hidden = true;
    root.classList.remove('enter', 'screening');
    screen.classList.remove('live', 'loading');
  }
  function follow() {
    if (!root.classList.contains('screening')) return;
    if (movie.currentTime >= stop) {
      rest();
      return;
    }
    if (movie.currentTime > lastTime) {
      lastTime = movie.currentTime;
      progressedAt = performance.now();
    } else if (performance.now() - progressedAt > 2400) {
      rest();
      return;
    }
    if (movie.readyState >= 2 && (movie.currentTime < .56 || !opening.hidden)) compose(movie,movie.currentTime);
    tick = requestAnimationFrame(follow);
  }
  let lastTime = 0, progressedAt = 0;
  // Buffer just the matching orientation while the portfolio scripts load.
  // Use the same video element for playback so its response can be reused.
  function prepare() {
    const file = portrait.matches ? 'media/portrait.mp4?v=20.77' : 'media/half-c.mp4?v=20.77';
    if (movie.getAttribute('src') === file) return;
    movie.poster = portrait.matches ? 'media/portrait-start.webp' : 'media/wide-start.webp';
    movie.muted = true;
    movie.preload = 'auto';
    movie.src = file;
  }
  if (root.classList.contains('enter')) prepare();
  function start() {
    clear();
    const request = serial;
    prepare();
    if (movie.currentTime > 0) movie.currentTime = 0;
    screen.classList.add('loading');
    root.classList.add('screening');
    root.classList.remove('enter');
    if (!portrait.matches) {
      if (first.naturalWidth) compose(first,0);
      else first.src = movie.poster;
    }
    watchdog = setTimeout(() => { if (serial === request) rest(); }, 2400);
    movie.play().then(() => {
      if (request !== serial) return;
      clearTimeout(watchdog);
      screen.classList.remove('loading');
      screen.classList.add('live');
      lastTime = movie.currentTime;
      progressedAt = performance.now();
      follow();
    }).catch(() => { if (request === serial) rest(); });
  }
  // A direct visit to a project or a return from the index skips the intro.
  function show(on, enter = false) {
    hero.hidden = !on;
    if (on && enter && !quiet.matches && !navigator.connection?.saveData) start();
    else rest();
  }
  function skip() {
    if (root.classList.contains('screening')) rest();
  }
  hero.addEventListener('click', skip);
  document.addEventListener('keydown', e => {
    if (['Escape', 'Tab', 'Enter', ' '].includes(e.key)) skip();
  });
  movie.addEventListener('ended', () => rest());
  movie.addEventListener('error', () => rest());
  portrait.addEventListener('change', () => rest());
  quiet.addEventListener('change', () => { if (quiet.matches) rest(); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) skip();
  });
  // Match the size of the dot on the final frame without fixing its next position.
  function ballDiameter() {
    return screen.querySelector('.print').getBoundingClientRect().width*(portrait.matches ? .02593 : .01667);
  }
  return {show,ballDiameter};
})();
