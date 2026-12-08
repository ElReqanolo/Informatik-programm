// Projektseite: Formulare für P0/P1, Datenanalyse-Tabelle, Selbstcheck, Export/Import.
// Alles liegt in localStorage unter KEY; der Racket-Code zusätzlich unter CODE_KEY.
(function () {
  "use strict";
  var KEY = "fm-projekt", CODE_KEY = "fm-projekt-code";
  var ARTEN = ["Zahl", "Zeichenkette", "Wahrheitswert", "Aufzählung", "zusammengesetzt", "gemischt", "Liste"];
  var FRAGEN = ["–", "Frage 0", "Frage 1", "beide"];
  var KRIT = [
    ["P0.0", "Wie sinnvoll ist Frage 0?", 3], ["P0.1", "Wie sinnvoll ist Frage 1?", 3],
    ["P0.3", "Wie relevant ist Frage 0 im Kontext von FM?", 3], ["P0.4", "Wie relevant ist Frage 1 im Kontext von FM?", 3],
    ["P1.0", "Ausdrucksstärke der gewählten Daten", 5], ["P1.1", "Daten aus Informationen korrekt abgeleitet", 5],
    ["P2.1", "Sinnvolle Repräsentation: zusammengesetzte Daten", 5], ["P2.2", "Sinnvolle Repräsentation: gemischte Daten", 5],
    ["P2.3", "Sinnvolle Repräsentation: Aufzählungen", 5],
    ["P3.1", "Zusammengesetzte Daten enthalten?", 2], ["P3.2", "Gemischte Daten enthalten?", 2], ["P3.3", "Aufzählung enthalten?", 2],
    ["P3.5.0", "Zwei Gebäude?", 2], ["P3.5.1", "Gebäude angemessen modelliert?", 8],
    ["P3.6.0", "Programm läuft fehlerfrei", 5], ["P3.6.1", "Programm liefert erwartete Antworten", 5],
    ["P3.6.2", "Programm hält sich an Konstruktionsanleitung", 6],
    ["GP0", "Zusammenspiel der Gruppe", 3], ["GP1", "Präsentation (15 Minuten)", 4], ["GP2", "Arbeitsaufteilung in der Gruppe", 4],
    ["V0–V2", "Verständnisfragen an einzelne Gruppenmitglieder", 20]
  ];
  var VORLAGE = [
    "; P1 – Datendefinitionen (BEISPIEL – durch eure eigenen ersetzen)",
    "",
    "; Aufzählung: Der Zustand eines Bauteils ist einer der folgenden:",
    "; - \"gut\"  - \"mittel\"  - \"sanierungsbeduerftig\"",
    "(define zustand",
    "  (signature (enum \"gut\" \"mittel\" \"sanierungsbeduerftig\")))",
    "",
    "; Gemischte Daten: Eine Heizung ist eins der folgenden:",
    "; - eine Gasheizung (Verbrauch in kWh pro Jahr)",
    "; - eine Waermepumpe (Jahresarbeitszahl)",
    "(define-record gasheizung",
    "  make-gasheizung",
    "  gasheizung?",
    "  (gasheizung-verbrauch real))",
    "",
    "(define-record waermepumpe",
    "  make-waermepumpe",
    "  waermepumpe?",
    "  (waermepumpe-jaz real))",
    "",
    "(define heizung",
    "  (signature (mixed gasheizung waermepumpe)))",
    "",
    "; Zusammengesetzte Daten: Ein Gebaeude hat",
    "; - einen Namen (string)",
    "; - eine Nettogrundflaeche in m² (real)",
    "; - einen Zustand der Fassade (zustand)",
    "; - eine Heizung (heizung)",
    "(define-record gebaeude",
    "  make-gebaeude",
    "  gebaeude?",
    "  (gebaeude-name string)",
    "  (gebaeude-flaeche real)",
    "  (gebaeude-fassade zustand)",
    "  (gebaeude-heizung heizung))",
    "",
    "; Beispiele",
    "(define gebaeude-a",
    "  (make-gebaeude \"Gebaeude A\" 2400 \"mittel\" (make-gasheizung 180000)))",
    "(define gebaeude-b",
    "  (make-gebaeude \"Gebaeude B\" 1800 \"gut\" (make-waermepumpe 3.8)))",
    "",
    "(check-expect (gebaeude-flaeche gebaeude-a) 2400)",
    "(check-expect (waermepumpe? (gebaeude-heizung gebaeude-b)) #t)",
    ""
  ].join("\n");

  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  var st = load();
  if (!st.rows) st.rows = [{}, {}, {}];
  if (!st.krit) st.krit = {};
  var savedEl = document.getElementById("saved"), t;
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(st)); savedEl.textContent = "gespeichert ✓"; } catch (e) { savedEl.textContent = "Speichern nicht möglich!"; }
    clearTimeout(t); t = setTimeout(function () { savedEl.textContent = ""; }, 1500);
  }

  // Einfache Felder
  var fields = document.querySelectorAll("[data-k]");
  function fillFields() { fields.forEach(function (el) { el.value = st[el.dataset.k] || ""; if (el.tagName === "TEXTAREA") grow.call(el); }); }
  document.querySelectorAll("textarea.f").forEach(function (ta) { ta.addEventListener("input", grow); });
  fields.forEach(function (el) { el.addEventListener("input", function () { st[el.dataset.k] = el.value; save(); }); });

  // Datenanalyse-Tabelle
  var tbody = document.querySelector("#analyse tbody");
  function opts(list, cur) { return list.map(function (o) { return "<option" + (o === cur ? " selected" : "") + ">" + o + "</option>"; }).join(""); }
  function renderRows() {
    tbody.innerHTML = "";
    st.rows.forEach(function (r, i) {
      var tr = document.createElement("tr");
      tr.innerHTML = '<td><textarea data-c="info" aria-label="Information"></textarea></td><td><textarea data-c="daten" aria-label="Darstellung als Daten"></textarea></td>' +
        '<td><select data-c="art" aria-label="Art"><option value="">–</option>' + opts(ARTEN, r.art) + '</select></td>' +
        '<td><textarea data-c="bsp" aria-label="Beispiel"></textarea></td><td><select data-c="frage" aria-label="Für Frage">' + opts(FRAGEN, r.frage) + '</select></td>' +
        '<td class="zug"><span class="griff" draggable="true" title="Ziehen zum Verschieben" aria-hidden="true">⠿</span>' +
        '<button type="button" class="chip" data-m="-1" title="Nach oben" aria-label="Zeile nach oben">↑</button>' +
        '<button type="button" class="chip" data-m="1" title="Nach unten" aria-label="Zeile nach unten">↓</button>' +
        '<button type="button" class="chip" data-del title="Zeile löschen" aria-label="Zeile löschen">✕</button></td>';
      tr.querySelectorAll("textarea").forEach(function (ta) { ta.value = r[ta.dataset.c] || ""; ta.addEventListener("input", grow); });
      tr.querySelectorAll("textarea,select").forEach(function (el) { el.addEventListener("input", function () { r[el.dataset.c] = el.value; save(); }); });
      tr.querySelector("[data-del]").addEventListener("click", function () { st.rows.splice(i, 1); renderRows(); save(); });
      tr.querySelectorAll("[data-m]").forEach(function (b) {
        var j = i + Number(b.dataset.m);
        if (j < 0 || j >= st.rows.length) { b.disabled = true; return; }
        b.addEventListener("click", function () { move(i, j); var nb = tbody.rows[j].querySelector('[data-m="' + b.dataset.m + '"]'); (nb.disabled ? tbody.rows[j].querySelector("[data-m]:not([disabled])") : nb).focus(); });
      });
      // Ziehen am Griff (Maus); auf dem Handy gehen die Pfeile.
      var griff = tr.querySelector(".griff");
      griff.addEventListener("dragstart", function (e) { e.dataTransfer.setData("text/plain", String(i)); e.dataTransfer.setDragImage(tr, 0, 0); tr.classList.add("zieht"); });
      griff.addEventListener("dragend", function () { tr.classList.remove("zieht"); });
      tr.addEventListener("dragover", function (e) { e.preventDefault(); tr.classList.add("ziel"); });
      tr.addEventListener("dragleave", function () { tr.classList.remove("ziel"); });
      tr.addEventListener("drop", function (e) { e.preventDefault(); tr.classList.remove("ziel"); var von = Number(e.dataTransfer.getData("text/plain")); if (!isNaN(von) && von !== i) move(von, i); });
      tbody.appendChild(tr);
    });
    tbody.querySelectorAll("textarea").forEach(function (ta) { grow.call(ta); });
  }
  // Textfelder wachsen mit dem Inhalt nach unten (kein Scrollen).
  function grow() { this.style.height = "auto"; this.style.height = this.scrollHeight + this.offsetHeight - this.clientHeight + "px"; }
  window.addEventListener("resize", function () { document.querySelectorAll("textarea.f, #analyse textarea").forEach(function (ta) { grow.call(ta); }); });
  function move(von, nach) { st.rows.splice(nach, 0, st.rows.splice(von, 1)[0]); renderRows(); save(); }
  document.getElementById("addrow").addEventListener("click", function () { st.rows.push({}); renderRows(); save(); });

  // Bewertungs-Selbstcheck
  var krit = document.getElementById("krit"), summe = document.getElementById("summe");
  function renderKrit() {
    krit.innerHTML = "";
    KRIT.forEach(function (k) {
      var tr = document.createElement("tr");
      tr.innerHTML = "<td>" + k[0] + "</td><td>" + k[1] + "</td><td>" + k[2] + '</td><td><input type="checkbox" aria-label="' + k[0] + ' erfüllt"></td>';
      var cb = tr.querySelector("input"); cb.checked = !!st.krit[k[0]];
      cb.addEventListener("change", function () { st.krit[k[0]] = cb.checked; save(); sum(); });
      krit.appendChild(tr);
    });
    sum();
  }
  function sum() {
    var p = 0; KRIT.forEach(function (k) { if (st.krit[k[0]]) p += k[2]; });
    summe.innerHTML = "Abgehakt: <strong>" + p + " / 100 Punkte</strong> (bestanden ab 50)";
  }

  // Racket-Code: playground.js liest/schreibt "sdp-playground"; den Projektcode halten wir getrennt in CODE_KEY.
  // shortcut: der Playground von „Racket lernen“ auf derselben Domain teilt sich "sdp-playground" – unser Code steht dort danach auch.
  function code() { var c = localStorage.getItem(CODE_KEY); return c === null ? VORLAGE : c; }
  try { localStorage.setItem("sdp-playground", code()); if (!localStorage.getItem("sdp-pg-level")) localStorage.setItem("sdp-pg-level", "vanilla"); } catch (e) {}

  var checksEl = document.getElementById("checks");
  function strip(c) { return c.replace(/;[^\n]*/g, "").replace(/"(?:[^"\\]|\\.)*"/g, '""'); }
  function checks(c) {
    var s = strip(c);
    var list = [
      ["zusammengesetzte Daten (define-record)", /\(define-record\b/.test(s)],
      ["gemischte Daten (mixed)", /\(mixed\b/.test(s)],
      ["Aufzählung (enum / one-of)", /\((enum|one-of)\b/.test(s)],
      ["Tests (check-expect …)", /\(check-/.test(s)],
      ["Kommentare / Kurzbeschreibungen", /;/.test(c)]
    ];
    checksEl.innerHTML = list.map(function (x) { return '<span class="' + (x[1] ? "ok" : "no") + '">' + (x[1] ? "✓ " : "✗ ") + x[0] + "</span>"; }).join("");
  }

  // Wird nach playground.js aufgerufen (Textarea existiert dann mit Editor).
  window.projektNachPlayground = function () {
    var ta = document.getElementById("pg-code");
    checks(ta.value);
    ta.addEventListener("input", function () { try { localStorage.setItem(CODE_KEY, ta.value); } catch (e) {} checks(ta.value); });
  };
  function setCode(c) {
    var ta = document.getElementById("pg-code");
    ta.value = c; ta.dispatchEvent(new Event("input"));
    var run = document.getElementById("pg-run"); if (run) run.click();
  }

  // Export / Import
  function download(name, text, type) {
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type: type }));
    a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }
  function fname(ext) { return "fm-projekt" + (st.thema ? "-" + st.thema.toLowerCase().replace(/[^a-z0-9äöüß]+/g, "-").replace(/^-|-$/g, "") : "") + ext; }
  document.getElementById("exp").addEventListener("click", function () {
    download(fname(".json"), JSON.stringify({ projekt: st, code: code() }, null, 2), "application/json");
  });
  var impfile = document.getElementById("impfile");
  document.getElementById("imp").addEventListener("click", function () { impfile.click(); });
  impfile.addEventListener("change", function () {
    var f = impfile.files[0]; if (!f) return;
    f.text().then(function (txt) {
      var d;
      try { d = JSON.parse(txt); } catch (e) { alert("Die Datei ist keine gültige Export-Datei."); return; }
      if (!d || typeof d.projekt !== "object" || !Array.isArray(d.projekt.rows)) { alert("Die Datei ist keine Export-Datei dieser Seite."); return; }
      if (!confirm("Import überschreibt alles, was hier gerade steht. Fortfahren?")) return;
      st = d.projekt; if (!st.krit) st.krit = {};
      save(); fillFields(); renderRows(); renderKrit();
      if (typeof d.code === "string") setCode(d.code);
    });
    impfile.value = "";
  });
  document.getElementById("rkt").addEventListener("click", function () {
    download(fname(".rkt"), ";; Sprachebene in DrRacket: Schreibe Dein Programm!\n" + code(), "text/plain");
  });
  document.getElementById("md").addEventListener("click", function () {
    var g = function (k) { return st[k] || "_(leer)_"; };
    var cell = function (x) { return (x || "").replace(/\|/g, "\\|").replace(/\n/g, "<br>"); };
    var md = "# " + (st.thema || "FM-Projekt") + "\n\n**Gebäudetypus:** " + g("typ") + "  \n**Gruppe:** " + g("gruppe") + "\n\n" +
      "**Arbeitsaufteilung:**\n\n" + g("aufteilung") + "\n\n## P0 – Fragen\n\n" +
      "### Frage 0: " + g("frage0") + "\n\n- **Sinnvoll im Thema:** " + g("frage0sinn") + "\n- **Relevanz für FM:** " + g("frage0fm") + "\n\n" +
      "### Frage 1: " + g("frage1") + "\n\n- **Sinnvoll im Thema:** " + g("frage1sinn") + "\n- **Relevanz für FM:** " + g("frage1fm") + "\n\n" +
      "## P1 – Datenanalyse\n\n| Information | Darstellung als Daten | Art | Beispiel | Für Frage |\n|---|---|---|---|---|\n" +
      st.rows.map(function (r) { return "| " + [r.info, r.daten, r.art, r.bsp, r.frage].map(cell).join(" | ") + " |"; }).join("\n") +
      "\n\n**Begründung:**\n\n" + g("begruendung") + "\n\n## P1 – Datendefinitionen in Racket\n\n```racket\n" + code() + "\n```\n";
    download(fname(".md"), md, "text/markdown");
  });
  document.getElementById("reset").addEventListener("click", function () {
    if (!confirm("Wirklich alles löschen (Fragen, Tabelle, Haken und Racket-Code)? Vorher am besten exportieren.")) return;
    st = { rows: [{}, {}, {}], krit: {} }; save(); fillFields(); renderRows(); renderKrit();
    try { localStorage.removeItem(CODE_KEY); } catch (e) {}
    setCode(VORLAGE);
  });

  fillFields(); renderRows(); renderKrit();
})();

