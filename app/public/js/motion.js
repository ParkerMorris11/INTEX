/*
  Public site motion. Plain browser JavaScript, no dependencies.

  What it does, and only in full mode with motion allowed:
    1. Fade-up reveals   any element with [data-reveal], once, when it scrolls into view
    2. Count-up          any element with [data-count], from 0 to the number already in the HTML
    3. Headline shimmer  the home hero <h1 data-shimmer>, letter by letter
    4. Hero video        the home hero, only when <html data-video="on"> and the screen is wide
    5. Controls          prev/next/dots for [data-carousel], pause/play for [data-marquee]

  The mode contract:
    - "On" means html[data-mode="full"] and no prefers-reduced-motion. Then this script adds the
      class "motion" to <html>. Every hidden start state in the CSS hangs off that class, so with
      JavaScript off, in lite mode, or with reduced motion, the page is simply all there.
    - Another script (enhance.js) may switch data-mode to "full" or add data-video="on" after
      this one has run, or before. So we read the attributes at the start AND watch them.
    - The real text and the real numbers are always in the HTML. This script only animates them.
    - Nothing here asks the media host for anything unless the mode is full.
*/
(function () {
  'use strict';

  var root = document.documentElement;
  if (!('IntersectionObserver' in window) || !window.requestAnimationFrame || !window.matchMedia) return;

  var calmQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  var startedAt = Date.now();
  var active = false;
  var revealObserver = null;
  var countObserver = null;

  function wanted() {
    return root.getAttribute('data-mode') === 'full' && !calmQuery.matches;
  }

  /* Brand fonts: the light version skips them. Add the stylesheet once the mode is full. */
  function loadFonts() {
    var href = root.getAttribute('data-fonts');
    if (!href || root.getAttribute('data-mode') !== 'full') return;
    root.removeAttribute('data-fonts');
    var link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    document.head.appendChild(link);
  }

  function each(selector, fn, scope) {
    Array.prototype.forEach.call((scope || document).querySelectorAll(selector), fn);
  }

  /* ---------- 1. Fade-up reveals ---------- */
  function startReveals() {
    var viewH = window.innerHeight || root.clientHeight;
    revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        revealObserver.unobserve(entry.target);
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -6% 0px' });

    each('[data-reveal]', function (el) {
      if (el.classList.contains('is-in')) return;
      /* Already on screen (or above it) when motion turns on: show it as it is. No flash. */
      if (el.getBoundingClientRect().top < viewH * 0.92) {
        el.classList.add('is-in', 'is-in--now');
        return;
      }
      revealObserver.observe(el);
    });
  }

  function stopReveals() {
    if (revealObserver) revealObserver.disconnect();
    revealObserver = null;
    each('[data-reveal]', function (el) { el.classList.add('is-in', 'is-in--now'); });
  }

  /* ---------- 2. Count-up ---------- */
  var COUNT_MS = 700;

  function runCount(el) {
    var finalText = el.textContent;
    var target = Number(finalText.replace(/,/g, ''));
    /* Only whole numbers we can rebuild exactly. Anything else is left alone. */
    if (!isFinite(target) || target <= 0 || target.toLocaleString('en-US') !== finalText.trim()) return;

    /* Screen readers get the real number once, not every frame. */
    var spoken = document.createElement('span');
    spoken.className = 'sr-only';
    spoken.textContent = finalText;
    el.parentNode.insertBefore(spoken, el);
    el.setAttribute('aria-hidden', 'true');

    var t0 = null;
    function finish() {
      el.textContent = finalText;
      el.removeAttribute('aria-hidden');
      if (spoken.parentNode) spoken.parentNode.removeChild(spoken);
    }
    function frame(now) {
      if (!active) return finish();
      if (t0 === null) t0 = now;
      var p = Math.min((now - t0) / COUNT_MS, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      if (p >= 1) return finish();
      el.textContent = Math.round(target * eased).toLocaleString('en-US');
      window.requestAnimationFrame(frame);
    }
    el.textContent = '0';
    window.requestAnimationFrame(frame);
  }

  function startCounts() {
    var viewH = window.innerHeight || root.clientHeight;
    countObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        countObserver.unobserve(entry.target);
        runCount(entry.target);
      });
    }, { threshold: 0.6 });

    each('[data-count]', function (el) {
      if (el.hasAttribute('data-counted')) return;
      el.setAttribute('data-counted', '');
      /* A number the visitor has already seen stays still. */
      if (el.getBoundingClientRect().top < viewH) return;
      countObserver.observe(el);
    });
  }

  function stopCounts() {
    if (countObserver) countObserver.disconnect();
    countObserver = null;
  }

  /* ---------- 3. Hero headline shimmer ---------- */
  function shimmer() {
    var h = document.querySelector('[data-shimmer]');
    if (!h || h.hasAttribute('data-shimmered') || h.children.length) return;
    var text = h.textContent.replace(/\s+/g, ' ').trim();
    if (!text || text.length > 120) return;
    h.setAttribute('data-shimmered', '');

    /* Screen readers get the whole phrase once. The letters are for the eyes only. */
    var spoken = document.createElement('span');
    spoken.className = 'sr-only';
    spoken.textContent = text;

    var seen = document.createElement('span');
    seen.className = 'shimmer';
    seen.setAttribute('aria-hidden', 'true');
    var i = 0;
    text.split(' ').forEach(function (word, w, words) {
      var wordEl = document.createElement('span');
      wordEl.className = 'shimmer__word';
      /* Array.from keeps accented letters and emoji whole. */
      Array.from(word).forEach(function (ch) {
        var letter = document.createElement('span');
        letter.className = 'shimmer__letter';
        letter.textContent = ch;
        letter.style.setProperty('--i', String(i));
        i += 1;
        wordEl.appendChild(letter);
      });
      seen.appendChild(wordEl);
      if (w < words.length - 1) seen.appendChild(document.createTextNode(' '));
    });

    h.textContent = '';
    h.appendChild(spoken);
    h.appendChild(seen);
  }

  /* ---------- 4. Hero poster and video (from the media host, full mode only) ---------- */
  var VIDEO_MIN_WIDTH = 900;
  var POSTER_MIN_WIDTH = 600; /* tablets get the sharp poster too, even without the video */
  /* Real screen pixels (CSS width x pixel ratio), so a sharp laptop screen gets a sharp file. */
  var VIDEO_1080_PIXELS = 1200;
  var VIDEO_1440_PIXELS = 2400;
  var hero = document.querySelector('[data-hero-media]');
  var customHero = Boolean(hero && hero.hasAttribute('data-custom-hero'));
  var mediaHost = hero && !customHero ? hero.getAttribute('data-media-host') : '';
  var posterDone = false;
  var videoDone = false;
  var videoQueued = false;

  function mediaUrl(file) {
    return mediaHost + '/hero/' + file;
  }

  /* A visitor upgraded to full after the page arrived has no hero picture yet: add the small local one. */
  function ensureSmallPoster() {
    if (customHero || !hero || root.getAttribute('data-mode') !== 'full') return;
    var box = hero.querySelector('.hero__media');
    if (!box || box.querySelector('.hero__poster')) return;
    var small = new Image();
    small.className = 'hero__poster';
    small.alt = '';
    small.decoding = 'async';
    small.width = 960;
    small.height = 506;
    small.src = '/img/hero-poster-sm.jpg';
    box.insertBefore(small, box.firstChild);
  }

  /* Full mode: swap the small local poster for the sharp one. If it fails, nothing changes. */
  function loadPoster() {
    if (customHero || posterDone || !hero || !mediaHost) return;
    if (window.innerWidth < POSTER_MIN_WIDTH) return; /* phones keep the small local poster */
    posterDone = true;
    var box = hero.querySelector('.hero__media');
    if (!box) return;
    var img = new Image();
    img.className = 'hero__poster hero__poster--full';
    img.alt = '';
    img.decoding = 'async';
    img.onload = function () {
      box.appendChild(img);
      void img.offsetWidth;
      img.classList.add('is-ready');
    };
    img.src = mediaUrl('hero-poster.v2.jpg');
  }

  /* Which file to play. The names carry a version (v2) because the media host caches them for a
     year: a new video needs a new name. A connection the browser reports as slower than 4G gets
     one size down. */
  function pickVideo() {
    var pixels = window.innerWidth * Math.min(window.devicePixelRatio || 1, 2);
    var tier = pixels >= VIDEO_1440_PIXELS ? 2 : pixels >= VIDEO_1080_PIXELS ? 1 : 0;
    var net = navigator.connection && navigator.connection.effectiveType;
    if (net && net !== '4g' && tier > 0) tier -= 1;
    return ['hero-720.v2.mp4', 'hero-1080.v2.mp4', 'hero-1440.v2.mp4'][tier];
  }

  function buildVideo() {
    if (customHero || videoDone || !active || !hero || !mediaHost) return;
    if (root.getAttribute('data-video') !== 'on') return;
    if (window.innerWidth < VIDEO_MIN_WIDTH) return;
    var box = hero.querySelector('.hero__media');
    if (!box) return;
    videoDone = true;

    var video = document.createElement('video');
    video.className = 'hero__video';
    video.muted = true;
    video.defaultMuted = true;
    video.loop = true;
    video.autoplay = true;
    video.playsInline = true;
    video.setAttribute('muted', '');
    video.setAttribute('playsinline', '');
    video.setAttribute('aria-hidden', 'true');
    video.tabIndex = -1;
    video.preload = 'metadata';
    video.poster = mediaUrl('hero-poster.v2.jpg');

    var onScreen = true;
    var userPaused = false;
    var toggleBtn = document.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.className = 'btn btn--outline-light hero__video-toggle';
    toggleBtn.setAttribute('aria-pressed', 'false');
    toggleBtn.textContent = 'Pause video';

    function sync() {
      var shouldPlay = onScreen && !document.hidden && active && !userPaused;
      if (shouldPlay) {
        var p = video.play();
        if (p && typeof p.catch === 'function') p.catch(function () {});
      } else {
        video.pause();
      }
    }

    function togglePause() {
      if (!video.parentNode) return;
      userPaused = !userPaused;
      hero.classList.toggle('is-video-paused', userPaused);
      toggleBtn.setAttribute('aria-pressed', userPaused ? 'true' : 'false');
      toggleBtn.textContent = userPaused ? 'Play video' : 'Pause video';
      sync();
    }

    function giveUp() {
      /* The video did not load: take it away and keep the poster. */
      if (video.parentNode) video.parentNode.removeChild(video);
      if (toggleBtn.parentNode) toggleBtn.parentNode.removeChild(toggleBtn);
      hero.classList.remove('has-video');
    }

    video.addEventListener('playing', function () {
      video.classList.add('is-ready');
    });
    video.addEventListener('error', giveUp);

    var source = document.createElement('source');
    source.type = 'video/mp4';
    source.src = mediaUrl(pickVideo());
    source.addEventListener('error', giveUp);
    video.appendChild(source);
    box.appendChild(video);

    /* Do not play a video nobody can see: the next section covers the hero on scroll. */
    new IntersectionObserver(function (entries) {
      onScreen = entries[0].isIntersecting;
      sync();
    }, { threshold: 0.05 }).observe(hero);
    document.addEventListener('visibilitychange', sync);
    hero.motionSync = sync;
    toggleBtn.addEventListener('click', togglePause);
    var actionsHost = hero.querySelector('.hero__actions') || hero.querySelector('.hero__inner') || hero;
    actionsHost.appendChild(toggleBtn);
    /* Click the picture (not a link, button or the words) to pause or play it. */
    hero.addEventListener('click', function (e) {
      if (!video.parentNode || e.target.closest('a, button, h1, p')) return;
      togglePause();
    });
    hero.classList.add('has-video');
    sync();
  }

  /* The video waits for the page to be parsed and the browser to be idle, so it never slows the first paint. */
  function queueVideo() {
    if (videoQueued) return;
    videoQueued = true;
    /* Start once the page itself is parsed and the browser is idle, not after every image. */
    function go() {
      videoQueued = false; /* buildVideo may bail (data-video not on yet); a later refresh can queue again */
      buildVideo();
    }
    function later() {
      if (window.requestIdleCallback) window.requestIdleCallback(go, { timeout: 1500 });
      else window.setTimeout(go, 300);
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', later, { once: true });
    else later();
  }

  /* ---------- 5. Carousel and marquee controls (full mode only) ---------- */
  var widgetsReady = false;

  function makeBtn(cls, label, text) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = cls;
    b.setAttribute('aria-label', label);
    b.textContent = text;
    return b;
  }

  function initCarousel(box) {
    var track = box.querySelector('[data-carousel-track]');
    var slides = track ? Array.prototype.slice.call(track.children) : [];
    if (!track || slides.length < 2) return;
    var controls = document.createElement('div');
    controls.className = 'arc-carousel__controls';
    var prev = makeBtn('arc-carousel__btn', 'Previous photo', '\u2039');
    var next = makeBtn('arc-carousel__btn', 'Next photo', '\u203A');
    var dots = document.createElement('div');
    dots.className = 'arc-carousel__dots';
    var dotEls = slides.map(function (slide, i) {
      var d = makeBtn('arc-carousel__dot', 'Show photo ' + (i + 1) + ' of ' + slides.length, '');
      d.addEventListener('click', function () { goTo(i); });
      dots.appendChild(d);
      return d;
    });
    controls.appendChild(prev);
    controls.appendChild(dots);
    controls.appendChild(next);
    box.appendChild(controls);

    function maxScroll() {
      return Math.max(0, track.scrollWidth - track.clientWidth);
    }
    function targetFor(i) {
      return Math.min(maxScroll(), Math.max(0, slides[i].offsetLeft - track.offsetLeft));
    }
    function current() {
      var best = 0, bestGap = Infinity;
      slides.forEach(function (sl, i) {
        var gap = Math.abs(targetFor(i) - track.scrollLeft);
        if (gap < bestGap) { bestGap = gap; best = i; }
      });
      return best;
    }
    function paint() {
      var overflow = maxScroll() > 2;
      controls.hidden = !overflow;
      if (!overflow) return;
      var at = current();
      dotEls.forEach(function (d, i) {
        if (i === at) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current');
      });
      prev.disabled = at === 0;
      next.disabled = at === slides.length - 1;
    }
    function goTo(i) {
      i = Math.max(0, Math.min(slides.length - 1, i));
      track.scrollTo({ left: targetFor(i), behavior: calmQuery.matches ? 'auto' : 'smooth' });
    }
    prev.addEventListener('click', function () { goTo(current() - 1); });
    next.addEventListener('click', function () { goTo(current() + 1); });
    track.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(current() - 1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); goTo(current() + 1); }
    });
    track.addEventListener('scroll', function () { window.requestAnimationFrame(paint); }, { passive: true });
    window.addEventListener('resize', function () { window.requestAnimationFrame(paint); }, { passive: true });
    paint();
  }

  function initMarquee(box) {
    var btn = box.querySelector('[data-marquee-toggle]');
    if (!btn) return;
    function set(paused) {
      box.classList.toggle('is-paused', paused);
      btn.setAttribute('aria-pressed', paused ? 'true' : 'false');
      btn.setAttribute('aria-label', paused ? 'Resume partner logos' : 'Pause partner logos');
      btn.textContent = paused ? 'Resume' : 'Pause';
    }
    set(calmQuery.matches); /* starts paused when the visitor asked for less motion */
    btn.addEventListener('click', function () { set(btn.getAttribute('aria-pressed') !== 'true'); });
  }

  function initWidgets() {
    if (widgetsReady || root.getAttribute('data-mode') !== 'full') return;
    widgetsReady = true;
    each('[data-carousel]', initCarousel);
    each('[data-marquee]', initMarquee);
  }

  /* ---------- Turning motion on and off ---------- */
  function turnOn() {
    active = true;
    /* Hide the below-the-fold blocks only after they are marked, in the same frame. */
    startReveals();
    root.classList.add('motion');
    startCounts();
    /* The shimmer is a welcome, not a replay: only if full mode is known as the page arrives. */
    if (document.readyState !== 'complete' || Date.now() - startedAt < 600) shimmer();
    loadPoster();
    queueVideo();
  }

  function turnOff() {
    active = false;
    root.classList.remove('motion');
    stopReveals();
    stopCounts();
    if (hero && hero.motionSync) hero.motionSync();
  }

  function refresh() {
    loadFonts();
    initWidgets();
    ensureSmallPoster();
    if (root.getAttribute('data-mode') === 'full') loadPoster(); /* sharp poster even with reduced motion */
    var on = wanted();
    if (on && !active) turnOn();
    else if (!on && active) turnOff();
    else if (on) queueVideo(); /* data-video may have arrived after the mode did */
  }

  if ('MutationObserver' in window) {
    new MutationObserver(refresh).observe(root, { attributes: true, attributeFilter: ['data-mode', 'data-video'] });
  }
  if (typeof calmQuery.addEventListener === 'function') calmQuery.addEventListener('change', refresh);
  else if (typeof calmQuery.addListener === 'function') calmQuery.addListener(refresh);

  refresh();
})();
