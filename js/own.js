/* Saját adatbázis a Műhelyhez: szövegfájlokból (.txt, .csv) vagy .sql fájlból. A tábla neve a fájl neve, a határolót, a kódolást, a fejlécet
   és a típusokat a program felismeri, de minden átállítható. A kész adatbázis a DBS-be kerül (own: 1), és csak ebben a böngészőben tárolódik (adt-own). */
var OWN_MAX = { t: 12, r: 5000, b: 2e6 }, OWN = null;
var OWN_T = [["ai", "számláló"], ["int", "egész szám"], ["dec", "valós szám"], ["str", "szöveg"], ["date", "dátum"], ["time", "idő"], ["datetime", "dátum és idő"], ["bool", "logikai"]];
try { var ow0 = JSON.parse(localStorage.getItem("adt-own")) || {}; Object.keys(ow0).forEach(function (k) { if (!DBS[k] && ow0[k] && ow0[k].t) DBS[k] = ow0[k]; }); } catch (e) {}
function ownStore() {
  var o = {}; Object.keys(DBS).forEach(function (k) { if (DBS[k].own) o[k] = DBS[k]; });
  try { localStorage.setItem("adt-own", JSON.stringify(o)); return true; } catch (e) { return false; }
}
/* névből használható azonosító: betű, szám és aláhúzás */
function ownId(s, alt) { s = String(s).trim().replace(/[^\p{L}\d_]+/gu, "_").replace(/^_+|_+$/g, ""); return (/^\d/.test(s) ? "_" + s : s).slice(0, 40) || alt; }
function ownAttr(s) { return esc(String(s)).replace(/"/g, "&quot;"); }

/* ---- a fájlok beolvasása ---- */
function ownText(buf) {
  try { return new TextDecoder("utf-8", { fatal: true }).decode(buf); } catch (e) { return new TextDecoder("windows-1250").decode(buf); }
}
function ownSplit(txt, sep) {   /* idézőjelek közé zárt értékekkel is */
  var R = [], r = [], v = "", q = false, i = 0, c;
  for (; i < txt.length; i++) {
    c = txt[i];
    if (q) { if (c === '"') { if (txt[i + 1] === '"') { v += c; i++; } else q = false; } else v += c; }
    else if (c === '"' && !v) q = true;
    else if (c === sep) { r.push(v); v = ""; }
    else if (c === "\n") { r.push(v); R.push(r); r = []; v = ""; }
    else v += c;
  }
  if (v || r.length) { r.push(v); R.push(r); }
  return R.filter(function (x) { return x.length > 1 || x[0].trim(); });
}
function ownVal(v, t, sql) {   /* a tárolt érték; undefined, ha nem ilyen típusú */
  if (v === null || v === undefined) return null;
  if (typeof v === "number") v = String(v);
  if (!sql) v = v.trim();
  if (v === "") return sql && t === "str" ? "" : null;
  var d;
  switch (t) {
    case "int": return /^[-+]?\d{1,15}$/.test(v) ? +v : undefined;
    case "dec": v = v.replace(",", "."); return /^[-+]?\d+(\.\d+)?$/.test(v) ? +v : undefined;
    case "bool": return /^(igaz|true|igen|yes|-1|1)$/i.test(v) ? 1 : /^(hamis|false|nem|no|0)$/i.test(v) ? 0 : undefined;
    case "time": return /^\d{1,2}:\d\d(:\d\d)?$/.test(v) && SQL.normTime(v) || undefined;
    case "date": case "datetime":
      if (!/^\d{4}[-. \/]+\d{1,2}[-. \/]+\d{1,2}\.?([ T]+\d{1,2}:\d\d(:\d\d)?)?$/.test(v) || !(d = SQL.normDT(v.replace(/^(\d{4})\D+(\d{1,2})\D+(\d{1,2})\.?/, "$1-$2-$3").replace("T", " ")))) return undefined;
      return t === "datetime" ? d : / 00:00:00$/.test(d) ? d.slice(0, 10) : undefined;
  }
  return v;
}
function ownGuess(L) {
  L = L.filter(function (v) { return v != null && String(v).trim() !== ""; });
  if (!L.length || L.some(function (v) { return /^0\d/.test(v) && !/[:.,]/.test(v); })) return "str";   /* 06301234567: a kezdő nulla miatt szöveg */
  var is = function (t) { return L.every(function (v) { return ownVal(v, t) !== undefined; }); };
  if (L.every(function (v) { return /^(igaz|hamis|true|false)$/i.test(v); }) || L.every(function (v) { return v === "-1" || v === "0"; }) && L.indexOf("-1") >= 0) return "bool";
  return ["int", "dec", "date", "time", "datetime"].filter(is)[0] || "str";
}
/* egy szövegfájlból táblaleírás: { n: név, txt, sep, hdr, rows, cols: [{ n, t, pk, ref }] } */
function ownTable(name, txt) {
  var l1 = txt.split("\n")[0], sep = ["\t", ";", ",", "|"].map(function (s) { return [l1.split(s).length, s]; }).sort(function (a, b) { return b[0] - a[0]; })[0][1], T = { n: ownId(name.replace(/\.[^.]*$/, ""), "tabla"), txt: txt, sep: sep, hdr: true };
  var R = ownSplit(txt, sep), h = R[0] || [];
  T.hdr = h.every(function (v) { return v.trim() && ownGuess([v]) === "str" && v.length < 41; }) && new Set(h).size === h.length;
  ownCols(T); return T;
}
function ownCols(T) {
  var A = (T.cols || []).map(function (c, j) { return c.add ? [c, T.rows.map(function (r) { return r[j]; }), j] : null; }).filter(Boolean);   /* a hozzáadott mezők megmaradnak, ha a határoló vagy a fejléc változik */
  var R = ownSplit(T.txt, T.sep), h = T.hdr ? R.shift() || [] : [], n = Math.max.apply(null, [h.length].concat(R.slice(0, 50).map(function (r) { return r.length; }))), S = {};
  T.rows = R; T.cols = [];
  for (var i = 0; i < n; i++) {
    var nm = ownId(h[i] || "", "mezo" + (i + 1)); while (S[nm.toLowerCase()]) nm += "_2"; S[nm.toLowerCase()] = 1;
    T.cols.push({ n: nm, t: ownGuess(R.map(function (r) { return r[i]; })), pk: false, ref: "" });
  }
  /* kulcsjelölt: az első mező, ha egyedi, és a neve is arra utal, vagy szám */
  var k = T.cols.findIndex(function (c, i) { return (/^(id|az|azon|azonosito|kod|.*(id|az|azon|kod))$/i.test(c.n) || i === 0 && c.t === "int") && ownUniq(T, [i]); });
  if (k === 0 || k > 0 && /^(id|az|azon|azonosito)$/i.test(T.cols[k].n)) T.cols[k].pk = !A.some(function (a) { return a[0].pk; });
  A.forEach(function (a) { a[0].n = ownNew(T, a[0].n); ownPut(T, a[0], a[2] ? T.cols.length : 0, a[1]); });
}
/* még nem foglalt mezőnév */
function ownNew(T, n) { var k = n, i = 2, has = function (x) { return T.cols.some(function (c) { return c.n.toLowerCase() === x.toLowerCase(); }); }; while (has(k)) k = n + "_" + i++; return k; }
/* új mező a táblába a j. helyre; a számláló 1-től sorszámoz, a többi üres */
function ownPut(T, c, j, V) {
  var w = T.cols.length;
  T.cols.splice(j, 0, c);
  T.rows = T.rows.map(function (r, i) { r = r.slice(0, w); while (r.length < w) r.push(null); r.splice(j, 0, c.ai ? i + 1 : V && V[i] !== undefined ? V[i] : null); return r; });
}
/* a tábla kulcsa megváltozott: a rá mutató kapcsolat csak akkor marad, ha még mindig az egyetlen kulcsmezőre mutat */
function ownKeyed(T) {
  var K = T.cols.filter(function (y) { return y.pk; });
  OWN.T.forEach(function (Z) { Z.cols.forEach(function (x) { if (x.ref.split(".")[0] === T.n && !(K.length === 1 && T.n + "." + K[0].n === x.ref)) x.ref = ""; }); });
}
function ownAdd(i, ai) {
  var T = OWN.T[i], c;
  if (ai) { T.cols.forEach(function (x) { x.pk = false; }); c = { n: ownNew(T, "id"), t: "int", ai: true, pk: true, ref: "", add: 1 }; ownPut(T, c, 0); ownKeyed(T); ownRefs(); }
  else { c = { n: ownNew(T, "uj_mezo"), t: "str", pk: false, ref: "", add: 1 }; ownPut(T, c, T.cols.length); }
  ownDraw();
  var x = document.querySelectorAll("#ow .owt")[i].querySelectorAll("td input:not([type])")[ai ? 0 : T.cols.length - 1]; x.focus(); x.select();
}
function ownCut(i, j) {
  var T = OWN.T[i], c = T.cols[j];
  if (!c.add && !confirm("Elhagyod a(z) " + c.n + " mezőt az adataival együtt?")) return;
  T.cols.splice(j, 1); T.rows = T.rows.map(function (r) { r = r.slice(); r.splice(j, 1); return r; });
  ownKeyed(T); ownDraw();
}
function ownUniq(T, I) { var S = new Set(); return T.rows.every(function (r) { var k = JSON.stringify(I.map(function (i) { return r[i] == null ? "" : r[i]; })); if (I.some(function (i) { return r[i] == null || r[i] === ""; }) || S.has(k)) return false; S.add(k); return true; }); }
/* kapcsolatjelölt: a mező neve a másik tábla nevéből és a kulcsából áll (diakid, diak_id), vagy azonos a kulcs nevével */
function ownRefs() {
  OWN.T.forEach(function (T) { T.cols.forEach(function (c) {
    if (c.ref || c.t === "bool") return;
    OWN.T.forEach(function (Z) {
      var K = Z.cols.filter(function (x) { return x.pk; }), a = c.n.toLowerCase().replace(/_/g, ""), z = Z.n.toLowerCase().replace(/_/g, ""), k;
      if (Z === T || K.length !== 1 || (k = K[0]).t !== c.t || c.pk && T.cols.filter(function (x) { return x.pk; }).length === 1) return;
      if (a === z + k.n.toLowerCase() || a === z + "id" || a === z + "az" || a === z + "azon" || a === k.n.toLowerCase() && a !== "id" && a !== "nev") c.ref = Z.n + "." + k.n;
    });
  }); });
}
/* .sql szöveg utasításokra bontva (az idézőjelek és a megjegyzések figyelembevételével) */
function ownStmts(t) {
  var L = [], a = "", m, re = /'(?:[^'\\]|\\[\s\S]|'')*'|"(?:[^"\\]|\\[\s\S]|"")*"|`[^`]*`|\/\*[\s\S]*?\*\/|--(?=\s)[^\n]*|#[^\n]*|;|[^'"`\/\-#;]+|[\s\S]/g;
  while ((m = re.exec(t))) { if (m[0] === ";") { L.push(a); a = ""; } else if (!/^(\/\*|--(\s|$)|#)/.test(m[0])) a += m[0]; }
  return L.concat(a).map(function (x) { return x.trim(); }).filter(Boolean);
}
/* .sql fájl: a saját motor lefuttatja, és a létrejött táblákat vesszük át. A mentésekben szokásos kiszolgáló-beállításokat kihagyjuk.
   A mentések kikapcsolt kulcsellenőrzéssel futnak, ezért ami egy későbbi táblára vár, azt a végén újrapróbáljuk. */
function ownSql(txt) {
  var S = SQL.open([SQL.make({ n: "sajat", t: {} })]), er, n, Q = ownStmts(txt).filter(function (q) { return !/^(SET|START|BEGIN|COMMIT|LOCK|UNLOCK|DELIMITER)\b/i.test(q); }).map(function (q) {
    if (!/^ALTER/i.test(q)) return q;
    q = q.replace(/,?\s*AUTO_INCREMENT\s*=\s*\d+/gi, "").replace(/(^ALTER\s+TABLE\s+\S+|,)\s*ADD\s+(?:UNIQUE\s+)?(?:KEY|INDEX)\s+[^(]*\([^)]*\)/gi, function (_, a) { return a === "," ? "" : a; }).replace(/^(ALTER\s+TABLE\s+\S+)\s*,/i, "$1 ");
    return /^ALTER\s+TABLE\s+\S+\s*$/i.test(q) ? "" : q;
  }).filter(Boolean);
  do {
    n = Q.length; er = null;
    Q = Q.filter(function (q) { try { S.run(q + ";"); return false; } catch (e) { if (!(e instanceof SQL.SqlError)) throw e; er = er || e; return true; } });
  } while (Q.length && Q.length < n);
  if (Q.length) { er.src = Q[0]; throw er; }
  var L = []; S.srv.forEach(function (d) { if (d.tables.size) L.push(d); });
  if (!L.length) throw new SQL.SqlError(0, "no tables", "A fájl nem hozott létre táblát.", -1);
  var d = L.pop(), o = { n: d.name, T: [] };
  d.tables.forEach(function (t) {
    o.T.push({ n: ownId(t.name, "tabla"), sql: true, rows: t.rows.map(function (r) { return r.slice(); }), cols: t.cols.map(function (c) { var f = t.fks.filter(function (x) { return x.c.length === 1 && x.c[0].toLowerCase() === c.n.toLowerCase(); })[0]; return { n: ownId(c.n, "mezo"), t: c.t, ai: c.ai, len: c.len, pk: t.pk.indexOf(c.n) >= 0, ref: f ? ownId(f.rt) + "." + ownId(f.rc[0]) : "" }; }) });
  });
  return o;
}

/* ---- a felület ---- */
function ownBar(d) {
  return '<div class="dbts owb"><button type="button" class="tbt" onclick="ownDb()">📥 Saját adatbázis betöltése</button>' + (d && DBS[d] && DBS[d].own ? '<button type="button" class="tbt" onclick="ownDb(\'' + d + '\')">✏️ Módosítás</button><button type="button" class="tbt" onclick="ownDel(\'' + d + '\')">🗑️ Törlés</button>' : "") + "</div>";
}
function ownDb(d) {
  OWN = { n: d || "", old: d || "", T: [] };
  if (d) Object.keys(DBS[d].t).forEach(function (n) { var t = DBS[d].t[n]; OWN.T.push({ n: n, sql: true, rows: t.r, cols: t.c.map(function (s) { var c = dbCol(s); return { n: c.n, t: c.t, ai: c.ai, len: c.len, pk: c.pk, ref: c.ref || "" }; }) }); });
  scrollTo(0, 0);
  setV(pgCard("", "📥 Saját adatbázis", "muhely()", "Műhely") + '<div class="tx"><p>Tölts be egy vagy több <b>szövegfájlt</b> (<code>.txt</code>, <code>.csv</code>): minden fájlból egy tábla lesz. A mezőket tabulátor, pontosvessző vagy vessző is elválaszthatja. Kész <code>.sql</code> fájlt is megnyithatsz, például egy érettségi feladatét. Ha egy táblából hiányzik a kulcs, adj hozzá számláló mezőt! Az adatbázist utána az Access műhelyben és az SQL-szerkesztőben is használhatod.</p><p class="mut"><small>🔒 A fájlok nem hagyják el a gépedet: az adatbázist csak ez a böngésző tárolja. Legfeljebb ' + OWN_MAX.t + " tábla, táblánként " + OWN_MAX.r + ' rekord.</small></p></div><div class="rb"><label class="btn fl">📎 Fájlok kiválasztása<input id="owf" type="file" multiple accept=".txt,.csv,.tsv,.sql,text/plain,text/csv" onchange="ownFiles(this.files);this.value=\'\'" class="sr"></label></div><p class="fb" id="owe" role="alert"></p><div id="ow"></div></div>', "nar wide");
  ownDraw();
}
function ownFiles(F) {
  var e = $("owe"), M = []; e.innerHTML = "";
  return Promise.all([].map.call(F, function (f) {
    if (f.size > OWN_MAX.b) { M.push("<code>" + esc(f.name) + "</code>: túl nagy fájl (legfeljebb 2 MB)."); return null; }
    return f.arrayBuffer().then(function (b) { return [f.name, ownText(b).replace(/\r\n?/g, "\n")]; });
  })).then(function (L) {
    L.filter(Boolean).forEach(function (x) {
      try {
        if (!x[1].trim()) { M.push("<code>" + esc(x[0]) + "</code>: üres fájl."); return; }
        var N, sq = /\.sql$/i.test(x[0]);
        if (sq) { N = ownSql(x[1]); if (!OWN.n && N.n !== "sajat") OWN.n = ownId(N.n, ""); N = N.T; } else N = [ownTable(x[0], x[1])];
        N.forEach(function (T) { OWN.T = OWN.T.filter(function (o) { return o.n.toLowerCase() !== T.n.toLowerCase(); }); OWN.T.push(T); });
        if (!sq) ownRefs();
      } catch (er) { if (!(er instanceof SQL.SqlError)) throw er; M.push("<code>" + esc(x[0]) + "</code>: a fájl egyik utasítását nem tudom lefuttatni" + (er.src ? " (<code>" + esc(er.src.slice(0, 60)) + "…</code>)" : "") + ". " + (er.hu || esc(er.message))); }
    });
    if (!$("owe")) return;
    $("owe").innerHTML = M.join("<br>"); ownDraw();
  });
}
function ownDraw() {
  var b = $("ow"); if (!b) return;
  if (!OWN.T.length) { b.innerHTML = ""; return; }
  var keys = []; OWN.T.forEach(function (T) { var K = T.cols.filter(function (c) { return c.pk; }); if (K.length === 1) keys.push(T.n + "." + K[0].n); });
  var opt = function (L, cur) { return L.map(function (x) { return '<option value="' + ownAttr(x[0]) + '"' + (x[0] === cur ? " selected" : "") + ">" + esc(x[1]) + "</option>"; }).join(""); };
  b.innerHTML = '<label class="rl" for="own">Az adatbázis neve</label><input id="own" class="o" maxlength="40" autocomplete="off" spellcheck="false" placeholder="például iskola" value="' + ownAttr(OWN.n) + '" oninput="OWN.n=this.value">' + OWN.T.map(function (T, i) {
    var at = function (j, k) { return ' onchange="ownSet(' + i + "," + j + ",'" + k + '\',this)"'; };
    return '<section class="owt"><div class="shrow"><label>Tábla <input class="o" maxlength="40" spellcheck="false" value="' + ownAttr(T.n) + '"' + at(-1, "n") + "></label>" +
      (T.sql ? "" : '<label>Határoló <select class="o"' + at(-1, "sep") + ">" + opt([["\t", "tabulátor"], [";", "pontosvessző"], [",", "vessző"], ["|", "függőleges vonal"]], T.sep) + '</select></label><label class="owc"><input type="checkbox"' + (T.hdr ? " checked" : "") + at(-1, "hdr") + "> Az első sor a mezőneveket tartalmazza</label>") +
      '<button type="button" class="tbt" onclick="OWN.T.splice(' + i + ',1);ownDraw()" aria-label="A(z) ' + ownAttr(T.n) + ' tábla elhagyása">✕ Elhagyom</button></div><div class="rtw"><table class="rt"><thead><tr><th scope="col">Kulcs</th><th scope="col">Mező</th><th scope="col">Típus</th><th scope="col">Kapcsolat (idegen kulcs)</th><th scope="col">Az első értékek</th><th scope="col"><span class="sr">Mező elhagyása</span></th></tr></thead><tbody>' +
      T.cols.map(function (c, j) {
        var lab = ' aria-label="' + ownAttr(T.n + "." + c.n);
        return '<tr><td class="ce"><input type="checkbox"' + (c.pk ? " checked" : "") + at(j, "pk") + lab + ': elsődleges kulcs"></td><td><input class="o" maxlength="40" spellcheck="false" value="' + ownAttr(c.n) + '"' + at(j, "n") + lab + ': a mező neve"></td><td><select class="o"' + at(j, "t") + lab + ': típus">' + opt(OWN_T, c.ai ? "ai" : c.t) + '</select></td><td><select class="o"' + at(j, "ref") + lab + ': kapcsolat">' + opt([["", "–"]].concat(keys.filter(function (k) { return k.split(".")[0] !== T.n; }).map(function (k) { return [k, "→ " + k]; })), c.ref) + "</select></td><td>" + esc(T.rows.slice(0, 3).map(function (r) { return r[j] == null || r[j] === "" ? "(üres)" : String(r[j]).slice(0, 24); }).join(" · ")) + "</td><td>" + (T.cols.length > 1 ? '<button type="button" class="tbt owx" onclick="ownCut(' + i + "," + j + ')" title="Mező elhagyása"' + lab + ': mező elhagyása">🗑️</button>' : "") + "</td></tr>";
      }).join("") + '</tbody></table></div><div class="owf">' + (T.cols.some(function (c) { return c.ai; }) ? "" : '<button type="button" class="tbt" onclick="ownAdd(' + i + ',1)">🔑 Számláló kulcs hozzáadása</button>') + '<button type="button" class="tbt" onclick="ownAdd(' + i + ',0)">➕ Új mező</button></div><p class="rtn">' + T.rows.length + " rekord</p></section>";
  }).join("") + '<div class="rb"><button type="button" class="btn" onclick="ownSave()">✔ Kész, megnyitom a Műhelyben</button></div><div id="owm" role="alert"></div>';
}
function ownSet(i, j, k, el) {
  var T = OWN.T[i], v = el.type === "checkbox" ? el.checked : el.value, old, c;
  if (k === "n") {
    v = ownId(v, j < 0 ? "tabla" : "mezo" + (j + 1)); old = j < 0 ? T.n + "." : T.n + "." + T.cols[j].n;
    if (j < 0) T.n = v; else T.cols[j].n = v;
    OWN.T.forEach(function (Z) { Z.cols.forEach(function (x) { if (j < 0 ? x.ref.indexOf(old) === 0 : x.ref === old) x.ref = j < 0 ? v + "." + x.ref.slice(old.length) : T.n + "." + v; }); });
  } else if (j < 0) { T[k] = v; ownCols(T); ownRefs(); }
  else { c = T.cols[j]; 
    if (k === "t") ownType(T, j, v); else c[k] = v;
    if (k === "pk") { ownKeyed(T); if (v) ownRefs(); }
  }
  ownDraw();
}
/* típusváltás; a hozzáadott mező számlálóként sorszámokat kap, más típusként kiürül */
function ownType(T, j, v) {
  var c = T.cols[j], ai = v === "ai", was = !!c.ai;
  c.t = ai ? "int" : v; c.ai = ai;
  if (c.add && ai !== was) T.rows = T.rows.map(function (r, i) { r = r.slice(); r[j] = ai ? i + 1 : null; return r; });
  if (ai) { c.ref = ""; if (!T.cols.some(function (x) { return x.pk; })) { c.pk = true; ownRefs(); } }
}
/* a beállítások ellenőrzése és az adatbázis összerakása: { D } vagy { m: [hibák] } */
function ownBuild() {
  var m = [], n = ownId(OWN.n, ""), D = { n: n, c: OWN.n.trim(), d: "Saját adatbázis, szövegfájlból betöltve.", own: 1, t: {} }, S = {};
  if (!n) m.push("Adj nevet az adatbázisnak!"); else if (DBS[n] && n !== OWN.old) m.push("Már van <code>" + n + "</code> nevű adatbázis, válassz más nevet!");
  if (OWN.T.length > OWN_MAX.t) m.push("Legfeljebb " + OWN_MAX.t + " tábla lehet.");
  OWN.T.forEach(function (T) {
    var F = {}, q = "<code>" + esc(T.n) + "</code>: ", K = [];
    if (S[T.n.toLowerCase()]) m.push(q + "két tábla neve egyforma."); S[T.n.toLowerCase()] = T;
    if (T.rows.length > OWN_MAX.r) m.push(q + "túl sok a rekord (" + T.rows.length + ").");
    T.V = T.rows.map(function () { return []; });
    T.cols.forEach(function (c, j) {
      if (F[c.n.toLowerCase()]) m.push(q + "két mező neve egyforma (<code>" + esc(c.n) + "</code>)."); F[c.n.toLowerCase()] = 1; if (c.pk) K.push(j);
      var b = []; T.rows.forEach(function (r, i) { var v = ownVal(r[j], c.t, T.sql); if (v === undefined) { b.push(r[j]); v = null; } T.V[i][j] = v; });
      if (b.length) m.push(q + "a(z) <code>" + esc(c.n) + "</code> mezőben " + b.length + " érték nem „" + OWN_T.filter(function (x) { return x[0] === c.t; })[0][1] + "” típusú, például <code>" + esc(String(b[0]).slice(0, 40)) + "</code>.");
    });
    if (K.length && !ownUniq({ rows: T.V }, K)) m.push(q + "a kulcsnak kijelölt mező értéke ismétlődik vagy üres. Az elsődleges kulcs minden rekordban más.");
    var A = T.cols.filter(function (c) { return c.ai; });
    if (A.length > 1) m.push(q + "egy táblában csak egy számláló mező lehet.");
    else if (A.length && (K.length !== 1 || !A[0].pk)) m.push(q + "a számláló mezőt (<code>" + esc(A[0].n) + "</code>) jelöld be kulcsnak, egyedüliként!");
    T.K = K;
  });
  if (!m.length) OWN.T.forEach(function (T) { T.cols.forEach(function (c, j) {
    if (!c.ref) return;
    var q = "<code>" + esc(T.n + "." + c.n) + "</code> → <code>" + esc(c.ref) + "</code>: ", Z = S[c.ref.split(".")[0].toLowerCase()], z = Z ? Z.cols.findIndex(function (x) { return x.n === c.ref.split(".")[1]; }) : -1;
    if (z < 0) { m.push(q + "nincs ilyen mező."); return; }
    if (Z.cols[z].t !== c.t) { m.push(q + "a két mező típusa különbözik."); return; }
    var H = new Set(Z.V.map(function (r) { return r[z]; })), w = T.V.filter(function (r) { return r[j] !== null && !H.has(r[j]); });
    if (w.length) m.push(q + "a kapcsolat nem hozható létre, mert " + w.length + " értéknek nincs párja, például <code>" + esc(String(w[0][j])) + "</code>. Hagyd el a kapcsolatot, vagy javítsd a fájlt!");
  }); });
  if (m.length) return { m: m };
  OWN.T.forEach(function (T) {
    D.t[T.n] = { c: T.cols.map(function (c, j) { var L = c.t === "str" ? Math.max(c.len || 0, 50, T.V.reduce(function (a, r) { return Math.max(a, (r[j] || "").length); }, 0)) : 0; return c.n + " " + c.t + (c.pk ? "" : "?") + (L ? " " + L : "") + (c.pk ? " pk" : "") + (c.ai ? " ai" : "") + (c.ref ? " >" + c.ref : ""); }), i: T.cols.map(function (c) { return c.ref ? "a(z) " + c.ref + " mezőre hivatkozik" : c.pk ? "elsődleges kulcs" : c.n; }), r: T.V };
  });
  return { D: D };
}
function ownSave() {
  var b = ownBuild();
  if (b.m) { $("owm").innerHTML = '<div class="bdm"><b>Ezt még javítani kell:</b><ul>' + b.m.map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</ul></div>"; return; }
  if (OWN.old) ownForget(OWN.old);
  DBS[b.D.n] = b.D; OWN = null;
  toast(ownStore() ? "Elkészült: " + b.D.c : "Ez az adatbázis túl nagy a tároláshoz, ezért csak az oldal bezárásáig marad meg.");
  MUH.ws = MUH.play = null;
  if (MUH.t === "play") play(b.D.n); else ws(b.D.n);
}
function ownForget(d) { delete DBS[d]; if (QSV[d]) { delete QSV[d]; try { localStorage.setItem("adt-qs", JSON.stringify(QSV)); } catch (e) {} } }
function ownDel(d) {
  if (!confirm("Biztosan törlöd a(z) " + DBS[d].c + " adatbázist és a hozzá mentett lekérdezéseket?")) return;
  ownForget(d); ownStore(); MUH.ws = MUH.play = null; toast("Törölve."); muhOpen(MUH.t);
}