// Bericht (für PDF und geteilten Link): Fragen, Tabelle und Code.
// Geteilter Link: #v=<Projekt+Code, deflate-komprimiert, base64url> – liegt nur im Link, nicht auf einem Server.
(function () {
  "use strict";
  var rep = document.getElementById("report");
  function esc(x) { return String(x || "").replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }).replace(/\n/g, "<br>"); }
  function mine() { var st = {}; try { st = JSON.parse(localStorage.getItem("fm-projekt")) || {}; } catch (e) {} return { projekt: st, code: document.getElementById("pg-code").value }; }
  function bericht(d) {
    var st = d.projekt || {};
    var frage = function (n) {
      return '<div class="q"><h3>Frage ' + n + ": " + esc(st["frage" + n] || "–") + "</h3><p><strong>Sinnvoll im Thema:</strong> " + esc(st["frage" + n + "sinn"]) +
        "</p><p><strong>Relevanz für Facility Management:</strong> " + esc(st["frage" + n + "fm"]) + "</p></div>";
    };
    var rows = (st.rows || []).filter(function (r) { return r.info || r.daten || r.art || r.bsp; });
    return "<h1>" + esc(st.thema || "FM-Projekt") + "</h1><p><strong>Gebäudetypus:</strong> " + esc(st.typ) + " · <strong>Gruppe:</strong> " + esc(st.gruppe) + "</p>" +
      (st.aufteilung ? "<p><strong>Arbeitsaufteilung:</strong> " + esc(st.aufteilung) + "</p>" : "") +
      "<h2>P0 – Fragen</h2>" + frage(0) + frage(1) +
      "<h2>P1 – Datenanalyse</h2><table><thead><tr><th>Information</th><th>Darstellung als Daten</th><th>Art</th><th>Beispiel</th><th>Für Frage</th></tr></thead><tbody>" +
      rows.map(function (r) { return "<tr><td>" + [r.info, r.daten, r.art, r.bsp, r.frage].map(esc).join("</td><td>") + "</td></tr>"; }).join("") + "</tbody></table>" +
      (st.begruendung ? "<p><strong>Begründung:</strong> " + esc(st.begruendung) + "</p>" : "") +
      "<h2>P1 – Datendefinitionen in Racket</h2><pre><code class=\"language-racket\">" + farbig(String(d.code || "")) + "</code></pre>";
  }
  // Gleiche Farben wie im Playground (editor.js); ohne Editor ungefärbt.
  function farbig(c) { return window.RacketEditor ? window.RacketEditor.highlight(c, true) : esc(c).replace(/<br>/g, "\n"); }
  // Fürs PDF kurz auf hell schalten, damit die Codefarben auf weißem Papier lesbar sind.
  function drucken(thema) {
    var t = document.title, h = document.documentElement; document.title = thema ? "FM-Projekt – " + thema : t;
    h.setAttribute("data-theme", "light"); window.print(); document.title = t; if (window.sdpApply) sdpApply();
  }
  document.getElementById("pdf").addEventListener("click", function () { var d = mine(); rep.innerHTML = bericht(d); drucken(d.projekt.thema); });

  function pipe(bytes, stream) { return new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer(); }
  function packen(d) {
    return pipe(new TextEncoder().encode(JSON.stringify(d)), new CompressionStream("deflate-raw")).then(function (buf) {
      var bin = "", a = new Uint8Array(buf); for (var i = 0; i < a.length; i++) bin += String.fromCharCode(a[i]);
      return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    });
  }
  function entpacken(txt) {
    var bin = atob(txt.replace(/-/g, "+").replace(/_/g, "/")), a = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
    return pipe(a, new DecompressionStream("deflate-raw")).then(function (buf) { return JSON.parse(new TextDecoder().decode(buf)); });
  }
  window.__fmLink = { packen: packen, entpacken: entpacken };

  var grund = ""; // warum es keinen Kurzlink gab – wird am Knopf angezeigt
  // Kurzlink über is.gd (JSONP, kein Konto nötig); klappt das nicht, gibt es den langen Link.
  function kuerzen(url) {
    return new Promise(function (ok) {
      if (!/^https?:/.test(url) || url.length > 5000) return ok(url); // is.gd nimmt nur Web-Adressen bis 5000 Zeichen
      var cb = "__fmKurz" + Date.now(), sc = document.createElement("script");
      var fertig = function (u) { clearTimeout(t); delete window[cb]; sc.remove(); ok(u); };
      var t = setTimeout(function () { grund = "is.gd antwortet nicht"; fertig(url); }, 8000);
      window[cb] = function (r) {
        if (r && typeof r.shorturl === "string" && /^https:\/\/is\.gd\//.test(r.shorturl)) return fertig(r.shorturl);
        grund = "is.gd: " + (r && r.errormessage || "unbekannte Antwort"); fertig(url);
      };
      sc.onerror = function () { grund = "is.gd nicht erreichbar (Netz, Werbeblocker?)"; fertig(url); };
      sc.src = "https://is.gd/create.php?format=json&callback=" + cb + "&url=" + encodeURIComponent(url);
      document.head.appendChild(sc);
    });
  }
  window.__fmLink.kuerzen = kuerzen;

  var btn = document.getElementById("share");
  btn.addEventListener("click", function () {
    btn.textContent = "Link wird erstellt …"; grund = "";
    packen(mine()).then(function (enc) { return kuerzen(location.origin + location.pathname + "#v=" + enc); }).then(function (url) {
      var kurz = url.length < 60;
      var done = function () { btn.textContent = kurz ? "Kurzlink kopiert ✓" : "Langer Link kopiert ✓" + (grund ? " – " + grund : ""); setTimeout(function () { btn.textContent = "🔗 Link teilen"; }, kurz ? 2200 : 6000); };
      var zeigen = function () { prompt("Link kopieren:", url); btn.textContent = "🔗 Link teilen"; };
      if (navigator.clipboard) navigator.clipboard.writeText(url).then(done, zeigen); else zeigen();
    });
  });

  // Ansicht eines geteilten Links: nur der Bericht, nichts vom eigenen Stand wird verändert.
  window.addEventListener("hashchange", function () { if (/^#v=/.test(location.hash) || document.body.classList.contains("view")) location.reload(); });
  var m = /^#v=([A-Za-z0-9_-]+)/.exec(location.hash);
  if (!m) return;
  document.body.classList.add("view");
  // Erst nach dem Laden der Seite zeichnen: editor.js (Farben) wird nach dieser Datei geladen.
  var geladen = new Promise(function (ok) { if (document.readyState === "complete") ok(); else window.addEventListener("load", ok); });
  Promise.all([entpacken(m[1]), geladen]).then(function (x) { var d = x[0];
    if (!d || typeof d.projekt !== "object") throw new Error();
    rep.innerHTML = '<div class="viewbar"><span>👀 Geteiltes Projekt – nur Ansicht</span><button type="button" class="chip" id="v-pdf">📄 PDF erstellen</button>' +
      '<button type="button" class="chip" id="v-take">✎ In meine Seite übernehmen</button><a class="chip" href="' + location.pathname + '">Zur eigenen Seite</a></div>' + bericht(d);
    document.getElementById("v-pdf").addEventListener("click", function () { drucken(d.projekt.thema); });
    document.getElementById("v-take").addEventListener("click", function () {
      if (!confirm("Das überschreibt deinen eigenen Stand auf dieser Seite (Fragen, Tabelle, Haken, Racket-Code). Fortfahren?")) return;
      try { localStorage.setItem("fm-projekt", JSON.stringify(d.projekt)); localStorage.setItem("fm-projekt-code", String(d.code || "")); } catch (e) { alert("Speichern nicht möglich."); return; }
      location.href = location.pathname;
    });
  }).catch(function () { rep.innerHTML = '<p>Dieser Link ist kaputt oder unvollständig. <a href="' + location.pathname + '">Zur eigenen Seite</a></p>'; });
})();
