(function () {
  "use strict";
  var S = window.SITE || {}, T = window.I18N || {};
  var form = document.getElementById("form");
  var note = document.getElementById("formNote");
  if (!form) return;

  var lastSubmitAt = 0;

  function lang() {
    var l = document.documentElement.lang || "uz";
    return T[l] ? l : "uz";
  }

  function msg(key) {
    var l = lang();
    return (T[l] && T[l][key]) ? T[l][key] : key;
  }

  function setNote(text, type) {
    if (!note) return;
    note.textContent = text || "";
    note.className = "note" + (type ? " " + type : "");
  }

  function buildMessage(data) {
    var lines = [
      "⚡️ Yangi bron qabul qilindi!",
      "",
      "👤 Ism: " + data.name,
      "📞 Telefon: " + data.phone,
      "📅 Sana va vaqt: " + data.dateText,
      "👥 Mehmonlar: " + data.guests + " kishi"
    ];
    if (data.seatText) lines.push("📍 " + data.seatText);
    if (data.comment) lines.push("💬 Istaklar: " + data.comment);
    return lines.join("\n");
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();

    var hp = form.querySelector('input[name="company_website"]');
    if (hp && hp.value.trim()) return;

    var now = Date.now();
    if (now - lastSubmitAt < 4000) {
      setNote(msg("f_limit"), "err");
      return;
    }

    var nameEl = form.querySelector('input[name="name"]');
    var phoneEl = form.querySelector('input[name="phone"]');
    var dateHidden = form.querySelector('input[name="date"]');
    var bkDate = form.querySelector("#bkDate");
    var bkTime = form.querySelector("#bkTime");
    var guestsEl = form.querySelector('input[name="guests"]');
    var seatHidden = form.querySelector('input[name="seat"]');
    var seatSelect = form.querySelector("#bkSeat");
    var commentEl = form.querySelector('textarea[name="comment"]');

    var name = nameEl ? nameEl.value.trim() : "";
    var phone = phoneEl ? phoneEl.value.trim() : "";
    var guests = guestsEl ? (parseInt(guestsEl.value, 10) || 2) : 2;
    var comment = commentEl ? commentEl.value.trim() : "";

    var dateText = "";
    if (bkDate && bkTime && bkDate.value && bkTime.value) {
      dateText = bkDate.value + " " + bkTime.value;
    } else if (dateHidden && dateHidden.value) {
      dateText = dateHidden.value.replace("T", " ");
    }

    if (!name || !phone || !dateText) {
      form.querySelectorAll("input, select, textarea").forEach(function (el) {
        if (el.hasAttribute("required") && !el.value) el.classList.add("touched");
      });
      setNote(msg("f_err"), "err");
      return;
    }

    var digitsOnly = phone.replace(/\D/g, "");
    if (digitsOnly.length < 9) {
      if (phoneEl) phoneEl.classList.add("touched");
      setNote(msg("f_bad"), "err");
      return;
    }

    var seatText = seatHidden ? seatHidden.value.trim() : "";
    if (!seatText && seatSelect && seatSelect.selectedOptions[0]) {
      seatText = seatSelect.selectedOptions[0].textContent.trim();
    }

    var payload = {
      name: name,
      phone: phone,
      date: dateText,
      dateText: dateText,
      guests: guests,
      seat: seatText,
      seatText: seatText,
      comment: comment,
      text: "",
      source: "restaurant_book"
    };
    payload.text = buildMessage(payload);

    var workerUrl = (S.workerUrl || "").trim();
    if (!workerUrl) {
      setNote(msg("f_fail"), "err");
      return;
    }

    var submitBtn = form.querySelector('button[type="submit"]');
    lastSubmitAt = now;

    if (submitBtn) submitBtn.disabled = true;
    setNote(msg("f_sending"), "");

    fetch(workerUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    })
      .then(function (res) {
        if (!res.ok) throw new Error("Worker HTTP " + res.status);
        return res.json().catch(function () { return { ok: true }; });
      })
      .then(function () {
        setNote(msg("f_sent"), "ok");
        form.reset();
        form.querySelectorAll(".touched").forEach(function (el) { el.classList.remove("touched"); });
      })
      .catch(function (err) {
        console.error("Bron yuborishda xatolik:", err);
        setNote(msg("f_fail"), "err");
      })
      .finally(function () {
        if (submitBtn) submitBtn.disabled = false;
      });
  });
})();