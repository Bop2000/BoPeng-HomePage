/* The page, image links and video links also work without JavaScript. */
(function () {
  "use strict";

  // 1. Email links are assembled here, so the plain address never sits in the HTML for scrapers.
  //    <a data-u="name" data-d="domain.org" data-fill>...</a>  (data-fill also replaces the visible text)
  document.querySelectorAll("a[data-u][data-d]").forEach(function (a) {
    var addr = a.getAttribute("data-u") + "@" + a.getAttribute("data-d");
    a.href = "mailto:" + addr;
    if (a.hasAttribute("data-fill")) a.textContent = addr;
  });

  // Move the news strip by one item, including after a swipe or window resize.
  var carousel = document.querySelector(".highlights");
  var strip = carousel.querySelector(".news-strip");
  var rotation = carousel.querySelector(".rotation");
  var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var timer;
  var playing = !reducedMotion.matches;

  function slide(direction) {
    var step = strip.children[1].offsetLeft - strip.children[0].offsetLeft;
    var last = Math.round((strip.scrollWidth - strip.clientWidth) / step);
    var next = Math.round(strip.scrollLeft / step) + direction;
    if (next > last) next = 0;
    if (next < 0) next = last;
    strip.scrollTo({ left: next * step, behavior: reducedMotion.matches ? "instant" : "smooth" });
  }

  function scheduleSlides() {
    clearInterval(timer);
    if (playing && !document.hidden && !strip.matches(":hover, :focus-within")) {
      timer = setInterval(function () { slide(1); }, 6500);
    }
  }

  function setRotation(enabled) {
    playing = enabled;
    rotation.textContent = playing ? "Ⅱ" : "▶";
    rotation.setAttribute("aria-label", playing ? "Pause slideshow" : "Play slideshow");
    scheduleSlides();
  }

  carousel.querySelector(".slide-controls").hidden = false;
  carousel.classList.add("enhanced");
  carousel.querySelector(".prev").addEventListener("click", function () { setRotation(false); slide(-1); });
  carousel.querySelector(".next").addEventListener("click", function () { setRotation(false); slide(1); });
  rotation.addEventListener("click", function () { setRotation(!playing); });
  strip.addEventListener("pointerdown", function () { setRotation(false); });
  strip.addEventListener("mouseenter", scheduleSlides);
  strip.addEventListener("mouseleave", scheduleSlides);
  strip.addEventListener("focusin", scheduleSlides);
  strip.addEventListener("focusout", scheduleSlides);
  document.addEventListener("visibilitychange", scheduleSlides);
  reducedMotion.addEventListener("change", function () { setRotation(!reducedMotion.matches); });
  setRotation(playing);

  // Group only the figures and movies belonging to the selected paper.
  var dlg = document.getElementById("lightbox");
  if (!dlg || typeof dlg.showModal !== "function") return;
  var img = dlg.querySelector("img");
  var video = dlg.querySelector("video");
  var cap = dlg.querySelector("figcaption span");
  var source = dlg.querySelector("figcaption a");
  var controls = dlg.querySelector(".viewer-controls");
  var items, current;

  function clearMedia() {
    img.removeAttribute("src");
    if (video.hasAttribute("src")) {
      video.pause();
      video.removeAttribute("src");
      video.load();
    }
  }

  function showItem(index) {
    current = (index + items.length) % items.length;
    var link = items[current];
    var thumb = link.querySelector("img");
    var movie = link.pathname.endsWith(".mp4");
    clearMedia();
    controls.hidden = items.length < 2;
    controls.querySelector(".position").textContent = (current + 1) + " / " + items.length;
    cap.textContent = link.dataset.caption || "";
    source.hidden = !link.dataset.source;
    if (!source.hidden) source.href = link.dataset.source;
    img.hidden = movie;
    video.hidden = !movie;
    if (movie) {
      video.src = link.href;
      video.setAttribute("aria-label", cap.textContent);
      video.play().catch(function () { /* The player also has native controls. */ });
    } else {
      img.alt = thumb ? thumb.alt : (link.dataset.alt || cap.textContent);
      img.src = link.href;
    }
    dlg.scrollTop = 0;
  }

  document.querySelectorAll("a.pub-fig, a.map-zoom, a.pic, a.media-link").forEach(function (link) {
    link.addEventListener("click", function (e) {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      var gallery = link.closest(".pub-gallery");
      items = gallery ? Array.from(gallery.querySelectorAll("a")) : [link];
      showItem(items.indexOf(link));
      dlg.showModal();
    });
  });
  controls.querySelector(".prev").addEventListener("click", function () { showItem(current - 1); });
  controls.querySelector(".next").addEventListener("click", function () { showItem(current + 1); });
  dlg.addEventListener("keydown", function (e) {
    if (items.length < 2 || e.target === video) return;
    if (e.key === "ArrowLeft") showItem(current - 1);
    if (e.key === "ArrowRight") showItem(current + 1);
  });
  dlg.querySelector(".close").addEventListener("click", function () { dlg.close(); });
  dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("close", clearMedia);
})();
