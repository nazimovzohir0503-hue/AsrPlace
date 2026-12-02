(function () {
  "use strict";
  var S = window.SITE, T = window.I18N, M = window.MENU;
  var CATS = (M && M.order) ? M.order : [];
  var lang = "uz", cat = "", query = "";
  var $ = function (id) { return document.getElementById(id); };

  try { var saved = localStorage.getItem("lang"); if (T && T[saved]) lang = saved; } catch (e) {}

  var t = function (k) { return (T && T[lang] && T[lang][k]) ? T[lang][k] : k; };
  var tel = function () { 
    return (S && S.phone) ? S.phone.replace(/\D/g, "").replace(/(\d{3})(\d{2})(\d{3})(\d{2})(\d{2})/, "+$1 $2 $3 $4 $5") : ""; 
  };

  function tashkentHour() {
    var h = parseInt(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: "Asia/Tashkent" }).format(new Date()), 10);
    return h % 24;
  }

// Temirdek ishlaydigan mukammal formatlash funksiyasi
  function formatPriceVal(val) {
    if (val === undefined || val === null || val === "" || val === "-") return "-";
    var str = ("" + val).trim();
    if (str === "-") return "-";

    // Qavs ichidagi yozuvni saqlab qo'yamiz (masalan: "(3 kishilik)")
    var bracketMatch = str.match(/\([^)]+\)/);
    var extraText = bracketMatch ? " " + bracketMatch[0] : "";

    // Qavsdan tashqari qismdagi raqamlarni toza ajratib olamiz
    var pureNumPart = str.replace(/\([^)]+\)/g, "");
    var digits = pureNumPart.replace(/\D/g, "");
    
    if (!digits) return str;

    var formatted = digits.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
    var curr = (S && S.currency && S.currency[lang]) ? S.currency[lang] : "so'm";

    return formatted + " " + curr + extraText;
  }

  function renderStatic() {
    document.documentElement.lang = lang;
    document.querySelectorAll("[data-i18n]").forEach(function (el) { el.textContent = t(el.dataset.i18n); });

    var metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) metaDesc.content = t("desc");

    document.querySelectorAll(".lang button").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.lang === lang); });
    if ($("year")) $("year").textContent = new Date().getFullYear();

    var badge = $("openBadge");
    if (badge && S) {
      var h = tashkentHour(), isOpen = h >= S.open && h < S.close;
      var until = lang === "ru" ? "до " + S.close + ":00" : lang === "en" ? "until " + S.close + ":00" : S.close + ":00 gacha";
      var opens = lang === "ru" ? "открытие в " + S.open + ":00" : lang === "en" ? "opens at " + S.open + ":00" : S.open + ":00 da ochiladi";
      badge.textContent = isOpen ? t("open_now") + " · " + until : t("closed_now") + " · " + opens;
      badge.classList.toggle("off", !isOpen);
    }

    if ($("arches") && window.HERO) {
      $("arches").innerHTML = window.HERO.map(function (a) {
        var bg = "linear-gradient(to top,rgba(15,26,44,.88),rgba(15,26,44,0) 55%),url(" + a.img + ") center/cover";
        return '<a class="arch" href="#menu" data-cat="' + a.cat + '" style="background:' + bg + ';color:#fff"><span>' + a.l[lang] + "</span></a>";
      }).join("");
    }

    if ($("info") && S) {
      $("info").innerHTML =
        "<div><dt>" + t("lbl_addr") + "</dt><dd>" + (S.address ? S.address[lang] : "") + "</dd></div>" +
        "<div><dt>" + t("lbl_hours") + "</dt><dd>" + t("daily") + ", " + S.open + ":00 – " + S.close + ":00</dd></div>" +
        '<div><dt>' + t("lbl_phone") + '</dt><dd><a href="tel:' + S.phone + '">' + tel() + "</a></dd></div>";

      var g = S.geo && +S.geo.lat && +S.geo.lng ? S.geo : null;
      var gUrl = "https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(g ? g.lat + "," + g.lng : S.mapQuery);
      var yUrl = g ? "https://yandex.uz/maps/?rtext=~" + g.lat + "," + g.lng + "&rtt=auto" : "https://yandex.uz/maps/?text=" + encodeURIComponent(S.mapQuery);
      var rb = $("routeBtns");
      if (!rb) { rb = document.createElement("div"); rb.id = "routeBtns"; rb.className = "route"; $("info").after(rb); }
      rb.innerHTML =
        '<a class="btn btn-gold" href="' + gUrl + '" target="_blank" rel="noopener">' + t("route_google") + "</a>" +
        '<a class="btn btn-out" href="' + yUrl + '" target="_blank" rel="noopener">' + t("route_yandex") + "</a>" +
        '<button class="btn btn-out" type="button" data-copy="1">' + t("copy_addr") + "</button>";
    }

    if ($("footContact") && S) {
      $("footContact").innerHTML = '<a href="tel:' + S.phone + '">' + tel() + '</a> · <a href="' + S.instagram + '" rel="noopener">Instagram</a> · <a href="' + S.telegram + '" rel="noopener">Telegram</a>';
    }

    var map = $("map");
    if (map && S) {
      var mg = S.geo && +S.geo.lat && +S.geo.lng ? S.geo : null;
      var src = "https://www.google.com/maps?q=" + encodeURIComponent(mg ? mg.lat + "," + mg.lng : S.mapQuery) + (mg ? "&z=17" : "") + "&output=embed&hl=" + lang;
      if (map.getAttribute("src") !== src) map.setAttribute("src", src);
    }
  }

 /* ===== MEHMONXONA VA BASSEYN RENDERI (Filtr va Badge'lar bilan) ===== */
  var currentRoomFilter = "all";

  function renderHotelAndPool() {
    var hGrid = $("hotelGrid"), hInfo = $("hotelInfo"), pGrid = $("poolGrid");

if (hGrid && window.HOTEL_ROOMS) {
      var filteredRooms = window.HOTEL_ROOMS.filter(function(r) {
        if (currentRoomFilter === "all") return true;
        return r.id === currentRoomFilter;
      });

      hGrid.innerHTML = filteredRooms.map(function(r) {
        var featHtml = (r.features && r.features[lang]) ? r.features[lang].map(function(f) {
          return '<li><span>✓</span> ' + f + '</li>';
        }).join("") : "";

        var contacts = window.POOL_DATA ? window.POOL_DATA.contacts : { phone: "551527070" };
        var priceDetail = r.dynamicPrices ? r.dynamicPrices : (r.types ? r.types[lang] : "");
        var roomLabel = (r.name && r.name.uz) ? r.name.uz.replace(/\s*toifasi$/i, "") : r.id;
        var tgText = "Assalomu alaykum! Men " + roomLabel + " xonasini bron qilmoqchiman:\n\n" +
        "🏨 Xona: " + roomLabel + "\n" +
        "👥 Mehmonlar soni: \n" +
        "📅 Kelish sanasi: \n" +
        "🌙 Kecha soni: \n" +
        "📞 Telefon: ";
        var tgLink = "https://t.me/AsrPlazaHotel_bot?text=" + encodeURIComponent(tgText);
        var roomImgs = (r.images && r.images.length) ? r.images : [r.img];

        var slidesHtml = roomImgs.map(function(src, idx) {
          return '<div class="room-slide' + (idx === 0 ? ' active' : '') + '" data-idx="' + idx + '">' +
            '<img class="fac-img room-zoom-img" src="' + src + '" alt="' + r.name[lang] + ' ' + (idx + 1) + '" ' +
            'data-room-id="' + r.id + '" data-slide-idx="' + idx + '" ' +
            'onerror="this.parentElement.dataset.missing=1; if(window.syncRoomCarousel) window.syncRoomCarousel(this.closest(\'.room-carousel\'));">' +
          '</div>';
        }).join("");

        var dotsHtml = roomImgs.map(function(_, idx) {
          return '<button type="button" class="room-dot' + (idx === 0 ? ' active' : '') + '" data-dot="' + idx + '" aria-label="Rasm ' + (idx + 1) + '"></button>';
        }).join("");

        return '<div class="fac-card">' +
          '<div class="fac-img-wrap room-carousel" data-room-id="' + r.id + '" data-cur="0">' +
            '<div class="room-slides">' + slidesHtml + '</div>' +
            '<span class="fac-badge">' + r.total[lang] + '</span>' +
            '<span class="room-counter">1 / ' + roomImgs.length + '</span>' +
            '<button type="button" class="room-nav room-prev" aria-label="Oldingi">&#10094;</button>' +
            '<button type="button" class="room-nav room-next" aria-label="Keyingi">&#10095;</button>' +
            '<div class="room-dots">' + dotsHtml + '</div>' +
          '</div>' +
          '<div class="fac-body">' +
            '<h3>' + r.name[lang] + '</h3>' +
            '<ul class="fac-features">' + featHtml + '</ul>' +
            '<div class="fac-bot">' +
              '<span class="fac-price" style="font-size: 1.05rem; line-height: 1.4; font-weight: 700; color: #b89753;">' + priceDetail + '</span>' +
              '<div class="fac-actions">' +
                '<a href="tel:' + contacts.phone + '" class="btn btn-gold">' + t("hotel_call") + '</a>' +
                '<a href="' + tgLink + '" target="_blank" rel="noopener" class="btn btn-out">' + t("hotel_book_tg") + '</a>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>';
      }).join("");

      hGrid.querySelectorAll(".room-carousel").forEach(function(box) {
        if (window.syncRoomCarousel) window.syncRoomCarousel(box);
      });
    }

    // Qoidalar va nonushta rasmlari qismi
    if (hInfo && window.HOTEL_RULES && window.HOTEL_RULES[lang]) {
      hInfo.innerHTML = window.HOTEL_RULES[lang].map(function(rule, idx) {
        var timeBadgeHtml = "";
        if (rule.timeBadge) {
          timeBadgeHtml = '<div style="display: inline-flex; align-items: center; gap: 6px; background: rgba(201, 162, 104, 0.15); color: var(--gold, #b89753); border: 1px solid rgba(201, 162, 104, 0.4); padding: 0.3rem 0.8rem; border-radius: 999px; font-size: 0.85rem; font-weight: 700; margin-bottom: 0.8rem;">' +
            '⏰ ' + rule.timeBadge +
          '</div>';
        }

        var imagesHtml = "";
        if (rule.images && rule.images.length > 0) {
          imagesHtml = '<div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: 14px;">' +
            rule.images.map(function(imgObj, imgIdx) {
              return '<div style="position: relative; height: 200px; border-radius: 12px; overflow: hidden; background: #111; cursor: zoom-in;" class="zoomable-img" data-index="' + (5 + imgIdx) + '">' +
                '<img src="' + imgObj.src + '" alt="Nonushta" style="width: 100%; height: 100%; object-fit: cover; display: block; transition: transform 0.4s ease;">' +
                '<div style="position: absolute; top: 10px; right: 10px; background: rgba(16, 19, 28, 0.75); color: #fff; width: 36px; height: 36px; border-radius: 50%; display: flex; align-items: center; justify-content: center; backdrop-filter: blur(4px); border: 1px solid rgba(201, 162, 104, 0.4); font-size: 0.95rem;">🔍</div>' +
              '</div>';
            }).join("") +
          '</div>';
        }
        
        var cardStyle = (idx === 0) ? ' style="grid-column: 1 / -1;"' : '';
        return '<div class="rule-card"' + cardStyle + '>' +
          '<h4>' + rule.title + '</h4>' +
          '<p>' + rule.desc + '</p>' +
          timeBadgeHtml +
          imagesHtml +
        '</div>';
      }).join("");
    }

    if (pGrid && window.POOL_DATA) {
      var curr = (S && S.currency && S.currency[lang]) ? S.currency[lang] : "so'm";
      pGrid.innerHTML =
        '<div class="pool-hero-box">' +
          '<div class="pool-details">' +
            '<div class="pool-rate-badge">' + t("pool_badge") + '</div>' +
            '<h3>' + t("pool_t") + '</h3>' +
            '<div class="pool-price-row">' +
              '<span class="big-sum">' + window.POOL_DATA.priceBase + '</span>' +
              '<span class="unit">' + curr + ' / ' + t("pool_for6") + '</span>' +
            '</div>' +
            '<p class="pool-extra-info">' + t("pool_extra_lbl") + ' <b>' + window.POOL_DATA.extraPerson + ' ' + curr + '</b></p>' +
            '<ul class="pool-perks">' +
              '<li><span>✓</span> ' + t("pool_p1") + '</li>' +
              '<li><span>✓</span> ' + t("pool_p2") + '</li>' +
              '<li><span>✓</span> ' + t("pool_p3") + '</li>' +
            '</ul>' +
            '<div class="pool-contacts">' +
              '<a href="tel:' + window.POOL_DATA.contacts.phone + '" class="btn btn-gold">' + window.POOL_DATA.contacts.phoneDisplay + '</a>' +
              '<a href="' + window.POOL_DATA.contacts.telegram + '" target="_blank" rel="noopener" class="btn btn-line">' + t("pool_tg_btn") + '</a>' +
            '</div>' +
          '</div>' +
        '</div>';
    }
  }

  // Filtr tugmalari bosilganda ishlash mantig'i
  document.addEventListener("click", function(e) {
    var filterBtn = e.target.closest("[data-filter]");
    if (filterBtn) {
      document.querySelectorAll("[data-filter]").forEach(function(b) { b.classList.remove("active"); });
      filterBtn.classList.add("active");
      currentRoomFilter = filterBtn.dataset.filter;
      renderHotelAndPool();
    }
  });
    /* ===== RESTORAN MENYUSI ===== */
  function renderMenu() {
    var ul = $("dishes"), tb = $("tabs");
    if (!ul || !M) return;

    if (!cat) {
      if (tb) tb.innerHTML = "";
      ul.className = "dishes menu-grid";
      ul.innerHTML = CATS.map(function (c) {
        var cover = M.base + (M.pages[c] && M.pages[c][0] ? M.pages[c][0] : "");
        return '<li><button class="menu-card" data-cat="' + c + '">' +
          '<img src="' + cover + '" alt="' + t("c_" + c) + '" ' +
          'onerror="if(!this.dataset.retry){this.dataset.retry=1;this.src=this.src.endsWith(\'.jpg\')?this.src.replace(/\\.jpg$/, \'.png\'):this.src.replace(/\\.png$/, \'.jpg\');}">' +
          '<span>' + t("c_" + c) + "</span>" +
          "</button></li>";
      }).join("");
      return;
    }

    if (!M.pages[cat]) return;
    var pages = M.pages[cat].slice(1);
    var cur = 0;

if (tb) {
      var backLabel = lang === "ru" ? "← Назад" : lang === "en" ? "← Back" : "← Ortga";
      tb.innerHTML =
        '<div class="brd-row" style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;width:100%;">' +
          '<button type="button" class="brd-back" data-cat="" style="display:inline-flex;align-items:center;gap:8px;padding:10px 22px;border-radius:999px;border:none;background:linear-gradient(135deg,#d6b37c,#b88e4f);color:#0f1a2c;font-family:inherit;font-weight:800;font-size:0.96rem;letter-spacing:0.02em;cursor:pointer;box-shadow:0 6px 18px rgba(184,142,79,0.32);">' + backLabel + '</button>' +
          '<nav class="brd">' +
            '<a class="brd-link" href="#top">' + t("nav_home") + '</a>' +
            '<span class="brd-sep">›</span>' +
            '<button class="brd-home" data-cat="">' + t("menu_t") + '</button>' +
            '<span class="brd-sep">›</span>' +
            '<span class="brd-cur">' + t("c_" + cat) + '</span>' +
          '</nav>' +
        '</div>';
    }

    ul.className = "dishes menu-slider-wrap";
    ul.innerHTML =
      '<div class="ms-track-wrap">' +
        '<div class="ms-track" id="msTrack">' +
          pages.map(function (n, k) {
            return '<div class="ms-slide"><img src="' + M.base + n + '" alt="' + t("c_" + cat) + ' ' + (k + 1) + '" ' +
              'onerror="if(!this.dataset.retry){this.dataset.retry=1;this.src=this.src.endsWith(\'.jpg\')?this.src.replace(/\\.jpg$/, \'.png\'):this.src.replace(/\\.png$/, \'.jpg\');}">' +
              '</div>';
          }).join("") +
        '</div>' +
      '</div>' +
      '<button class="ms-btn ms-prev" id="msPrev">&#8249;</button>' +
      '<button class="ms-btn ms-next" id="msNext">&#8250;</button>' +
      '<div class="ms-dots" id="msDots">' +
        pages.map(function (_, k) {
          return '<button class="ms-dot' + (k === 0 ? ' active' : '') + '" data-slide="' + k + '"></button>';
        }).join("") +
      '</div>' +
      '<div class="ms-counter" id="msCounter">1 / ' + pages.length + '</div>' +
      '<div class="ms-dl"><a class="btn btn-gold" href="' + M.pdf + '" download>' + t("dl_pdf") + '</a><small>' + t("tap_hint") + '</small></div>';

    function goTo(n) {
      cur = (n + pages.length) % pages.length;
      if ($("msTrack")) $("msTrack").style.transform = "translateX(-" + (cur * 100) + "%)";
      var dots = $("msDots") ? $("msDots").querySelectorAll(".ms-dot") : [];
      dots.forEach(function (d, i) { d.classList.toggle("active", i === cur); });
      if ($("msCounter")) $("msCounter").textContent = (cur + 1) + " / " + pages.length;
    }

    if ($("msPrev")) $("msPrev").onclick = function () { goTo(cur - 1); };
    if ($("msNext")) $("msNext").onclick = function () { goTo(cur + 1); };
    if ($("msDots")) {
      $("msDots").onclick = function (e) {
        var d = e.target.closest("[data-slide]");
        if (d) goTo(+d.dataset.slide);
      };
    }
  }

  function render() {
    renderStatic();
    if ($("dishes")) renderMenu();
    renderHotelAndPool();
  }

  /* ===== CLICK HANDLER ===== */
  document.addEventListener("click", function (e) {
    var homeBrd = e.target.closest(".brd-link");
    if (homeBrd) {
      e.preventDefault();
      cat = "";
      query = "";
      if ($("srch")) $("srch").value = "";
      renderMenu();
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    var l = e.target.closest("[data-lang]");
    if (l) { lang = l.dataset.lang; try { localStorage.setItem("lang", lang); } catch (x) {} render(); return; }
    var c = e.target.closest("[data-cat]");
    if (c) {
      e.preventDefault();
      cat = c.dataset.cat || "";
      query = "";
      if ($("srch")) $("srch").value = "";
      renderMenu();
      var menuSec = $("menu") || $("tabs");
      if (menuSec) menuSec.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
  });

  /* ===== GOOGLE SHEETS ORQALI NARXLARNI AVTOMATIK YANGILASH ===== */
  var SHEET_ID = "1d1yYnCZjNRLu7sVHN_gjM2Kd0ra8PsBw7gafzkfvh-o";
  var SHEET_URL = "https://docs.google.com/spreadsheets/d/" + SHEET_ID + "/gviz/tq?tqx=out:json";

  function fetchLivePrices() {
    fetch(SHEET_URL)
      .then(function (res) { return res.text(); })
      .then(function (data) {
        var json = JSON.parse(data.substring(47).slice(0, -2));
        var rows = json.table.rows;

        rows.forEach(function (row) {
          if (!row.c || !row.c[0]) return;
          var roomId = ("" + (row.c[0].f || row.c[0].v || "")).trim().toLowerCase();
          
          var cell1 = row.c[1];
          var cell2 = row.c[2];

          var rawSingle = cell1 ? (cell1.f !== undefined && cell1.f !== null && cell1.f !== "" ? cell1.f : (cell1.v !== undefined ? cell1.v : "")) : "";
          var rawDouble = cell2 ? (cell2.f !== undefined && cell2.f !== null && cell2.f !== "" ? cell2.f : (cell2.v !== undefined ? cell2.v : "")) : "";

          var singleVal = formatPriceVal(rawSingle);
          var doubleVal = formatPriceVal(rawDouble);

          if (window.HOTEL_ROOMS) {
            window.HOTEL_ROOMS.forEach(function (room) {
              if (room.id === roomId) {
                if (singleVal && singleVal !== "-" && doubleVal && doubleVal !== "-") {
                  room.dynamicPrices = "1 kishilik: " + singleVal + " | 2 kishilik: " + doubleVal;
                } else if (doubleVal && doubleVal !== "-") {
                  room.dynamicPrices = doubleVal;
                } else if (singleVal && singleVal !== "-") {
                  room.dynamicPrices = singleVal;
                }
              }
            });
          }

          if (roomId === "pool" && window.POOL_DATA && rawSingle !== "") {
            var pStr = ("" + rawSingle).replace(/\D/g, "");
            if (pStr) window.POOL_DATA.priceBase = pStr.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
          }
          if (roomId === "pool_extra" && window.POOL_DATA && rawSingle !== "") {
            var eStr = ("" + rawSingle).replace(/\D/g, "");
            if (eStr) window.POOL_DATA.extraPerson = eStr.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
          }
        });

        renderHotelAndPool();
      })
      .catch(function (err) {
        console.error("Narxlarni yuklashda xatolik:", err);
      });
  }

 render();
  fetchLivePrices();
})();

  /* ===== BASSEYN VA BOSHQA RASMLAR UCHUN SCROLL ANIMATSIYASI (QALQIB CHIQISH) ===== */
  var bentoItems = document.querySelectorAll(".bento-item");
  if (bentoItems.length > 0 && "IntersectionObserver" in window) {
    bentoItems.forEach(function(item) { 
      item.classList.add("reveal-item"); 
    });

    var scrollObserver = new IntersectionObserver(function(entries, observer) {
      entries.forEach(function(entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("active");
          observer.unobserve(entry.target);
        }
      });
    }, { 
      rootMargin: "0px 0px -50px 0px", 
      threshold: 0.1 
    });

    bentoItems.forEach(function(item) { 
      scrollObserver.observe(item); 
    });
  }

  /* ===== LIGHTBOX (Basseyn va boshqa rasmlarni to'liq ekranda ochish) ===== */
  var lb = $("lightbox"), lbImg = $("lightbox-img");
  if (lb && lbImg) {
    document.querySelectorAll(".bento-item").forEach(function(item) {
      item.addEventListener("click", function() {
        var img = this.querySelector("img");
        if (img) {
          lb.style.display = "block";
          lbImg.src = img.src;
        }
      });
    });
    
    var closeBtn = document.querySelector(".lightbox-close");
    if (closeBtn) {
      closeBtn.addEventListener("click", function() {
        lb.style.display = "none";
      });
    }

    lb.addEventListener("click", function(e) {
      if (e.target !== lbImg) lb.style.display = "none";
    });
  }

  /* ===== TEPAGA QAYTISH MANTIG'I ===== */
  var topBtn = $("scrollTopBtn");
  if (topBtn) {
    window.addEventListener("scroll", function () {
      if (window.scrollY > 400) {
        topBtn.classList.add("show");
      } else {
        topBtn.classList.remove("show");
      }
    });

    topBtn.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }
