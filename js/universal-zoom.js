(function () {
  "use strict";

  window.__asrZoomReady = true;

  var overlay, stage, imgEl, titleEl, counterEl, zoomBadge, prevBtn, nextBtn;
  var gallery = [];
  var currentIndex = 0;
  var scale = 1;
  var panX = 0;
  var panY = 0;

  var MIN_SCALE = 1;
  var MAX_SCALE = 4;

  function createViewer() {
    if (document.getElementById("asrUniversalZoom")) return;

    overlay = document.createElement("div");
    overlay.id = "asrUniversalZoom";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.style.cssText = [
      "display:none",
      "position:fixed",
      "inset:0",
      "z-index:2147483647",
      "background:rgba(8,14,24,0.97)",
      "backdrop-filter:blur(8px)",
      "flex-direction:column",
      "user-select:none",
      "touch-action:none"
    ].join(";");

    overlay.innerHTML =
      '<div style="display:flex;align-items:center;justify-content:space-between;padding:12px 14px;gap:10px;background:rgba(0,0,0,0.55);border-bottom:1px solid rgba(201,162,104,0.2);">' +
        '<div style="min-width:0;display:flex;flex-direction:column;">' +
          '<span id="auzTitle" style="font-weight:700;font-size:0.95rem;color:#c9a268;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;"></span>' +
          '<span id="auzCounter" style="font-size:0.78rem;color:rgba(255,255,255,0.72);"></span>' +
        '</div>' +
        '<div style="display:flex;align-items:center;gap:6px;flex-shrink:0;">' +
          '<button type="button" id="auzOut" aria-label="Kichiklashtirish" style="width:36px;height:36px;border-radius:50%;border:1px solid rgba(201,162,104,0.6);background:rgba(255,255,255,0.12);color:#fff;font-size:1.2rem;font-weight:700;cursor:pointer;">−</button>' +
          '<button type="button" id="auzReset" aria-label="Asl holati" style="height:36px;padding:0 11px;border-radius:999px;border:1px solid rgba(201,162,104,0.6);background:rgba(255,255,255,0.12);color:#fff;font-size:0.82rem;font-weight:700;cursor:pointer;">100%</button>' +
          '<button type="button" id="auzIn" aria-label="Yaqinlashtirish" style="width:36px;height:36px;border-radius:50%;border:1px solid rgba(201,162,104,0.6);background:rgba(255,255,255,0.12);color:#fff;font-size:1.2rem;font-weight:700;cursor:pointer;">+</button>' +
          '<button type="button" id="auzClose" aria-label="Yopish" style="width:38px;height:38px;border-radius:50%;border:none;background:#c9a268;color:#0b1320;font-size:1.35rem;font-weight:800;cursor:pointer;">&times;</button>' +
        '</div>' +
      '</div>' +
      '<div id="auzStage" style="position:relative;flex:1;width:100%;overflow:hidden;display:flex;align-items:center;justify-content:center;cursor:grab;">' +
        '<img id="auzImg" src="" alt="" style="max-width:95vw;max-height:78vh;object-fit:contain;border-radius:12px;transform-origin:center center;will-change:transform;-webkit-user-drag:none;pointer-events:none;box-shadow:0 12px 40px rgba(0,0,0,0.6);">' +
      '</div>' +
      '<button type="button" id="auzPrev" aria-label="Oldingi rasm" style="position:fixed;left:12px;top:50%;transform:translateY(-50%);width:42px;height:42px;border-radius:50%;border:none;background:rgba(201,162,104,0.92);color:#0b1320;font-size:1.45rem;font-weight:700;cursor:pointer;z-index:3;box-shadow:0 4px 16px rgba(0,0,0,0.4);">&#8249;</button>' +
      '<button type="button" id="auzNext" aria-label="Keyingi rasm" style="position:fixed;right:12px;top:50%;transform:translateY(-50%);width:42px;height:42px;border-radius:50%;border:none;background:rgba(201,162,104,0.92);color:#0b1320;font-size:1.45rem;font-weight:700;cursor:pointer;z-index:3;box-shadow:0 4px 16px rgba(0,0,0,0.4);">&#8250;</button>' +
      '<div style="text-align:center;padding:10px 14px 14px;font-size:0.8rem;color:rgba(255,255,255,0.72);background:rgba(0,0,0,0.35);">Yaqinlashtirish: + / −, 2 marta bosish yoki 2 barmoq · Surish: barmoq yoki sichqoncha bilan torting</div>';

    document.body.appendChild(overlay);

    stage = document.getElementById("auzStage");
    imgEl = document.getElementById("auzImg");
    titleEl = document.getElementById("auzTitle");
    counterEl = document.getElementById("auzCounter");
    zoomBadge = document.getElementById("auzReset");
    prevBtn = document.getElementById("auzPrev");
    nextBtn = document.getElementById("auzNext");

    document.getElementById("auzIn").addEventListener("click", function (e) {
      e.stopPropagation();
      setZoom(scale + 0.5);
    });
    document.getElementById("auzOut").addEventListener("click", function (e) {
      e.stopPropagation();
      setZoom(scale - 0.5);
    });
    zoomBadge.addEventListener("click", function (e) {
      e.stopPropagation();
      resetTransform(true);
    });
    document.getElementById("auzClose").addEventListener("click", function (e) {
      e.stopPropagation();
      closeViewer();
    });
    overlay.addEventListener("click", function (e) {
      if (e.target === overlay) closeViewer();
    });

    prevBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      showAt(currentIndex - 1);
    });
    nextBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      showAt(currentIndex + 1);
    });

    stage.addEventListener("wheel", function (e) {
      if (overlay.style.display !== "flex") return;
      e.preventDefault();
      setZoom(scale + (e.deltaY < 0 ? 0.35 : -0.35));
    }, { passive: false });

    var isDragging = false, dragStartX = 0, dragStartY = 0;
    stage.addEventListener("mousedown", function (e) {
      if (e.button !== 0) return;
      isDragging = true;
      stage.style.cursor = "grabbing";
      dragStartX = e.clientX - panX;
      dragStartY = e.clientY - panY;
    });
    window.addEventListener("mousemove", function (e) {
      if (!isDragging || scale <= 1) return;
      panX = e.clientX - dragStartX;
      panY = e.clientY - dragStartY;
      applyTransform(false);
    });
    window.addEventListener("mouseup", function () {
      if (!isDragging) return;
      isDragging = false;
      stage.style.cursor = "grab";
    });

    var lastTapTime = 0;
    stage.addEventListener("dblclick", function () {
      if (scale > 1) {
        resetTransform(true);
      } else {
        scale = 2.2;
        panX = 0;
        panY = 0;
        applyTransform(true);
      }
    });

    var touchMode = "";
    var tStartX = 0, tStartY = 0, startDist = 0, startScale = 1;

    function touchDistance(t) {
      return Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    }

    stage.addEventListener("touchstart", function (e) {
      if (e.touches.length === 2) {
        touchMode = "pinch";
        startDist = touchDistance(e.touches);
        startScale = scale;
      } else if (e.touches.length === 1) {
        var now = Date.now();
        if (now - lastTapTime < 280) {
          if (scale > 1) {
            resetTransform(true);
          } else {
            scale = 2.2;
            panX = 0;
            panY = 0;
            applyTransform(true);
          }
          lastTapTime = 0;
          return;
        }
        lastTapTime = now;
        touchMode = "pan";
        tStartX = e.touches[0].clientX - panX;
        tStartY = e.touches[0].clientY - panY;
      }
    }, { passive: true });

    stage.addEventListener("touchmove", function (e) {
      if (touchMode === "pinch" && e.touches.length === 2) {
        e.preventDefault();
        var ratio = touchDistance(e.touches) / (startDist || 1);
        setZoom(startScale * ratio, false);
      } else if (touchMode === "pan" && e.touches.length === 1 && scale > 1) {
        e.preventDefault();
        panX = e.touches[0].clientX - tStartX;
        panY = e.touches[0].clientY - tStartY;
        applyTransform(false);
      }
    }, { passive: false });

    stage.addEventListener("touchend", function (e) {
      if (touchMode === "pan" && scale === 1 && e.changedTouches.length === 1) {
        var dx = e.changedTouches[0].clientX - tStartX;
        if (Math.abs(dx) > 60 && gallery.length > 1) {
          showAt(currentIndex + (dx < 0 ? 1 : -1));
        }
      }
      if (e.touches.length === 0) touchMode = "";
    }, { passive: true });

    document.addEventListener("keydown", function (e) {
      if (!overlay || overlay.style.display !== "flex") return;
      if (e.key === "Escape") closeViewer();
      if (e.key === "ArrowLeft") showAt(currentIndex - 1);
      if (e.key === "ArrowRight") showAt(currentIndex + 1);
      if (e.key === "+" || e.key === "=") setZoom(scale + 0.4);
      if (e.key === "-") setZoom(scale - 0.4);
    });
  }

  function applyTransform(smooth) {
    if (!imgEl) return;
    if (scale <= 1) {
      scale = 1;
      panX = 0;
      panY = 0;
    }
    imgEl.style.transition = smooth ? "transform 0.2s ease" : "none";
    imgEl.style.transform = "translate(" + panX + "px," + panY + "px) scale(" + scale + ")";
    if (zoomBadge) zoomBadge.textContent = Math.round(scale * 100) + "%";
  }

  function resetTransform(smooth) {
    scale = 1;
    panX = 0;
    panY = 0;
    applyTransform(smooth);
  }

  function setZoom(nextScale, smooth) {
    scale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, +nextScale.toFixed(2)));
    applyTransform(smooth !== false);
  }

  function isEligibleImg(im) {
    if (!im || im.tagName !== "IMG") return false;
    if (!im.getAttribute("src")) return false;
    if (im.closest("header, footer, .logo, nav, #asrUniversalZoom, #asrZoomOverlay, #galLightbox")) return false;
    if (im.closest(".room-slide[data-missing='1']")) return false;
    return true;
  }

  function collectContextImages(clickedImg) {
    /* 1. Xona karuseli ichidagi rasmlar */
    var carousel = clickedImg.closest(".room-carousel, .fac-img-wrap");
    if (carousel) {
      var roomImgs = Array.prototype.slice.call(carousel.querySelectorAll(".room-slide img")).filter(isEligibleImg);
      if (roomImgs.length) return roomImgs;
    }

    /* 2. Restoran menyu slayderi ichidagi rasmlar */
    var menuWrap = clickedImg.closest(".menu-slider-wrap, #dishes");
    if (menuWrap && menuWrap.querySelectorAll(".ms-slide img").length) {
      var menuImgs = Array.prototype.slice.call(menuWrap.querySelectorAll(".ms-slide img")).filter(isEligibleImg);
      if (menuImgs.length) return menuImgs;
    }

    /* 3. Basseyn yoki mehmonxona ichidagi boshqa rasmlar */
    var section = clickedImg.closest("section, main") || document;
    var secImgs = Array.prototype.slice.call(section.querySelectorAll("img")).filter(isEligibleImg);
    if (secImgs.length) return secImgs;

    return [clickedImg];
  }

  function resolveCaption(im) {
    var card = im.closest(".fac-card, .rule-card, .pool-hero-box, .menu-card, .gal-item, section");
    if (card) {
      var heading = card.querySelector("h3, h4, h2, figcaption b");
      if (heading && heading.textContent.trim()) return heading.textContent.trim();
    }
    return (im.alt || document.title || "ASR Plaza").trim();
  }

  function showAt(idx) {
    if (!gallery.length) return;
    currentIndex = ((idx % gallery.length) + gallery.length) % gallery.length;
    var itemImg = gallery[currentIndex];

    imgEl.src = itemImg.currentSrc || itemImg.getAttribute("src") || "";
    imgEl.alt = itemImg.alt || "";
    resetTransform(false);

    if (titleEl) titleEl.textContent = resolveCaption(itemImg);
    if (counterEl) counterEl.textContent = gallery.length > 1 ? ((currentIndex + 1) + " / " + gallery.length) : "";

    var multi = gallery.length > 1;
    if (prevBtn) prevBtn.style.display = multi ? "flex" : "none";
    if (nextBtn) nextBtn.style.display = multi ? "flex" : "none";
  }

  function openForImage(clickedImg) {
    if (!clickedImg) return;
    createViewer();
    gallery = collectContextImages(clickedImg);
    var found = gallery.indexOf(clickedImg);
    showAt(found >= 0 ? found : 0);
    overlay.style.display = "flex";
    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
  }

  function closeViewer() {
    if (!overlay) return;
    overlay.style.display = "none";
    document.documentElement.style.overflow = "";
    document.body.style.overflow = "";
    resetTransform(false);
  }

  function findZoomableImg(target) {
    if (!target || !target.closest) return null;
    if (target.closest("button, a, .room-nav, .room-dots, .ms-btn, .ms-dot, .ms-dl, .brd, .fac-actions, .pool-contacts")) {
      return null;
    }
    if (target.tagName === "IMG") {
      return isEligibleImg(target) ? target : null;
    }
    var box = target.closest(".room-slide, .ms-slide, .zoomable-img, .fac-img-wrap, .rule-card, .pool-hero-box");
    if (box) {
      var found = box.querySelector("img");
      return isEligibleImg(found) ? found : null;
    }
    return null;
  }

  var downX = 0, downY = 0, lastTriggerTs = 0;

  document.addEventListener("touchstart", function (e) {
    if (e.touches && e.touches.length === 1) {
      downX = e.touches[0].clientX;
      downY = e.touches[0].clientY;
    }
  }, { passive: true });

  document.addEventListener("touchend", function (e) {
    if (!e.changedTouches || e.changedTouches.length !== 1) return;
    var dx = Math.abs(e.changedTouches[0].clientX - downX);
    var dy = Math.abs(e.changedTouches[0].clientY - downY);
    if (dx < 14 && dy < 14) {
      var targetImg = findZoomableImg(e.target);
      if (targetImg) {
        lastTriggerTs = Date.now();
        openForImage(targetImg);
      }
    }
  }, { passive: true });

  document.addEventListener("click", function (e) {
    if (Date.now() - lastTriggerTs < 450) return;
    var targetImg = findZoomableImg(e.target);
    if (targetImg) {
      e.preventDefault();
      e.stopPropagation();
      openForImage(targetImg);
    }
  }, true);

  var cursorStyle = document.createElement("style");
  cursorStyle.textContent =
    ".room-slide img, .ms-slide img, .zoomable-img, #poolGrid img, #hotelInfo img, main img { cursor: zoom-in; }" +
    "header img, footer img, .logo img, nav img, button img, a img { cursor: pointer; }";
  document.head.appendChild(cursorStyle);
})();