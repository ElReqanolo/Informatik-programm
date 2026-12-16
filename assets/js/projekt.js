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

  var VF = window.FM_FRAGEN || []; // aus fragen.js
  var FELD = { thema: "Thema", typ: "Gebäudetypus", begruendung: "Begründung", frage0: "Frage 0", frage1: "Frage 1", frage0fm: "Relevanz für FM", frage1fm: "Relevanz für FM",
    antw0fn: "Funktion", antw1fn: "Funktion", antw0g1: "Gebäude 1", antw0g2: "Gebäude 2", antw1g1: "Gebäude 1", antw1g2: "Gebäude 2" };
  var PLAN = [["Einstieg: Thema und Gebäudetypus", 1], ["P0: unsere zwei Fragen", 2], ["P1: Datenanalyse", 3], ["P1: Datendefinitionen in Racket", 3],
    ["P2: die zwei Gebäude", 2], ["P3: Programm-Demo – Antworten auf die Fragen", 3], ["Fazit", 1]];

  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  var st = load();
  if (!st.rows) st.rows = [{}, {}, {}];
  function defaults() {
    if (!st.rows) st.rows = [{}, {}, {}];
    if (!st.krit) st.krit = {};
    if (!st.plan) st.plan = PLAN.map(function (x) { return { teil: x[0], wer: "", min: String(x[1]) }; });
    if (!st.vf) st.vf = {};
    if (!st.vfEigene) st.vfEigene = [];
  }
  defaults();
  window.__fmVF = VF;
  var savedEl = document.getElementById("saved"), t;
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(st)); savedEl.textContent = "gespeichert ✓"; } catch (e) { savedEl.textContent = "Speichern nicht möglich!"; }
    clearTimeout(t); t = setTimeout(function () { savedEl.textContent = ""; }, 1500);
  }

  // Einfache Felder
  var fields = document.querySelectorAll("[data-k]");
  function fillFields() { fields.forEach(function (el) { el.value = st[el.dataset.k] || ""; if (el.tagName === "TEXTAREA") grow.call(el); }); echo(); }
  // Fragen bei P3 wiederholen, damit man sie beim Ausfüllen sieht.
  function echo() { document.querySelectorAll("[data-echo]").forEach(function (e) { e.textContent = st[e.dataset.echo] ? "– " + st[e.dataset.echo] : ""; }); }
  document.querySelectorAll("textarea.f").forEach(function (ta) { ta.addEventListener("input", grow); });
  fields.forEach(function (el) { el.addEventListener("input", function () { st[el.dataset.k] = el.value; save(); echo(); if (el.dataset.k === "gebrec" && window.__fmChecks) window.__fmChecks(); }); });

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

  function esc(x) { return String(x || "").replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  // Präsentationsplan
  var plan = document.querySelector("#plan tbody"), plansum = document.getElementById("plansum");
  function renderPlan() {
    plan.innerHTML = "";
    st.plan.forEach(function (r, i) {
      var tr = document.createElement("tr");
      tr.innerHTML = '<td><input data-c="teil" aria-label="Teil"></td><td><input data-c="wer" aria-label="Wer" list="plan-wer"></td>' +
        '<td><input data-c="min" type="number" min="0" step="0.5" aria-label="Minuten"></td><td><button type="button" class="chip" aria-label="Teil löschen">✕</button></td>';
      tr.querySelectorAll("input").forEach(function (el) { el.value = r[el.dataset.c] || ""; el.addEventListener("input", function () { r[el.dataset.c] = el.value; save(); planSum(); }); });
      tr.querySelector("button").addEventListener("click", function () { st.plan.splice(i, 1); renderPlan(); save(); });
      plan.appendChild(tr);
    });
    // Vorschläge für „Wer“ aus den Gruppenmitgliedern
    var dl = document.getElementById("plan-wer") || document.body.appendChild(Object.assign(document.createElement("datalist"), { id: "plan-wer" }));
    dl.innerHTML = (st.gruppe || "").split(/[,;\n]+/).map(function (n) { return n.trim(); }).filter(Boolean).map(function (n) { return '<option value="' + esc(n) + '">'; }).join("");
    planSum();
  }
  function planSum() {
    var m = 0; st.plan.forEach(function (r) { m += parseFloat(r.min) || 0; });
    plansum.textContent = "Summe: " + m + " von 15 Minuten" + (m > 15 ? " – zu lang!" : "");
    plansum.className = m > 15 ? "zuviel" : "";
  }
  document.getElementById("addplan").addEventListener("click", function () { st.plan.push({ teil: "", wer: "", min: "" }); renderPlan(); save(); });

  // Verständnisfragen: feste aus fragen.js (Schlüssel = id) und eigene (Schlüssel = "e" + Nummer)
  var vfListe = document.getElementById("vf-liste"), vfStand = document.getElementById("vf-stand"), vfQuiz = document.getElementById("vf-quiz");
  var vfFilter = "alle";
  function alleVF() { return VF.concat(st.vfEigene.map(function (e, i) { return { id: "e" + e.n, g: "Eigene", q: e.q, eigen: i }; })); }
  function sichtbar() { return alleVF().filter(function (f) { return vfFilter === "alle" || (vfFilter === "buch" ? /^Kapitel/.test(f.g) : f.g === (vfFilter === "projekt" ? "Projekt" : "Eigene")); }); }
  function farbe(c) { return window.RacketEditor ? window.RacketEditor.highlight(c, true) : esc(c); }
  // Musterantwort (Buch) bzw. das, was ihr auf der Seite dazu eingetragen habt (Projekt)
  function hilfe(f) {
    var h = "";
    if (f.a) h += '<p class="muster">' + esc(f.a).replace(/\n/g, "<br>") + "</p>";
    if (f.c) h += '<pre><code class="language-racket">' + farbe(f.c) + "</code></pre>";
    var aus = (f.aus || []).filter(function (k) { return st[k]; }).map(function (k) { return "<li><strong>" + FELD[k] + ":</strong> " + esc(st[k]).replace(/\n/g, "<br>") + "</li>"; });
    if (f.art !== undefined) st.rows.forEach(function (r) {
      if ((r.info || r.daten) && (!f.art || r.art === f.art)) aus.push("<li>" + esc(r.info) + " → " + esc(r.daten) + (r.art ? " <em>(" + esc(r.art) + ")</em>" : "") + "</li>");
    });
    if (aus.length) h += "<p><strong>Aus eurer Seite:</strong></p><ul>" + aus.join("") + "</ul>";
    if (!h) h = f.g === "Projekt" || f.g === "Eigene" ? "<p>Dazu gibt es keine Musterantwort – das müsst ihr aus eurem Projekt erklären können.</p>" : "";
    return h;
  }
  function renderVF() {
    vfListe.innerHTML = "";
    sichtbar().forEach(function (f) {
      var a = st.vf[f.id] || (st.vf[f.id] = {});
      var d = document.createElement("div"); d.className = "vf" + (a.ok ? " sitzt" : "");
      d.innerHTML = '<div class="vf-kopf"><span class="vf-tag"></span><strong></strong><label><input type="checkbox"> sitzt</label>' + (f.eigen !== undefined ? '<button type="button" class="chip" aria-label="Frage löschen">✕</button>' : "") + "</div>" +
        '<div class="vf-loesung"><div class="vf-ltitel">' + (f.a ? "Lösung" : "Lösung aus eurer Seite") + "</div>" + hilfe(f) + "</div>" +
        '<textarea class="f" aria-label="Eigene Antwort" placeholder="Eigene Notizen / Antwort in eigenen Worten (optional) …"></textarea>';
      d.querySelector(".vf-tag").textContent = f.g;
      d.querySelector("strong").textContent = f.q;
      var ta = d.querySelector("textarea"), cb = d.querySelector("input");
      ta.value = a.antwort || ""; cb.checked = !!a.ok;
      ta.addEventListener("input", function () { a.antwort = ta.value; grow.call(ta); save(); });
      cb.addEventListener("change", function () { a.ok = cb.checked; d.classList.toggle("sitzt", cb.checked); save(); vfZahl(); });
      var del = d.querySelector("button");
      if (del) del.addEventListener("click", function () { st.vfEigene.splice(f.eigen, 1); delete st.vf[f.id]; renderVF(); save(); });
      vfListe.appendChild(d); grow.call(ta);
    });
    vfZahl();
  }
  function vfZahl() {
    var l = sichtbar(), n = l.filter(function (f) { return st.vf[f.id] && st.vf[f.id].ok; }).length;
    vfStand.textContent = n + " von " + l.length + " Fragen sitzen";
  }
  document.querySelectorAll("#vf-filter [data-f]").forEach(function (b) {
    b.addEventListener("click", function () {
      vfFilter = b.dataset.f; document.querySelectorAll("#vf-filter [data-f]").forEach(function (x) { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", x === b); });
      vfQuiz.hidden = true; renderVF();
    });
  });
  document.getElementById("vf-add").addEventListener("click", function () {
    var inp = document.getElementById("vf-neu"), q = inp.value.trim(); if (!q) return;
    var n = st.vfEigene.reduce(function (m, e) { return Math.max(m, e.n + 1); }, 0);
    st.vfEigene.push({ n: n, q: q }); inp.value = ""; renderVF(); save();
  });
  document.getElementById("vf-neu").addEventListener("keydown", function (e) { if (e.key === "Enter") document.getElementById("vf-add").click(); });
  // Üben wie in der Prüfung: Frage → laut erklären → Antwort aufdecken → selbst bewerten
  var zuletzt = null;
  function quiz() {
    var l = sichtbar(), offen = l.filter(function (f) { return !(st.vf[f.id] && st.vf[f.id].ok); });
    if (!l.length) return;
    var pool = offen.length > 1 ? offen.filter(function (f) { return f !== zuletzt; }) : offen.length ? offen : l;
    var f = zuletzt = pool[Math.floor(Math.random() * pool.length)], a = st.vf[f.id] || (st.vf[f.id] = {});
    vfQuiz.hidden = false;
    vfQuiz.innerHTML = '<div class="vf-tag"></div><strong class="vf-frage"></strong><p class="hint">' + (offen.length ? "Erst laut erklären, dann aufdecken." : "Alle Fragen sitzen – hier eine zur Wiederholung.") + "</p>" +
      '<button type="button" class="chip" data-q="zeig">Antwort aufdecken</button><div class="antw" hidden></div>';
    vfQuiz.querySelector(".vf-tag").textContent = f.g;
    vfQuiz.querySelector(".vf-frage").textContent = f.q;
    var antw = vfQuiz.querySelector(".antw");
    vfQuiz.querySelector('[data-q="zeig"]').addEventListener("click", function () {
      antw.innerHTML = hilfe(f) + (a.antwort ? "<p><strong>Eure Antwort:</strong></p><p>" + esc(a.antwort).replace(/\n/g, "<br>") + "</p>" : "") +
        '<div class="tools"><button type="button" class="chip ok" data-q="ja">✓ Gewusst</button><button type="button" class="chip" data-q="nein">✗ Nochmal üben</button></div>';
      antw.hidden = false; this.remove();
      antw.querySelector('[data-q="ja"]').addEventListener("click", function () { a.ok = true; save(); renderVF(); quiz(); });
      antw.querySelector('[data-q="nein"]').addEventListener("click", function () { a.ok = false; save(); renderVF(); quiz(); });
    });
  }
  document.getElementById("vf-los").addEventListener("click", quiz);
  // Lösungen zum Selbsttest verdecken; gemerkt im Browser
  var verdeckBtn = document.getElementById("vf-verdeck");
  function verdeckt(an) { vfListe.classList.toggle("verdeckt", an); verdeckBtn.textContent = an ? "👁 Lösungen anzeigen" : "🙈 Lösungen ausblenden"; verdeckBtn.setAttribute("aria-pressed", an); }
  verdeckt(localStorage.getItem("fm-vf-verdeckt") === "1");
  verdeckBtn.addEventListener("click", function () { var an = !vfListe.classList.contains("verdeckt"); try { localStorage.setItem("fm-vf-verdeckt", an ? "1" : "0"); } catch (e) {} verdeckt(an); });
  // Lösungen aus eurer Seite aktuell halten; nach dem Laden auch die Codefarben (editor.js kommt später)
  document.getElementById("vf").addEventListener("toggle", function () { if (this.open) renderVF(); });
  window.addEventListener("load", renderVF);

  // Fragenkatalog: alle Fragen mit Lösung, nach Thema gruppiert, durchsuchbar
  var katListe = document.getElementById("kat-liste"), katSuche = document.getElementById("kat-suche"), katZahl = document.getElementById("kat-zahl");
  var GRUPPEN = ["Kapitel 1", "Kapitel 2", "Kapitel 3", "Kapitel 4", "Facility Management", "Projekt", "Eigene"];
  function renderKatalog() {
    var such = katSuche.value.trim().toLowerCase(), alle = alleVF().concat(window.FM_KATALOG || []), n = 0;
    katListe.innerHTML = "";
    GRUPPEN.forEach(function (g) {
      var l = alle.filter(function (f) { return f.g === g && (!such || (f.q + " " + (f.a || "") + " " + (f.c || "")).toLowerCase().indexOf(such) >= 0); });
      if (!l.length) return;
      n += l.length;
      var det = document.createElement("details"); det.className = "kat-gruppe"; det.open = true;
      det.innerHTML = "<summary></summary>";
      det.firstChild.textContent = g + " (" + l.length + ")";
      l.forEach(function (f) {
        var d = document.createElement("div"); d.className = "kat-f";
        d.innerHTML = "<strong></strong>" + '<div class="vf-loesung"><div class="vf-ltitel">Lösung</div>' + hilfe(f) + "</div>";
        d.querySelector("strong").textContent = f.q;
        det.appendChild(d);
      });
      katListe.appendChild(det);
    });
    katZahl.textContent = n + " Fragen";
    if (!n) katListe.innerHTML = "<p>Keine Frage gefunden.</p>";
  }
  katSuche.addEventListener("input", renderKatalog);
  document.getElementById("katalog").addEventListener("toggle", function () { if (this.open) renderKatalog(); });
  window.addEventListener("load", renderKatalog);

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
  // Kommentare und Zeichenketten durch Leerzeichen ersetzen (gleiche Länge), damit Stellen im Original passen.
  function maske(c) {
    var out = c.split(""), i = 0, n = c.length;
    function leer(a, b) { for (var k = a; k < b; k++) if (out[k] !== "\n") out[k] = " "; }
    while (i < n) {
      if (c[i] === ";") { var e = c.indexOf("\n", i); if (e < 0) e = n; leer(i, e); i = e; }
      else if (c[i] === "#" && c[i + 1] === "|") { var d = 1, j = i + 2; while (j < n && d) { if (c[j] === "|" && c[j + 1] === "#") { d--; j += 2; } else if (c[j] === "#" && c[j + 1] === "|") { d++; j += 2; } else j++; } leer(i, j); i = j; }
      else if (c[i] === '"') { var j2 = i + 1; while (j2 < n && c[j2] !== '"') j2 += c[j2] === "\\" ? 2 : 1; leer(i + 1, Math.min(j2, n)); i = j2 + 1; }
      else i++;
    }
    return out.join("");
  }
  // Ende des Ausdrucks, der bei Klammer i beginnt
  function formEnde(m, i) { var d = 0; for (var k = i; k < m.length; k++) { if ("([".indexOf(m[k]) >= 0) d++; else if (")]".indexOf(m[k]) >= 0 && --d === 0) return k + 1; } return m.length; }
  function rx(name) { return name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
  function analyse(c) {
    var m = maske(c), fns = [], re = /\(define\s+(?:\(([^\s()\[\]]+)|([^\s()\[\]]+)\s+\(lambda\b)/g, x;
    var tests = []; var tr = /\(check-[\w-]+/g;
    while ((x = tr.exec(m))) tests.push(m.slice(x.index, formEnde(m, x.index)));
    while ((x = re.exec(m))) {
      var name = x[1] || x[2], sig = m.search(new RegExp("\\(:\\s+" + rx(name) + "[\\s)]"));
      var pos = sig >= 0 && sig < x.index ? sig : x.index;
      var davor = c.slice(0, pos).replace(/\s+$/, ""), zeile = davor.slice(davor.lastIndexOf("\n") + 1).trim();
      var aufruf = new RegExp("\\(" + rx(name) + "[\\s)]");
      fns.push({ name: name, sig: sig >= 0, beschr: /^;/.test(zeile) || /\|#$/.test(davor), test: tests.some(function (t) { return aufruf.test(t); }) });
    }
    var recs = [], rr = /\(define-record\s+(?:\(\s*)?([^\s()\[\]]+)[^\n]*?\s+([^\s()\[\]]+)/g;
    while ((x = rr.exec(m))) {
      var konst = x[2], anz = (m.match(new RegExp("\\(define\\s+[^\\s()\\[\\]]+\\s+\\(" + rx(konst) + "[\\s)]", "g")) || []).length;
      recs.push({ name: x[1], konst: konst, anz: anz });
    }
    return { m: m, fns: fns, recs: recs };
  }
  window.__fmAnalyse = analyse;

  var checksEl = document.getElementById("checks"), anlEl = document.getElementById("anleitung");
  function checks(c) {
    var a = analyse(c), s = a.m, rec = (st.gebrec || "").trim();
    var geb = rec && a.recs.filter(function (r) { return r.name === rec; })[0];
    var list = [
      ["zusammengesetzte Daten (define-record)", /\(define-record\b/.test(s)],
      ["gemischte Daten (mixed)", /\(mixed\b/.test(s)],
      ["Aufzählung (enum / one-of)", /\((enum|one-of)\b/.test(s)],
      ["Tests (check-expect …)", /\(check-/.test(s)],
      [!rec ? "zwei Gebäude? (Record-Namen bei P2 eintragen)" : !geb ? "Record „" + rec + "“ nicht gefunden" : "zwei Gebäude (" + geb.konst + " ×" + geb.anz + ")", !!geb && geb.anz >= 2, !rec],
      ["Konstruktionsanleitung bei allen Funktionen", a.fns.length > 0 && a.fns.every(function (f) { return f.sig && f.beschr && f.test; }), !a.fns.length]
    ];
    checksEl.innerHTML = list.map(function (x) { return '<span class="' + (x[2] ? "" : x[1] ? "ok" : "no") + '">' + (x[2] ? "? " : x[1] ? "✓ " : "✗ ") + esc(x[0]) + "</span>"; }).join("");
    var j = function (b) { return b ? '<span class="ok">✓</span>' : '<span class="no">✗</span>'; };
    anlEl.innerHTML = a.fns.length ? "<table><thead><tr><th>Funktion</th><th>Kurzbeschreibung (Kommentar davor)</th><th>Signatur <code>(: …)</code></th><th>Test, der sie aufruft</th></tr></thead><tbody>" +
      a.fns.map(function (f) { return "<tr><td><code>" + esc(f.name) + "</code></td><td>" + j(f.beschr) + "</td><td>" + j(f.sig) + "</td><td>" + j(f.test) + "</td></tr>"; }).join("") + "</tbody></table>" : "";
  }
  window.__fmChecks = function () { checks(document.getElementById("pg-code").value); };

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
      st = d.projekt; defaults();
      save(); fillFields(); renderRows(); renderKrit(); renderPlan(); renderVF();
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
      "\n\n**Begründung:**\n\n" + g("begruendung") +
      "\n\n## P2 – Zwei Gebäude\n\n" + [1, 2].map(function (n) { return "### Gebäude " + n + ": " + g("geb" + n + "name") + " (`" + (st["geb" + n + "racket"] || "–") + "`)\n\n" + g("geb" + n + "beschr"); }).join("\n\n") +
      "\n\n## P3 – Antworten auf die Fragen\n\n" + [0, 1].map(function (n) { return "### Frage " + n + ": " + g("frage" + n) + "\n\n- **Funktion:** " + g("antw" + n + "fn") + "\n- **Gebäude 1:** " + g("antw" + n + "g1") + "\n- **Gebäude 2:** " + g("antw" + n + "g2"); }).join("\n\n") +
      "\n\n## Racket-Programm\n\n```racket\n" + code() + "\n```\n" +
      "\n## Präsentationsplan\n\n| Teil | Wer | Minuten |\n|---|---|---|\n" + st.plan.map(function (r) { return "| " + [r.teil, r.wer, r.min].map(cell).join(" | ") + " |"; }).join("\n") +
      "\n\n## Verständnisfragen\n\n" + alleVF().filter(function (f) { return st.vf[f.id] && st.vf[f.id].antwort; }).map(function (f) { return "**" + f.q + "**" + (st.vf[f.id].ok ? " ✓" : "") + "\n\n" + st.vf[f.id].antwort; }).join("\n\n") + "\n";
    download(fname(".md"), md, "text/markdown");
  });
  document.getElementById("reset").addEventListener("click", function () {
    if (!confirm("Wirklich alles löschen (Fragen, Tabelle, Haken und Racket-Code)? Vorher am besten exportieren.")) return;
    st = {}; defaults(); save(); fillFields(); renderRows(); renderKrit(); renderPlan(); renderVF();
    try { localStorage.removeItem(CODE_KEY); } catch (e) {}
    setCode(VORLAGE);
  });

  fillFields(); renderRows(); renderKrit(); renderPlan(); renderVF();
  document.getElementById("f-gruppe").addEventListener("change", renderPlan);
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
      "<h2>P2 – Zwei Gebäude</h2>" + [1, 2].map(function (n) { return '<div class="q"><h3>Gebäude ' + n + ": " + esc(st["geb" + n + "name"] || "–") + (st["geb" + n + "racket"] ? " <code>" + esc(st["geb" + n + "racket"]) + "</code>" : "") + "</h3><p>" + esc(st["geb" + n + "beschr"]) + "</p></div>"; }).join("") +
      "<h2>P3 – Antworten auf die Fragen</h2>" + [0, 1].map(function (n) { return '<div class="q"><h3>Frage ' + n + ": " + esc(st["frage" + n] || "–") + "</h3><p><strong>Funktion:</strong> " + esc(st["antw" + n + "fn"]) + "</p><p><strong>Gebäude 1:</strong> " + esc(st["antw" + n + "g1"]) + "</p><p><strong>Gebäude 2:</strong> " + esc(st["antw" + n + "g2"]) + "</p></div>"; }).join("") +
      "<h2>Racket-Programm</h2><pre><code class=\"language-racket\">" + farbig(String(d.code || "")) + "</code></pre>" +
      ((st.plan || []).length ? "<h2>Präsentationsplan</h2><table><thead><tr><th>Teil</th><th>Wer</th><th>Minuten</th></tr></thead><tbody>" + st.plan.map(function (r) { return "<tr><td>" + [r.teil, r.wer, r.min].map(esc).join("</td><td>") + "</td></tr>"; }).join("") + "</tbody></table>" : "") +
      vfBericht(st);
  }
  function vfBericht(st) {
    var vf = st.vf || {}, l = (window.__fmVF || []).concat((st.vfEigene || []).map(function (e) { return { id: "e" + e.n, q: e.q }; }));
    l = l.filter(function (f) { return vf[f.id] && vf[f.id].antwort; });
    return l.length ? "<h2>Verständnisfragen</h2>" + l.map(function (f) { return '<div class="q"><h3>' + esc(f.q) + (vf[f.id].ok ? " ✓" : "") + "</h3><p>" + esc(vf[f.id].antwort) + "</p></div>"; }).join("") : "";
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
      if (!/^https?:/.test(url)) { grund += "nur auf der Online-Seite möglich"; return ok(url); }
      if (url.length > 5000) { grund += "zu viel Inhalt für is.gd (" + url.length + " von max. 5000 Zeichen)"; return ok(url); } // Grenze von is.gd
      var cb = "__fmKurz" + Date.now(), sc = document.createElement("script");
      var fertig = function (u) { clearTimeout(t); delete window[cb]; sc.remove(); ok(u); };
      var t = setTimeout(function () { grund += "is.gd antwortet nicht"; fertig(url); }, 8000);
      window[cb] = function (r) {
        if (r && typeof r.shorturl === "string" && /^https:\/\/is\.gd\//.test(r.shorturl)) return fertig(r.shorturl);
        grund += "is.gd: " + (r && r.errormessage || "unbekannte Antwort"); fertig(url);
      };
      sc.onerror = function () { grund += "is.gd nicht erreichbar (Netz, Werbeblocker?)"; fertig(url); };
      sc.src = "https://is.gd/create.php?format=json&callback=" + cb + "&url=" + encodeURIComponent(url);
      document.head.appendChild(sc);
    });
  }
  window.__fmLink.kuerzen = kuerzen;

  // Kurzlink ohne Längengrenze: Projekt als geheimes Gist im GitHub-Konto speichern, Link #g=<id>.
  // Der Token liegt nur im eigenen Browser (localStorage) und braucht nur die Berechtigung „Gists“.
  var TOKEN = "fm-gh-token";
  function gistSpeichern(d) {
    var tok = localStorage.getItem(TOKEN);
    if (!tok) return Promise.reject(new Error("kein Token"));
    return fetch("https://api.github.com/gists", {
      method: "POST", headers: { Authorization: "Bearer " + tok, Accept: "application/vnd.github+json", "Content-Type": "application/json" },
      body: JSON.stringify({ public: false, description: "FM-Projekt " + (d.projekt.thema || ""), files: { "fm-projekt.json": { content: JSON.stringify(d) } } })
    }).then(function (r) {
      if (r.status === 401) throw new Error("GitHub-Token ungültig oder abgelaufen");
      if (!r.ok) throw new Error("GitHub antwortet " + r.status);
      return r.json();
    }).then(function (j) { if (!/^[0-9a-f]+$/.test(j.id || "")) throw new Error("unerwartete Antwort von GitHub"); return j.id; });
  }
  function gistLaden(id) {
    return fetch("https://api.github.com/gists/" + id, { headers: { Accept: "application/vnd.github+json" } }).then(function (r) {
      if (!r.ok) throw new Error(r.status === 403 ? "GitHub-Abrufgrenze erreicht – in einer Stunde nochmal versuchen" : "Projekt nicht gefunden");
      return r.json();
    }).then(function (j) {
      var f = j.files && j.files["fm-projekt.json"];
      if (!f) throw new Error("Projekt nicht gefunden");
      return f.truncated ? fetch(f.raw_url).then(function (r) { return r.json(); }) : JSON.parse(f.content);
    });
  }
  window.__fmLink.gistSpeichern = gistSpeichern;
  document.getElementById("kurz-setup").addEventListener("click", function () {
    var alt = localStorage.getItem(TOKEN);
    var t = prompt((alt ? "Es ist schon ein Token gespeichert. Neuen eintragen (leer lassen = löschen):" : "GitHub-Token für kurze Links eintragen:") +
      "\n\nSo bekommst du ihn: github.com → Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token. " +
      "Bei „Account permissions“ nur „Gists: Read and write“ wählen. Der Token bleibt nur in diesem Browser.", "");
    if (t === null) return;
    t = t.trim();
    if (!t) { localStorage.removeItem(TOKEN); alert("Token gelöscht."); return; }
    if (!/^(github_pat_|ghp_)[A-Za-z0-9_]+$/.test(t)) { alert("Das sieht nicht wie ein GitHub-Token aus (beginnt mit github_pat_ oder ghp_)."); return; }
    localStorage.setItem(TOKEN, t); alert("Gespeichert. „🔗 Link teilen“ erstellt jetzt kurze Links.");
  });

  var btn = document.getElementById("share");
  btn.addEventListener("click", function () {
    btn.textContent = "Link wird erstellt …"; grund = "";
    var basis = location.origin + location.pathname, d = mine();
    gistSpeichern(d).then(function (id) { return basis + "#g=" + id; }, function (e) {
      if (e.message !== "kein Token") grund = e.message + " – ";
      return packen(d).then(function (enc) { return kuerzen(basis + "#v=" + enc); });
    }).then(function (url) {
      var kurz = url.length < 150;
      var done = function () { btn.textContent = kurz ? "Kurzlink kopiert ✓" : "Langer Link kopiert ✓" + (grund ? " – " + grund : "") + (localStorage.getItem(TOKEN) ? "" : " – für kurze Links: ⚙ Kurzlink einrichten"); setTimeout(function () { btn.textContent = "🔗 Link teilen"; }, kurz ? 2200 : 9000); };
      var zeigen = function () { prompt("Link kopieren:", url); btn.textContent = "🔗 Link teilen"; };
      if (navigator.clipboard) navigator.clipboard.writeText(url).then(done, zeigen); else zeigen();
    });
  });

  // Ansicht eines geteilten Links: nur der Bericht, nichts vom eigenen Stand wird verändert.
  window.addEventListener("hashchange", function () { if (/^#[vg]=/.test(location.hash) || document.body.classList.contains("view")) location.reload(); });
  var m = /^#v=([A-Za-z0-9_-]+)/.exec(location.hash), g = /^#g=([0-9a-f]+)/.exec(location.hash);
  if (!m && !g) return;
  document.body.classList.add("view");
  // Erst nach dem Laden der Seite zeichnen: editor.js (Farben) wird nach dieser Datei geladen.
  var geladen = new Promise(function (ok) { if (document.readyState === "complete") ok(); else window.addEventListener("load", ok); });
  Promise.all([m ? entpacken(m[1]) : gistLaden(g[1]), geladen]).then(function (x) { var d = x[0];
    if (!d || typeof d.projekt !== "object") throw new Error();
    rep.innerHTML = '<div class="viewbar"><span>👀 Geteiltes Projekt – nur Ansicht</span><button type="button" class="chip" id="v-pdf">📄 PDF erstellen</button>' +
      '<button type="button" class="chip" id="v-take">✎ In meine Seite übernehmen</button><a class="chip" href="' + location.pathname + '">Zur eigenen Seite</a></div>' + bericht(d);
    document.getElementById("v-pdf").addEventListener("click", function () { drucken(d.projekt.thema); });
    document.getElementById("v-take").addEventListener("click", function () {
      if (!confirm("Das überschreibt deinen eigenen Stand auf dieser Seite (Fragen, Tabelle, Haken, Racket-Code). Fortfahren?")) return;
      try { localStorage.setItem("fm-projekt", JSON.stringify(d.projekt)); localStorage.setItem("fm-projekt-code", String(d.code || "")); } catch (e) { alert("Speichern nicht möglich."); return; }
      location.href = location.pathname;
    });
  }).catch(function (e) {
    var warum = g ? (e && e.message) || "Projekt nicht gefunden" : "Der Link ist unvollständig – wahrscheinlich hat ihn der Messenger abgeschnitten. Lass dir einen Kurzlink schicken.";
    rep.innerHTML = '<p>Das geteilte Projekt lässt sich nicht öffnen: ' + esc(warum) + ' <a href="' + location.pathname + '">Zur eigenen Seite</a></p>';
  });
})();
