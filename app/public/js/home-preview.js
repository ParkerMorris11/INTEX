(function () {
  var menu = document.querySelector(".menu-btn");
  var links = document.querySelector(".nav-links");
  if (menu && links) {
    menu.addEventListener("click", function () {
      var open = links.classList.toggle("open");
      menu.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.querySelectorAll("video.hero-bg").forEach(function (video) {
    if (reduced) {
      video.pause();
      return;
    }
    /* iOS ignores <source media>, so a phone keeps the desktop file and the
       built-in play control does nothing. Choose one file, then start it from
       a real tap: autoplay is often blocked on a phone. */
    var sources = video.querySelectorAll("source");
    var wide = window.matchMedia("(min-width: 900px)").matches;
    var chosen = "";
    for (var i = 0; i < sources.length; i++) {
      var media = sources[i].getAttribute("media");
      var src = sources[i].getAttribute("src");
      if (!src) continue;
      if (wide && media) chosen = src;
      if (!wide && !media) chosen = src;
    }
    if (!chosen && sources.length) chosen = sources[sources.length - 1].getAttribute("src") || "";
    if (chosen) {
      while (video.firstChild) video.removeChild(video.firstChild);
      video.src = chosen;
    }
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    video.setAttribute("playsinline", "");
    video.setAttribute("webkit-playsinline", "");

    var btn = video.parentElement ? video.parentElement.querySelector(".hero-play") : null;
    function showBtn() { if (btn) btn.hidden = false; }
    function hideBtn() { if (btn) btn.hidden = true; }
    function start() {
      video.muted = true;
      video.playsInline = true;
      var pending = video.play();
      if (pending && typeof pending.then === "function") {
        pending.then(function () {
          if (video.paused) showBtn();
          else hideBtn();
        }).catch(showBtn);
        return;
      }
      if (video.paused) showBtn();
      else hideBtn();
    }
    video.addEventListener("playing", hideBtn);
    if (btn) btn.addEventListener("click", start);
    start();
    /* Some phones never reject play() and never start. Show the button anyway. */
    window.setTimeout(function () {
      if (video.paused) showBtn();
    }, 800);
  });

  document.querySelectorAll("[data-reveal]").forEach(function (el) {
    if (reduced) {
      el.classList.add("is-in");
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      el.classList.add("is-in");
      io.disconnect();
    }, { threshold: 0.18 });
    io.observe(el);
  });

  document.querySelectorAll("[data-count]").forEach(function (el) {
    var target = Number(el.getAttribute("data-count"));
    var suffix = el.getAttribute("data-suffix") || "";
    var prefix = el.getAttribute("data-prefix") || "";
    function paint(value) {
      el.textContent = prefix + value.toLocaleString() + suffix;
    }
    if (reduced) {
      paint(target);
      return;
    }
    var started = false;
    var io = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting || started) return;
      started = true;
      var t0 = performance.now();
      function tick(now) {
        var p = Math.min(1, (now - t0) / 1200);
        var eased = 1 - Math.pow(1 - p, 3);
        paint(Math.round(target * eased));
        if (p < 1) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    }, { threshold: 0.2 });
    io.observe(el);
  });

  document.querySelectorAll("[data-carousel]").forEach(function (root) {
    var track = root.querySelector(".track");
    var prev = root.querySelector(".arrow.prev");
    var next = root.querySelector(".arrow.next");
    function step(dir) {
      var card = track.querySelector(":scope > *");
      var amount = card ? card.getBoundingClientRect().width + 18 : 400;
      track.scrollBy({ left: dir * amount, behavior: "smooth" });
    }
    if (prev) prev.addEventListener("click", function () { step(-1); });
    if (next) next.addEventListener("click", function () { step(1); });
  });

  document.querySelectorAll(".story").forEach(function (card) {
    card.addEventListener("click", function () {
      var open = card.classList.contains("is-open");
      document.querySelectorAll(".story").forEach(function (other) {
        other.classList.remove("is-open");
        other.setAttribute("aria-expanded", "false");
        var hidden = other.querySelector(".story-body");
        if (hidden) hidden.setAttribute("aria-hidden", "true");
      });
      if (!open) {
        card.classList.add("is-open");
        card.setAttribute("aria-expanded", "true");
        var body = card.querySelector(".story-body");
        if (body) body.setAttribute("aria-hidden", "false");
      }
    });
  });

  document.querySelectorAll(".acc details").forEach(function (item) {
    var pm = item.querySelector(".pm");
    function sync() { if (pm) pm.textContent = item.open ? "–" : "+"; }
    item.addEventListener("toggle", sync);
    sync();
  });

  var top = document.querySelector("[data-top]");
  if (top) {
    top.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  var form = document.querySelector("[data-inquiry]");
  if (form) {
    var org = form.querySelector("[name=organization]");
    function syncPath() {
      var picked = form.querySelector("input[name=path]:checked");
      if (org && picked) org.required = picked.value !== "donor";
    }
    form.addEventListener("change", syncPath);
    syncPath();
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var note = form.querySelector(".note");
      if (note) note.classList.add("show");
      form.reset();
      syncPath();
    });
  }

  var signin = document.querySelector("[data-signin]");
  if (signin) {
    signin.addEventListener("submit", function (event) {
      event.preventDefault();
      var picked = signin.querySelector("input[name=entry]:checked");
      window.location.href = picked && picked.value === "field" ? "field.html" : "admin.html";
    });
  }

  document.querySelectorAll("[data-entry]").forEach(function (button) {
    button.addEventListener("click", function () {
      var type = button.getAttribute("data-entry");
      document.querySelectorAll("[data-entry]").forEach(function (other) {
        var on = other === button;
        other.setAttribute("aria-pressed", on ? "true" : "false");
      });
      document.querySelectorAll("[data-entry-panel]").forEach(function (panel) {
        var show = panel.getAttribute("data-entry-panel") === type;
        panel.hidden = !show;
      });
    });
  });

  var fieldForm = document.querySelector("[data-field-entry]");
  if (fieldForm) {
    var fieldNote = document.querySelector(".phone .note");
    function showFieldNote() {
      if (fieldNote) fieldNote.classList.add("show");
    }
    fieldForm.addEventListener("submit", function (event) {
      event.preventDefault();
      showFieldNote();
    });
    var sync = document.querySelector("[data-sync]");
    if (sync) sync.addEventListener("click", showFieldNote);
  }
})();
