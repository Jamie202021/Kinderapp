/* Lernfuchs Landingpage – kleine Extras, die Seite funktioniert auch ohne. */
(function () {
  "use strict";
  var doc = document.documentElement;
  doc.classList.add("js");

  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Stumme Demo-Clips erst starten, wenn sie sichtbar sind (spart Datenvolumen).
  var videos = Array.prototype.slice.call(document.querySelectorAll("video"));
  function playVideo(video) {
    video.muted = true;
    try {
      var started = video.play();
      if (started && typeof started.catch === "function") started.catch(function () {});
    } catch (e) { /* Poster bleibt sichtbar */ }
  }
  function pauseVideo(video) {
    try { video.pause(); } catch (e) { /* ignore */ }
  }
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) return;
    videos.forEach(pauseVideo);
  });
  if (!reduce && "IntersectionObserver" in window) {
    var videoObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (document.hidden) return;
        if (entry.isIntersecting) playVideo(entry.target);
        else pauseVideo(entry.target);
      });
    }, { rootMargin: "160px 0px", threshold: 0.05 });
    videos.forEach(function (video) { videoObserver.observe(video); });
  } else {
    videos.forEach(playVideo);
  }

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