/* ===== XONA KARUSELI VA FULLSCREEN KO'RISH ===== */
  window.syncRoomCarousel = function(box, targetIdx) {
    if (!box) return;
    var validSlides = Array.prototype.filter.call(box.querySelectorAll(".room-slide"), function(s) {
      return s.dataset.missing !== "1";
    });
    var dots = box.querySelectorAll(".room-dot");
    var counter = box.querySelector(".room-counter");
    var prev = box.querySelector(".room-prev");
    var next = box.querySelector(".room-next");

    box.querySelectorAll(".room-slide").forEach(function(s) {
      if (s.dataset.missing === "1") s.style.display = "none";
    });

    if (validSlides.length === 0) {
      box.innerHTML = '<div style="height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;background:linear-gradient(135deg,#0f1a2c,#1c2d4a);color:#c9a268;font-family:var(--head);padding:1rem;text-align:center;">' +
        '<span style="font-size:0.75rem;letter-spacing:2px;text-transform:uppercase;opacity:0.8;">ASR PLAZA HOTEL</span>' +
        '<strong style="font-size:1.3rem;margin-top:4px;color:#fff;">' + (box.dataset.roomId || "").toUpperCase() + '</strong>' +
      '</div>';
      return;
    }

    var cur = (typeof targetIdx === "number") ? targetIdx : (parseInt(box.dataset.cur, 10) || 0);
    cur = ((cur % validSlides.length) + validSlides.length) % validSlides.length;
    box.dataset.cur = cur;

    validSlides.forEach(function(s, i) { s.classList.toggle("active", i === cur); });
    dots.forEach(function(d, i) {
      d.style.display = i < validSlides.length ? "inline-block" : "none";
      d.classList.toggle("active", i === cur);
    });

    var multi = validSlides.length > 1;
    if (prev) prev.style.display = multi ? "flex" : "none";
    if (next) next.style.display = multi ? "flex" : "none";
    if (counter) {
      counter.style.display = multi ? "inline-block" : "none";
      counter.textContent = (cur + 1) + " / " + validSlides.length;
    }
  };

  document.addEventListener("click", function(e) {
    var box = e.target.closest(".room-carousel");
    if (box) {
      if (e.target.closest(".room-prev")) {
        e.preventDefault();
        window.syncRoomCarousel(box, (parseInt(box.dataset.cur, 10) || 0) - 1);
        return;
      }
      if (e.target.closest(".room-next")) {
        e.preventDefault();
        window.syncRoomCarousel(box, (parseInt(box.dataset.cur, 10) || 0) + 1);
        return;
      }
      var dot = e.target.closest(".room-dot");
      if (dot) {
        e.preventDefault();
        window.syncRoomCarousel(box, parseInt(dot.dataset.dot, 10) || 0);
        return;
      }
    }

var zImg = e.target.closest(".room-zoom-img");
    if (zImg) {
      e.preventDefault();
      var rBox = zImg.closest(".room-carousel");
      var roomId = zImg.dataset.roomId || (rBox ? rBox.dataset.roomId : "");
      var roomObj = (window.HOTEL_ROOMS || []).find(function(item) { return item.id === roomId; });
      var roomTitle = (roomObj && roomObj.name && roomObj.name[lang]) ? roomObj.name[lang] : roomId.toUpperCase();

      var imgsToShow = [];
      if (rBox) {
        rBox.querySelectorAll(".room-slide").forEach(function(sl) {
          if (sl.dataset.missing !== "1") {
            var im = sl.querySelector("img");
            if (im && im.src) imgsToShow.push({ src: im.src, title: roomTitle });
          }
        });
      }
      if (!imgsToShow.length && roomObj && Array.isArray(roomObj.images)) {
        imgsToShow = roomObj.images.map(function(src) { return { src: src, title: roomTitle }; });
      }
      if (!imgsToShow.length) {
        imgsToShow = [{ src: zImg.src, title: roomTitle }];
      }

      var curSlideIdx = rBox ? (parseInt(rBox.dataset.cur, 10) || 0) : 0;
      if (window.openHotelLightbox) {
        window.openHotelLightbox(imgsToShow, curSlideIdx);
      }
    }
  });

  var roomTouchX = 0;
  document.addEventListener("touchstart", function(e) {
    if (e.target.closest(".room-carousel")) roomTouchX = e.changedTouches[0].screenX;
  }, { passive: true });

  document.addEventListener("touchend", function(e) {
    var box = e.target.closest(".room-carousel");
    if (!box) return;
    var diff = e.changedTouches[0].screenX - roomTouchX;
    if (Math.abs(diff) > 40) {
      var cur = parseInt(box.dataset.cur, 10) || 0;
      window.syncRoomCarousel(box, diff < 0 ? cur + 1 : cur - 1);
    }
  }, { passive: true });
