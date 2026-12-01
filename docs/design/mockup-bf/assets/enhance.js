/* ==========================================================================
   SR&C Two-Speed Progressive Enhancement (assets/enhance.js)
   Per docs/ADAPTIVE_SITE_PLAN.md:
   - Lite by default (≤1 MB, zero heavy JS libraries loaded).
   - Upgrades to Full mode ONLY when connection is good, Data Saver is off,
     prefers-reduced-motion is off, and the visitor hasn't chosen Lite mode.
   - Loads pinned CDN libraries in Full mode:
       * Lenis 1.1.18 (MIT) — smooth scroll
       * GSAP 3.12.5 + ScrollTrigger (Standard GSAP License) — reveals & parallax
       * Barba.js 2.10.3 (MIT) — silky page transitions
       * Swiper 11.1.15 (MIT) — swipeable gallery on Our Work
   ========================================================================== */

(function () {
  'use strict';

  var lenisInstance = null;
  var rafId = null;
  var libsLoaded = false;
  var barbaBooted = false;

  function shouldUpgradeToFull() {
    var saved = window.SRC_CORE ? window.SRC_CORE.getSavedMode() : null;
    if (saved === 'lite') return false;
    if (saved === 'full') return true;

    // Respect prefers-reduced-motion
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return false;
    }

    // Respect Network Information API (Data Saver, 2G/3G, very slow downlink)
    var conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    if (conn) {
      if (conn.saveData) return false;
      if (conn.effectiveType && /^(slow-2g|2g|3g)$/i.test(conn.effectiveType)) return false;
      if (typeof conn.downlink === 'number' && conn.downlink > 0 && conn.downlink < 1.0) return false;
    }

    // Respect low-memory devices
    if (typeof navigator.deviceMemory === 'number' && navigator.deviceMemory <= 2) {
      return false;
    }

    return true;
  }

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var existing = document.querySelector('script[src="' + src + '"]');
      if (existing) {
        if (existing.dataset.loaded === '1') return resolve();
        existing.addEventListener('load', resolve);
        existing.addEventListener('error', reject);
        return;
      }
      var s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.onload = function () {
        s.dataset.loaded = '1';
        resolve();
      };
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }

  function loadCss(href) {
    if (document.querySelector('link[href="' + href + '"]')) return;
    var l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = href;
    document.head.appendChild(l);
  }

  /* Swap 1200px WebP to 1600px high-res WebP in Full mode */
  function upgradeImages(scope) {
    var root = scope || document;
    root.querySelectorAll('img[data-full-src]').forEach(function (img) {
      var fullSrc = img.getAttribute('data-full-src');
      if (!fullSrc || img.getAttribute('src') === fullSrc) return;
      if (!img.dataset.liteSrc) img.dataset.liteSrc = img.getAttribute('src');
      var pre = new Image();
      pre.onload = function () {
        if (document.documentElement.dataset.mode === 'full') {
          img.setAttribute('src', fullSrc);
        }
      };
      pre.src = fullSrc;
    });
  }

  function downgradeImages() {
    document.querySelectorAll('img[data-lite-src]').forEach(function (img) {
      img.setAttribute('src', img.dataset.liteSrc);
    });
  }

  /* Lenis Smooth Scroll */
  function startLenis() {
    if (typeof window.Lenis === 'undefined' || lenisInstance) return;
    lenisInstance = new window.Lenis({
      duration: 1.05,
      easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); },
      smoothWheel: true
    });

    function raf(time) {
      if (!lenisInstance) return;
      lenisInstance.raf(time);
      if (window.ScrollTrigger) window.ScrollTrigger.update();
      rafId = requestAnimationFrame(raf);
    }
    rafId = requestAnimationFrame(raf);
  }

  function stopLenis() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (lenisInstance) {
      try { lenisInstance.destroy(); } catch (e) {}
      lenisInstance = null;
    }
  }

  /* GSAP ScrollTrigger Reveals & Subtle Image Parallax (never hides elements at opacity:0 initially) */
  function initMotion(scope) {
    if (typeof window.gsap === 'undefined' || typeof window.ScrollTrigger === 'undefined') return;
    var root = scope || document;
    var gsap = window.gsap;
    var ScrollTrigger = window.ScrollTrigger;
    gsap.registerPlugin(ScrollTrigger);

    // Clear old triggers on Barba page swap
    ScrollTrigger.getAll().forEach(function (t) { t.kill(); });

    // Gentle upward reveal for sections below the fold
    root.querySelectorAll('[data-reveal]').forEach(function (el) {
      var rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.92) return; // Already visible: keep untouched!
      gsap.from(el, {
        y: 26,
        opacity: 0.15,
        duration: 0.78,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: el,
          start: 'top 88%',
          once: true
        }
      });
    });

    // Subtle parallax on pillar & editorial images
    root.querySelectorAll('[data-parallax] img').forEach(function (img) {
      gsap.fromTo(img,
        { yPercent: -5, scale: 1.08 },
        {
          yPercent: 5,
          scale: 1.08,
          ease: 'none',
          scrollTrigger: {
            trigger: img.closest('[data-parallax]'),
            start: 'top bottom',
            end: 'bottom top',
            scrub: true
          }
        }
      );
    });
  }

  /* Swiper Gallery Upgrade on Our Work */
  function initSwipers(scope) {
    if (typeof window.Swiper === 'undefined') return;
    var root = scope || document;
    root.querySelectorAll('[data-swiper]').forEach(function (el) {
      if (el.swiper) return;
      new window.Swiper(el, {
        slidesPerView: 1.15,
        spaceBetween: 20,
        grabCursor: true,
        navigation: {
          nextEl: el.parentElement.querySelector('[data-swiper-next]'),
          prevEl: el.parentElement.querySelector('[data-swiper-prev]')
        },
        breakpoints: {
          640: { slidesPerView: 2.15, spaceBetween: 22 },
          1024: { slidesPerView: 3, spaceBetween: 26 }
        }
      });
    });
  }

  /* Barba.js Page Transitions (works seamlessly over HTTP; graceful curtain fallback on file://) */
  function initBarba() {
    if (barbaBooted) return;
    var curtain = document.querySelector('.page-curtain');
    var mark = curtain ? curtain.querySelector('.page-curtain__mark') : null;

    if (window.location.protocol !== 'file:' && typeof window.barba !== 'undefined' && typeof window.gsap !== 'undefined') {
      barbaBooted = true;
      var gsap = window.gsap;

      window.barba.init({
        preventRunning: true,
        transitions: [
          {
            name: 'navy-curtain-wipe',
            leave: function (data) {
              var done = this.async();
              if (!curtain) {
                gsap.to(data.current.container, { opacity: 0, duration: 0.28, onComplete: done });
                return;
              }
              var tl = gsap.timeline({ onComplete: done });
              tl.set(curtain, { transformOrigin: 'bottom center', opacity: 1 })
                .to(curtain, { scaleY: 1, duration: 0.42, ease: 'power3.inOut' })
                .to(mark, { opacity: 1, duration: 0.18 }, '-=0.15');
            },
            enter: function (data) {
              window.scrollTo(0, 0);
              if (lenisInstance) lenisInstance.scrollTo(0, { immediate: true });
              if (window.SRC_CORE) window.SRC_CORE.initPage(data.next.container);
              upgradeImages(data.next.container);
              initMotion(data.next.container);
              initSwipers(data.next.container);

              if (!curtain) {
                return gsap.from(data.next.container, { opacity: 0, duration: 0.35 });
              }
              var tl = gsap.timeline();
              tl.to(mark, { opacity: 0, duration: 0.15 })
                .set(curtain, { transformOrigin: 'top center' })
                .to(curtain, { scaleY: 0, duration: 0.45, ease: 'power3.inOut' })
                .set(curtain, { opacity: 0 });
              return tl;
            }
          }
        ]
      });
    } else if (curtain && typeof window.gsap !== 'undefined') {
      // Graceful local file:// transition feel when clicking internal mockup links
      barbaBooted = true;
      document.addEventListener('click', function (e) {
        if (document.documentElement.dataset.mode !== 'full') return;
        var a = e.target.closest('a[href]');
        if (!a) return;
        var href = a.getAttribute('href');
        if (!href || href.startsWith('#') || href.startsWith('http') || href.startsWith('mailto:') || href.startsWith('tel:')) return;
        if (e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank') return;

        e.preventDefault();
        window.gsap.timeline({
          onComplete: function () { window.location.href = href; }
        })
          .set(curtain, { transformOrigin: 'bottom center', opacity: 1 })
          .to(curtain, { scaleY: 1, duration: 0.28, ease: 'power2.inOut' });
      });
    }
  }

  function upgradeToFull(force) {
    if (!force && !shouldUpgradeToFull()) return;
    document.documentElement.dataset.mode = 'full';
    if (window.SRC_CORE) window.SRC_CORE.updateModeUI();

    upgradeImages(document);

    if (libsLoaded) {
      startLenis();
      initMotion(document);
      initSwipers(document);
      initBarba();
      return;
    }

    loadCss('https://cdn.jsdelivr.net/npm/swiper@11.1.15/swiper-bundle.min.css');

    Promise.all([
      loadScript('https://cdn.jsdelivr.net/npm/lenis@1.1.18/dist/lenis.min.js'),
      loadScript('https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js'),
      loadScript('https://cdn.jsdelivr.net/npm/@barba/core@2.10.3/dist/barba.umd.js'),
      loadScript('https://cdn.jsdelivr.net/npm/swiper@11.1.15/swiper-bundle.min.js')
    ])
      .then(function () {
        return loadScript('https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/ScrollTrigger.min.js');
      })
      .then(function () {
        libsLoaded = true;
        if (document.documentElement.dataset.mode !== 'full') return;
        startLenis();
        initMotion(document);
        initSwipers(document);
        initBarba();
      })
      .catch(function () {
        // Offline or CDN blocked: gracefully remain clean and functional
      });
  }

  function downgradeToLite() {
    document.documentElement.dataset.mode = 'lite';
    stopLenis();
    if (window.ScrollTrigger) {
      window.ScrollTrigger.getAll().forEach(function (t) { t.kill(); });
    }
    downgradeImages();
    if (window.SRC_CORE) window.SRC_CORE.updateModeUI();
  }

  window.SRC_UPGRADE_FULL = upgradeToFull;
  window.SRC_DOWNGRADE_LITE = downgradeToLite;

  // Upgrade only AFTER page load so Lite renders first with zero blocking
  function bootEnhance() {
    if (shouldUpgradeToFull()) {
      upgradeToFull(false);
    } else if (window.SRC_CORE) {
      window.SRC_CORE.updateModeUI();
    }
  }

  if (document.readyState === 'complete') {
    bootEnhance();
  } else {
    window.addEventListener('load', bootEnhance);
  }
})();
