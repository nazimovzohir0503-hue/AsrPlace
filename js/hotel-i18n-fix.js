/* ===================================================================
   ASR PLAZA HOTEL — YAKUNIY 3 TILLI TARJIMA HIMOYASI (UZ / RU / EN)
   Barcha 7 ta galereya/lightbox sarlavhalari, narx qavslari, filtr va
   suzuvchi bron tugmalarini 100% O'zbek / Rus / Ingliz tillariga o'giradi.
   =================================================================== */
(function () {
  "use strict";

  var LABELS = [
    {
      uz: "Mehmonxona binosi",
      ru: "Здание отеля",
      en: "Hotel Exterior"
    },
    {
      uz: "Dam olish zoni (Lounge)",
      ru: "Зона отдыха (Лаунж)",
      en: "Lounge Area"
    },
    {
      uz: "Qabulxona (Lobby)",
      ru: "Ресепшн (Лобби)",
      en: "Reception (Lobby)"
    },
    {
      uz: "Mehmonxona koridori",
      ru: "Коридор отеля",
      en: "Hotel Corridor"
    },
    {
      uz: "Nonushta zali",
      ru: "Зал для завтраков",
      en: "Breakfast Hall"
    },
    {
      uz: "Shved stoli tanlovi",
      ru: "Выбор шведского стола",
      en: "Buffet Selection"
    },
    {
      uz: "Nonushta va shirinliklar",
      ru: "Завтрак и десерты",
      en: "Breakfast & Desserts"
    },
    {
      uz: "Restoran va nonushta zali",
      ru: "Ресторан и зал для завтраков",
      en: "Restaurant & Breakfast Hall"
    },
    {
      uz: "Barchasi",
      ru: "Все",
      en: "All"
    },
    {
      uz: "Band qilish",
      ru: "Забронировать",
      en: "Book now"
    }
  ];

  var CTA_TEXT = {
    uz: "Xona band qilmoqchimisiz?",
    ru: "Хотите забронировать номер?",
    en: "Would you like to book a room?"
  };

  var PRICE_DICT = {
    uz: {
      p1: "1 kishilik",
      p2: "2 kishilik",
      p3: "3 kishilik",
      for2: "(2 kishi uchun)"
    },
    ru: {
      p1: "1-местный",
      p2: "2-местный",
      p3: "3-местный",
      for2: "(для 2 гостей)"
    },
    en: {
      p1: "Single",
      p2: "Double",
      p3: "Triple",
      for2: "(for 2 guests)"
    }
  };

  function getLang() {
    var htmlLang = (document.documentElement.lang || "").toLowerCase().slice(0, 2);
    if (PRICE_DICT[htmlLang]) return htmlLang;
    try {
      var saved = (localStorage.getItem("lang") || localStorage.getItem("asr_lang") || "").toLowerCase().slice(0, 2);
      if (PRICE_DICT[saved]) return saved;
    } catch (e) {}
    return "uz";
  }

  function matchLabelWithCounter(txt, lang) {
    var counterMatch = txt.match(/(\s*\(\s*\d+\s*\/\s*\d+\s*\))$/);
    var suffix = counterMatch ? counterMatch[1] : "";
    var baseTxt = counterMatch ? txt.slice(0, -suffix.length).trim() : txt.trim();
    var clean = baseTxt.replace(/[’‘`]/g, "'");

    for (var i = 0; i < LABELS.length; i++) {
      var item = LABELS[i];
      var u = item.uz.replace(/[’‘`]/g, "'");
      if (
        clean.toLowerCase() === u.toLowerCase() ||
        clean.toLowerCase() === item.ru.toLowerCase() ||
        clean.toLowerCase() === item.en.toLowerCase()
      ) {
        return (item[lang] || item.uz) + suffix;
      }
    }
    return null;
  }

  function translatePrice(txt, lang) {
    var pr = PRICE_DICT[lang] || PRICE_DICT.uz;
    return txt
      .replace(/\(\s*2[\s-]*kishi\s*uchun\s*\)|\(\s*для\s*2\s*гостей\s*\)|\(\s*for\s*2\s*guests\s*\)/gi, pr.for2)
      .replace(/1[\s-]*kishilik|1-местный|\bSingle\b/gi, pr.p1)
      .replace(/2[\s-]*kishilik|2-местный|\bDouble\b/gi, pr.p2)
      .replace(/3[\s-]*kishilik|3-местный|\bTriple\b/gi, pr.p3);
  }

  function translateHotelPage() {
    var lang = getLang();
    var nodes = document.querySelectorAll("span, div, p, button, a, h1, h2, h3, h4, small, b, strong, figcaption");

    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      var rawTxt = (el.textContent || "").trim();
      if (!rawTxt) continue;

      if (/Xona band qilmoqchimisiz\?|Хотите забронировать номер\?|Would you like to book a room\?/i.test(rawTxt)) {
        var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null, false);
        var tNode;
        while ((tNode = walker.nextNode())) {
          if (/Xona band qilmoqchimisiz\?|Хотите забронировать номер\?|Would you like to book a room\?/i.test(tNode.nodeValue)) {
            tNode.nodeValue = tNode.nodeValue.replace(
              /Xona band qilmoqchimisiz\?|Хотите забронировать номер\?|Would you like to book a room\?/i,
              CTA_TEXT[lang] || CTA_TEXT.uz
            );
          }
        }
        continue;
      }

      if (el.children.length > 0) continue;

      var mapped = matchLabelWithCounter(rawTxt, lang);
      if (mapped) {
        if (rawTxt !== mapped) el.textContent = mapped;
        continue;
      }

      if (/UZS|so'm|сум|kishilik|местный|Single|Double|Triple|kishi uchun/i.test(rawTxt)) {
        var updatedPrice = translatePrice(rawTxt, lang);
        if (updatedPrice !== rawTxt) el.textContent = updatedPrice;
      }
    }
  }

  var timer = null;
  function schedule() {
    clearTimeout(timer);
    timer = setTimeout(translateHotelPage, 20);
  }

  document.addEventListener("click", function () {
    setTimeout(translateHotelPage, 25);
    setTimeout(translateHotelPage, 150);
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", translateHotelPage);
  } else {
    translateHotelPage();
  }

  var observer = new MutationObserver(schedule);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["lang"],
    childList: true,
    subtree: true,
    characterData: true
  });
})();