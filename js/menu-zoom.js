(function () {
  "use strict";

  var modal, stage, img, titleEl, resetBtn, prevBtn, nextBtn;
  var slides = [];
  var idx = 0;
  var scale = 1;
  var posX = 0;
  var posY = 0;

  function createModalIfNeeded() {
    if (document.getElementById("asrMenuZoomBox")) return;

    modal = document.createElement("div");
    modal.id = "asrMenuZoomBox";
    modal.style.cssText =
      "display:none;position:fixed;inset:0;z-index:2147483647;" +
      "background:rgba(10,16,28,0.97);flex-direction:column;" +
      "user-select:none;touch-action:none;";

    modal.innerHTML =
      '<div style="display:flex;align-items:center;justify-content:space-between;padding:12px 16px;color:#fff;gap:8px;background:rgba(0,0,0,0.45);">' +
        '<span id="asrMzTitle" style="font-weight:700;font-size:0.95rem;color:#c9a268;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">Menyu</span>' +
        '<div style="display:flex;gap:8px;align-items:center;flex-shrink:0;">' +
          '<button type="button" id="asrMzOut" style="width:36px;height:36px;border-radius:50%;border:1px solid #c9a268;background:rgba(255,255,255,0.14);color:#fff;font-size:1.2rem;font-weight:700;cursor:pointer;">−</button>' +
          '<button type="button" id="asrMzReset" style="height:36px;padding:0 11px;border-radius:999px;border:1px solid #c9a268;background:rgba(255,255,255,0.14);color:#fff;font-size:0.85rem;font-weight:700;cursor:pointer;">100%</button>' +
          '<button type="button" id="asrMzIn" style="width:36px;height:36px;border-radius:50%;border:1px solid #c9a268;background:rgba(255,255,255,0.14);color:#fff;font-size:1.2rem;font-weight:700;cursor:pointer;">+</button>' +
          '<button type="button" id="asrMzClose" style="width:38px;height:38px;border-radius:50%;border:none;background:#c9a268;color:#111827;font-size:1.35rem;font-weight:700;cursor:pointer;">&times;</button>' +
        '</div>' +
      '</div>' +
      '<div id="asrMzStage" style="position:relative;flex:1;width:100%;overflow:hidden;display:flex;align-items:center;justify-content:center;cursor:grab;">' +
        '<img id="asrMzImg" src="" alt="" style="max-width:96vw;max-height:80vh;object-fit:contain;border-radius:12px;transform-origin:center center;will-change:transform;-webkit-user-drag:none;pointer-events:none;">' +
      '</div>' +
      '<button type="button" id="asrMzPrev" aria-label="Oldingi" style="position:fixed;left:12px;top:50%;transform:translateY(-50%);width:42px;height:42px;border-radius:50%;border:none;background:#c9a268;color:#111827;font-size:1.4rem;font-weight:700;cursor:pointer;z-index:2;">&#8249;</button>' +
      '<button type="button" id="asrMzNext" aria-label="Keyingi" style="position:fixed;right:12px;top:50%;transform:translateY(-50%);width:42px;height:42px;border-radius:50%;border:none;background:#c9a268;color:#111827;font-size:1.4rem;font-weight:700;cursor:pointer;z-index:2;">&#8250;</button>' +
      '<div style="text-align:center;padding:10px 14px 14px;font-size:0.82rem;color:rgba(255,255,255,0.78);">Yaqinlashtirish: + / − yoki 2 marta bosing · Surish: barmoq yoki sichqoncha bilan torting</div>';

    document.body.appendChild(modal);

    stage = document.getElementById("asrMzStage");
    img = document.getElementById("asrMzImg");
    titleEl = document.getElementById("asrMzTitle");
    resetBtn = document.getElementById("asrMzReset");
    prevBtn = document.getElementById("asrMzPrev");
    nextBtn = document.getElementById("asrMzNext");

    document.getElementById("asrMzIn").onclick = function () { zoomBy(0.5); };
    document.getElementById("asrMzOut").onclick = function () { zoomBy(-0.5); };
    resetBtn.onclick = function () { scale = 1; posX = 0; posY = 0; applyTransform(true); };
    document.getElementById("asrMzClose").onclick = closeViewer;
    prevBtn.onclick = function (e) { e.stopPropagation(); showSlide(idx - 1); };
    nextBtn.onclick = function (e) { e.stopPropagation(); showSlide(idx + 1); };

    stage.addEventListener("wheel", function (e) {
      if (modal.style.display !== "flex") return;
      e.preventDefault();
      zoomBy(e.deltaY < 0 ? 0.35 : -0.35);
    }, { passive: false });

    var dragging = false, sx = 0, sy = 0, lastTap = 0;
    stage.addEventListener("mousedown", function (e) {
      if (e.button !== 0) return;
      dragging = true;
      sx = e.clientX - posX;
      sy = e.clientY - posY;
    });
    window.addEventListener("mousemove", function (e) {
      if (!dragging || scale <= 1) return;
      posX = e.clientX - sx;
      posY = e.clientY - sy;
      applyTransform(false);
    });
    window.addEventListener("mouseup", function () { dragging = false; });

    stage.addEventListener("dblclick", function () {
      scale = scale > 1 ? 1 : 2.2;
      posX = 0;
      posY = 0;
      applyTransform(true);
    });

    var mode = "", tx = 0, ty = 0, d0 = 0, s0 = 1;
    function dist(t) {
      return Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    }
    stage.addEventListener("touchstart", function (e) {
      if (e.touches.length === 2) {
        mode = "pinch";
        d0 = dist(e.touches);
        s0 = scale;
      } else if (e.touches.length === 1) {
        var now = Date.now();
        if (now - lastTap < 280) {
          scale = scale > 1 ? 1 : 2.2;
          posX = 0;
          posY = 0;
          applyTransform(true);
          lastTap = 0;
          return;
        }
        lastTap = now;
        mode = "pan";
        tx = e.touches[0].clientX - posX;
        ty = e.touches[0].clientY - posY;
      }
    }, { passive: true });

    stage.addEventListener("touchmove", function (e) {
      if (mode === "pinch" && e.touches.length === 2) {
        e.preventDefault();
        scale = Math.min(4, Math.max(1, +(s0 * (dist(e.touches) / d0)).toFixed(2)));
        applyTransform(false);
      } else if (mode === "pan" && e.touches.length === 1 && scale > 1) {
        e.preventDefault();
        posX = e.touches[0].clientX - tx;
        posY = e.touches[0].clientY - ty;
        applyTransform(false);
      }
    }, { passive: false });

    stage.addEventListener("touchend", function (e) {
      if (mode === "pan" && scale === 1 && e.changedTouches.length === 1) {
        var dx = e.changedTouches[0].clientX - tx;
        if (Math.abs(dx) > 55 && slides.length > 1) showSlide(dx < 0 ? idx + 1 : idx - 1);
      }
      if (e.touches.length === 0) mode = "";
    }, { passive: true });

    document.addEventListener("keydown", function (e) {
      if (!modal || modal.style.display !== "flex") return;
      if (e.key === "Escape") closeViewer();
      if (e.key === "ArrowLeft") showSlide(idx - 1);
      if (e.key === "ArrowRight") showSlide(idx + 1);
      if (e.key === "+" || e.key === "=") zoomBy(0.4);
      if (e.key === "-") zoomBy(-0.4);
    });
  }

  function applyTransform(smooth) {
    if (!img) return;
    img.style.transition = smooth ? "transform 0.2s ease" : "none";
    if (scale <= 1) {
      scale = 1;
      posX = 0;
      posY = 0;
    }
    img.style.transform = "translate(" + posX + "px," + posY + "px) scale(" + scale + ")";
    if (resetBtn) resetBtn.textContent = Math.round(scale * 100) + "%";
  }

  function showSlide(newIdx) {
    if (!slides.length) return;
    idx = (newIdx + slides.length) % slides.length;
    var el = slides[idx];
    img.src = el.currentSrc || el.getAttribute("src") || "";
    img.alt = el.alt || "";
    scale = 1;
    posX = 0;
    posY = 0;
    applyTransform(false);
    titleEl.textContent = (el.alt ? el.alt + " · " : "Menyu · ") + (idx + 1) + " / " + slides.length;
    var multi = slides.length > 1;
    prevBtn.style.display = multi ? "flex" : "none";
    nextBtn.style.display = multi ? "flex" : "none";
  }

  function openViewer(clickedImg) {
    createModalIfNeeded();
    slides = Array.prototype.slice.call(
      document.querySelectorAll("#dishes .ms-slide img, .menu-slider-wrap img, #msTrack img")
    );
    if (!slides.length && clickedImg) slides = [clickedImg];
    if (!slides.length) return;

    var found = clickedImg ? slides.indexOf(clickedImg) : 0;
    showSlide(found >= 0 ? found : 0);
    modal.style.display = "flex";
    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
  }

  function closeViewer() {
    if (!modal) return;
    modal.style.display = "none";
    document.documentElement.style.overflow = "";
    document.body.style.overflow = "";
  }

  function zoomBy(delta) {
    scale = Math.min(4, Math.max(1, +(scale + delta).toFixed(2)));
    applyTransform(true);
  }

  document.addEventListener("click", function (e) {
    var imgEl = e.target.closest("#dishes .ms-slide img, .menu-slider-wrap .ms-slide img, #msTrack img");
    if (imgEl) {
      e.preventDefault();
      e.stopPropagation();
      openViewer(imgEl);
      return;
    }

    var slideEl = e.target.closest("#dishes .ms-slide, .menu-slider-wrap .ms-slide");
    if (slideEl && !e.target.closest(".ms-btn")) {
      var innerImg = slideEl.querySelector("img");
      if (innerImg) {
        e.preventDefault();
        e.stopPropagation();
        openViewer(innerImg);
      }
    }
  }, true);
})();