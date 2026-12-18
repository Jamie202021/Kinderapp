/* Lernfuchs Landingpage – kleine Extras, die Seite funktioniert auch ohne. */
(function () {
  "use strict";
  var doc = document.documentElement;
  doc.classList.add("js");

  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Stumme Demo-Clips sicher starten (auch wenn der Browser Autoplay verzögert).
  function playVideos() {
    Array.prototype.slice.call(document.querySelectorAll("video")).forEach(function (video) {
      video.muted = true;
      try {
        var started = video.play();
        if (started && typeof started.catch === "function") started.catch(function () {});
      } catch (e) { /* Poster bleibt sichtbar */ }
    });
  }
  playVideos();
  window.addEventListener("load", playVideos);
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) playVideos();
  });

  var items = Array.prototype.slice.call(document.querySelectorAll("[data-reveal]"));
  if (reduce || !("IntersectionObserver" in window)) {
    items.forEach(function (el) { el.classList.add("in"); });
    return;
  }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("in");
      io.unobserve(entry.target);
    });
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
  items.forEach(function (el) { io.observe(el); });
})();
