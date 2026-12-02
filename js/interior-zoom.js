/* ===================================================================
   ASR PLAZA — YAGONA PREMIUM GALLERY VIEWER (js/interior-zoom.js)
   1. Restoran galereyasi (#galGrid): to'liq ekran rasm + qisqa ta'rif
   2. Mehmonxona xonalari (.room-carousel): faqat xona rasmi (yozuvsiz)
   3. Basseyn galereyasi (.bento-item): to'liq ekran rasm + 3 tilli yozuv
   - Sahifa skroll pozitsiyasini saqlaydi (tepaga sakrab ketmaydi)
   =================================================================== */
(function () {
  "use strict";

  var viewer, imgEl, captionBox, titleEl, descEl, countEl, prevBtn, nextBtn;
  var items = [];
  var curIdx = 0;
  var savedScrollY = 0;

  function getLang() {
    var l = (document.documentElement.lang || "").toLowerCase();
    if (l === "uz" || l === "ru" || l === "en") return l;
    try {
      var s = (localStorage.getItem("lang") || "").toLowerCase();
      if (s === "uz" || s === "ru" || s === "en") return s;
    } catch (e) {}
    return "uz";
  }

  function lockScrollPosition() {
    savedScrollY = window.scrollY || window.pageYOffset || 0;
    document.body.style.position = "fixed";
    document.body.style.top = "-" + savedScrollY + "px";
    document.body.style.left = "0";
    document.body.style.right = "0";
    document.body.style.width = "100%";
  }

  function unlockScrollPosition() {
    var html = document.documentElement;
    var prevBehavior = html.style.scrollBehavior;
    html.style.scrollBehavior = "auto";

    document.body.style.position = "";
    document.body.style.top = "";
    document.body.style.left = "";
    document.body.style.right = "";
    document.body.style.width = "";

    window.scrollTo(0, savedScrollY);
    setTimeout(function () {
      html.style.scrollBehavior = prevBehavior;
    }, 30);
  }

  function buildViewer() {
    if (document.getElementById("asrGalViewer")) return;

    viewer = document.createElement("div");
    viewer.id = "asrGalViewer";
    viewer.className = "asr-gal-viewer";
    viewer.setAttribute("role", "dialog");
    viewer.setAttribute("aria-modal", "true");
    viewer.setAttribute("aria-hidden", "true");

    viewer.innerHTML =
      '<div class="agv-top">' +
        '<span class="agv-count" id="agvCount">1 / 5</span>' +
        '<button type="button" class="agv-close" id="agvClose" aria-label="Yopish">&times;</button>' +
      '</div>' +
      '<div class="agv-stage" id="agvStage">' +
        '<img id="agvImg" src="" alt="">' +
      '</div>' +
      '<button type="button" class="agv-nav agv-prev" id="agvPrev" aria-label="Oldingi">&#10094;</button>' +
      '<button type="button" class="agv-nav agv-next" id="agvNext" aria-label="Keyingi">&#10095;</button>' +
      '<div class="agv-caption" id="agvCaption">' +
        '<div class="agv-title" id="agvTitle"></div>' +
        '<div class="agv-desc" id="agvDesc"></div>' +
      '</div>';

    document.body.appendChild(viewer);

    imgEl = document.getElementById("agvImg");
    captionBox = document.getElementById("agvCaption");
    titleEl = document.getElementById("agvTitle");
    descEl = document.getElementById("agvDesc");
    countEl = document.getElementById("agvCount");
    prevBtn = document.getElementById("agvPrev");
    nextBtn = document.getElementById("agvNext");

    document.getElementById("agvClose").addEventListener("click", closeViewer);
    viewer.addEventListener("click", function (e) {
      if (e.target === viewer || e.target.id === "agvStage") closeViewer();
    });

    prevBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      showSlide(curIdx - 1);
    });
    nextBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      showSlide(curIdx + 1);
    });

    document.addEventListener("keydown", function (e) {
      if (!viewer || !viewer.classList.contains("is-open")) return;
      if (e.key === "Escape") closeViewer();
      if (e.key === "ArrowLeft") showSlide(curIdx - 1);
      if (e.key === "ArrowRight") showSlide(curIdx + 1);
    });

    var touchStartX = 0;
    var stage = document.getElementById("agvStage");
    stage.addEventListener("touchstart", function (e) {
      if (e.changedTouches && e.changedTouches.length) {
        touchStartX = e.changedTouches[0].screenX;
      }
    }, { passive: true });

    stage.addEventListener("touchend", function (e) {
      if (!e.changedTouches || !e.changedTouches.length) return;
      var dx = e.changedTouches[0].screenX - touchStartX;
      if (Math.abs(dx) > 45 && items.length > 1) {
        showSlide(dx < 0 ? curIdx + 1 : curIdx - 1);
      }
    }, { passive: true });
  }

  function showSlide(idx) {
    if (!items.length) return;
    curIdx = ((idx % items.length) + items.length) % items.length;
    var item = items[curIdx];

    imgEl.classList.add("is-fading");
    setTimeout(function () {
      imgEl.src = item.src;
      imgEl.alt = item.alt || "";
      imgEl.classList.remove("is-fading");
    }, 90);

    if (item.imageOnly || (!item.title && !item.desc)) {
      captionBox.style.display = "none";
    } else {
      captionBox.style.display = "block";
      titleEl.textContent = item.title || "";
      titleEl.style.display = item.title ? "block" : "none";
      descEl.textContent = item.desc || "";
      descEl.style.display = item.desc ? "block" : "none";
    }

    countEl.style.display = items.length > 1 ? "inline-block" : "none";
    countEl.textContent = (curIdx + 1) + " / " + items.length;

    var multi = items.length > 1;
    prevBtn.style.display = multi ? "flex" : "none";
    nextBtn.style.display = multi ? "flex" : "none";
  }

  /* 1. RESTORAN GALEREYASI */
  function openGalleryCard(card) {
    var grid = document.getElementById("galGrid");
    if (!grid) return;
    var cards = Array.prototype.slice.call(
      grid.querySelectorAll(".gal-item:not(.is-hidden):not(.is-broken)")
    );
    if (!cards.length) return;

    items = cards.map(function (c) {
      var im = c.querySelector("img");
      var bEl = c.querySelector("figcaption b");
      var sEl = c.querySelector("figcaption span");
      return {
        src: im ? (im.currentSrc || im.getAttribute("src") || "") : "",
        alt: im ? (im.alt || "") : "",
        title: bEl ? bEl.textContent.trim() : "",
        desc: sEl ? sEl.textContent.trim() : "",
        imageOnly: false
      };
    });

    buildViewer();
    var pos = cards.indexOf(card);
    showSlide(pos >= 0 ? pos : 0);

    lockScrollPosition();
    viewer.classList.add("is-open");
    viewer.setAttribute("aria-hidden", "false");
  }

  /* 2. MEHMONXONA XONALARI (faqat rasmning o'zi) */
  function openRoomCarousel(carouselBox, clickedImg) {
    var validSlides = Array.prototype.slice.call(
      carouselBox.querySelectorAll(".room-slide")
    ).filter(function (sl) {
      return sl.dataset.missing !== "1";
    });

    var list = [];
    var startIdx = 0;

    validSlides.forEach(function (sl) {
      var im = sl.querySelector("img");
      if (!im) return;
      var src = im.currentSrc || im.getAttribute("src") || "";
      if (!src) return;
      if (im === clickedImg) startIdx = list.length;
      list.push({
        src: src,
        alt: im.alt || "",
        title: "",
        desc: "",
        imageOnly: true
      });
    });

    if (!list.length) return;
    items = list;

    buildViewer();
    showSlide(startIdx);

    lockScrollPosition();
    viewer.classList.add("is-open");
    viewer.setAttribute("aria-hidden", "false");
  }

  /* 3. BASSEYN GALEREYASI (.bento-item) */
  function resolveBentoTitle(bentoEl, index, im) {
    var lang = getLang();
    var i18nDict = (window.I18N && window.I18N[lang]) ? window.I18N[lang] : {};

    var i18nNode = bentoEl.querySelector("[data-i18n]");
    if (i18nNode) {
      var key = i18nNode.getAttribute("data-i18n");
      if (i18nDict[key]) return i18nDict[key];
      if (i18nNode.textContent.trim()) return i18nNode.textContent.trim();
    }

    var textNode = bentoEl.querySelector("figcaption b, figcaption span, h3, h4, .bento-cap, span, p");
    if (textNode && textNode.textContent.trim()) {
      return textNode.textContent.trim();
    }

    var autoKey = "pool_g" + (index + 1);
    if (i18nDict[autoKey]) return i18nDict[autoKey];

    return (im && im.alt) ? im.alt.trim() : "ASR Plaza";
  }

  function openBentoGallery(clickedBento) {
    var allBentos = Array.prototype.slice.call(document.querySelectorAll(".bento-item"));
    if (!allBentos.length) return;

    var list = [];
    var startIdx = 0;

    allBentos.forEach(function (bento, i) {
      var im = bento.querySelector("img");
      if (!im) return;
      var src = im.currentSrc || im.getAttribute("src") || "";
      if (!src) return;
      if (bento === clickedBento) startIdx = list.length;

      list.push({
        src: src,
        alt: im.alt || "",
        title: resolveBentoTitle(bento, i, im),
        desc: "",
        imageOnly: false
      });
    });

    if (!list.length) return;
    items = list;

    buildViewer();
    showSlide(startIdx);

    lockScrollPosition();
    viewer.classList.add("is-open");
    viewer.setAttribute("aria-hidden", "false");
  }

  function detectTarget(target) {
    if (!target || !target.closest) return null;
    if (target.closest("button, a, .room-nav, .room-dots, .fac-actions, .pool-contacts")) return null;

    var galCard = target.closest("#galGrid .gal-item");
    if (galCard && !galCard.classList.contains("is-broken")) {
      return { type: "gallery", card: galCard };
    }

    var roomBox = target.closest(".room-carousel");
    if (roomBox) {
      var activeSlide = roomBox.querySelector(".room-slide.active img") || target.closest("img");
      if (activeSlide) {
        return { type: "room", box: roomBox, img: activeSlide };
      }
    }

    var bentoBox = target.closest(".bento-item");
    if (bentoBox && bentoBox.querySelector("img")) {
      return { type: "bento", bento: bentoBox };
    }

    return null;
  }

  function closeViewer() {
    if (!viewer) return;
    viewer.classList.remove("is-open");
    viewer.setAttribute("aria-hidden", "true");
    unlockScrollPosition();
  }

  var downX = 0, downY = 0, lastTap = 0;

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
      var found = detectTarget(e.target);
      if (found) {
        lastTap = Date.now();
        if (found.type === "gallery") openGalleryCard(found.card);
        else if (found.type === "room") openRoomCarousel(found.box, found.img);
        else if (found.type === "bento") openBentoGallery(found.bento);
      }
    }
  }, { passive: true });

  document.addEventListener("click", function (e) {
    if (Date.now() - lastTap < 450) return;
    var found = detectTarget(e.target);
    if (found) {
      e.preventDefault();
      e.stopPropagation();
      if (found.type === "gallery") openGalleryCard(found.card);
      else if (found.type === "room") openRoomCarousel(found.box, found.img);
      else if (found.type === "bento") openBentoGallery(found.bento);
    }
  }, true);
})();