/* ===== MENYU SAHIFALARINI KATTALASHTIRISH VA SURISH (ZOOM + PAN) ===== */
  (function initMenuZoomViewer() {
    var modal = document.createElement("div");
    modal.className = "menu-zoom-modal";
    modal.id = "menuZoomModal";
    modal.setAttribute("aria-hidden", "true");
    modal.innerHTML =
      '<div class="mz-top">' +
        '<div class="mz-title" id="mzTitle">Menyu</div>' +
        '<div class="mz-controls">' +
          '<button type="button" class="mz-btn" id="mzOut" aria-label="Kichiklashtirish">−</button>' +
          '<button type="button" class="mz-btn" id="mzReset" aria-label="Asl holati">100%</button>' +
          '<button type="button" class="mz-btn" id="mzIn" aria-label="Yaqinlashtirish">+</button>' +
          '<button type="button" class="mz-btn" id="mzClose" aria-label="Yopish">&times;</button>' +
        '</div>' +
      '</div>' +
      '<div class="mz-stage" id="mzStage">' +
        '<img id="mzImg" src="" alt="">' +
      '</div>' +
      '<button type="button" class="mz-nav mz-prev" id="mzPrev" aria-label="Oldingi">&#8249;</button>' +
      '<button type="button" class="mz-nav mz-next" id="mzNext" aria-label="Keyingi">&#8250;</button>' +
      '<div class="mz-hint" id="mzHint">Yaqinlashtirish: +/− yoki 2 marta bosing · Surish: barmoq yoki sichqoncha bilan ushlab torting</div>';
    document.body.appendChild(modal);

    var stage = $("mzStage");
    var img = $("mzImg");
    var titleEl = $("mzTitle");
    var resetBtn = $("mzReset");
    var prevBtn = $("mzPrev");
    var nextBtn = $("mzNext");

    var slides = [];
    var idx = 0;
    var scale = 1;
    var posX = 0;
    var posY = 0;
    var MIN_SCALE = 1;
    var MAX_SCALE = 4;

    function applyTransform(smooth) {
      img.style.transition = smooth ? "transform 0.22s ease" : "none";
      if (scale <= 1) {
        scale = 1;
        posX = 0;
        posY = 0;
      }
      img.style.transform = "translate(" + posX + "px, " + posY + "px) scale(" + scale + ")";
      if (resetBtn) resetBtn.textContent = Math.round(scale * 100) + "%";
    }

    function showSlide(newIdx) {
      if (!slides.length) return;
      idx = (newIdx + slides.length) % slides.length;
      var target = slides[idx];
      img.src = target.currentSrc || target.src;
      img.alt = target.alt || "";
      scale = 1;
      posX = 0;
      posY = 0;
      applyTransform(false);

      var catName = (cat && typeof t === "function") ? t("c_" + cat) : "";
      if (titleEl) {
        titleEl.textContent = (catName ? catName + " · " : "") + (idx + 1) + " / " + slides.length;
      }
      var multi = slides.length > 1;
      if (prevBtn) prevBtn.style.display = multi ? "flex" : "none";
      if (nextBtn) nextBtn.style.display = multi ? "flex" : "none";
    }

    function openZoom(clickedImg) {
      slides = Array.prototype.slice.call(document.querySelectorAll("#dishes .ms-slide img"));
      if (!slides.length) return;
      var start = slides.indexOf(clickedImg);
      showSlide(start >= 0 ? start : 0);
      modal.classList.add("open");
      modal.setAttribute("aria-hidden", "false");
      document.body.style.overflow = "hidden";
    }

    function closeZoom() {
      modal.classList.remove("open");
      modal.setAttribute("aria-hidden", "true");
      document.body.style.overflow = "";
    }

    function zoomBy(delta) {
      scale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, +(scale + delta).toFixed(2)));
      applyTransform(true);
    }

    /* Slayderdagi rasmga bosilganda ochish */
    document.addEventListener("click", function (e) {
      var slideImg = e.target.closest("#dishes .ms-slide img");
      if (slideImg) {
        e.preventDefault();
        openZoom(slideImg);
      }
    });

    $("mzIn").onclick = function () { zoomBy(0.5); };
    $("mzOut").onclick = function () { zoomBy(-0.5); };
    $("mzReset").onclick = function () { scale = 1; posX = 0; posY = 0; applyTransform(true); };
    $("mzClose").onclick = closeZoom;
    prevBtn.onclick = function (e) { e.stopPropagation(); showSlide(idx - 1); };
    nextBtn.onclick = function (e) { e.stopPropagation(); showSlide(idx + 1); };

    /* Kompyuter: sichqoncha g'ildiragi bilan zoom */
    stage.addEventListener("wheel", function (e) {
      if (!modal.classList.contains("open")) return;
      e.preventDefault();
      zoomBy(e.deltaY < 0 ? 0.35 : -0.35);
    }, { passive: false });

    /* Sichqoncha bilan ushlab surish (Drag / Pan) */
    var dragging = false, startX = 0, startY = 0, lastClickTime = 0;
    stage.addEventListener("mousedown", function (e) {
      if (e.button !== 0) return;
      dragging = true;
      stage.classList.add("is-dragging");
      startX = e.clientX - posX;
      startY = e.clientY - posY;
    });

    window.addEventListener("mousemove", function (e) {
      if (!dragging || scale <= 1) return;
      posX = e.clientX - startX;
      posY = e.clientY - startY;
      applyTransform(false);
    });

    window.addEventListener("mouseup", function () {
      if (!dragging) return;
      dragging = false;
      stage.classList.remove("is-dragging");
    });

    /* Ikki marta bosish (Double click / tap zoom) */
    stage.addEventListener("dblclick", function () {
      if (scale > 1) {
        scale = 1; posX = 0; posY = 0;
      } else {
        scale = 2.2;
      }
      applyTransform(true);
    });

    /* Telefon: 1 barmoq bilan surish + 2 barmoq bilan pinch-to-zoom */
    var touchMode = "";
    var tStartX = 0, tStartY = 0, pinchDist0 = 0, pinchScale0 = 1;

    function getTouchDist(touches) {
      var dx = touches[0].clientX - touches[1].clientX;
      var dy = touches[0].clientY - touches[1].clientY;
      return Math.hypot(dx, dy);
    }

    stage.addEventListener("touchstart", function (e) {
      if (e.touches.length === 2) {
        touchMode = "pinch";
        pinchDist0 = getTouchDist(e.touches);
        pinchScale0 = scale;
      } else if (e.touches.length === 1) {
        var now = Date.now();
        if (now - lastClickTime < 280) {
          scale = scale > 1 ? 1 : 2.2;
          posX = 0; posY = 0;
          applyTransform(true);
          lastClickTime = 0;
          return;
        }
        lastClickTime = now;
        touchMode = "pan";
        tStartX = e.touches[0].clientX - posX;
        tStartY = e.touches[0].clientY - posY;
      }
    }, { passive: true });

    stage.addEventListener("touchmove", function (e) {
      if (touchMode === "pinch" && e.touches.length === 2) {
        e.preventDefault();
        var dist = getTouchDist(e.touches);
        scale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, +(pinchScale0 * (dist / pinchDist0)).toFixed(2)));
        applyTransform(false);
      } else if (touchMode === "pan" && e.touches.length === 1 && scale > 1) {
        e.preventDefault();
        posX = e.touches[0].clientX - tStartX;
        posY = e.touches[0].clientY - tStartY;
        applyTransform(false);
      }
    }, { passive: false });

    stage.addEventListener("touchend", function (e) {
      if (touchMode === "pan" && scale === 1 && e.changedTouches.length === 1) {
        var dx = e.changedTouches[0].clientX - tStartX;
        if (Math.abs(dx) > 55 && slides.length > 1) {
          showSlide(dx < 0 ? idx + 1 : idx - 1);
        }
      }
      if (e.touches.length === 0) touchMode = "";
    }, { passive: true });

    /* Klaviatura: Esc, +, -, strelkalar */
    document.addEventListener("keydown", function (e) {
      if (!modal.classList.contains("open")) return;
      if (e.key === "Escape") closeZoom();
      if (e.key === "ArrowLeft") showSlide(idx - 1);
      if (e.key === "ArrowRight") showSlide(idx + 1);
      if (e.key === "+" || e.key === "=") zoomBy(0.4);
      if (e.key === "-") zoomBy(-0.4);
    });
  })();