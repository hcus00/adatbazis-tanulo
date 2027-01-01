/* Végigkattintja az oldalt egy valódi böngészőben: minden téma minden feladatát megoldja a mintamegoldással, és minden aloldalt megnyit.
   Használat: node tests/oldal.js [access|sql|resz|mobil]   (rész nélkül mindet)
    (kell hozzá a playwright csomag és egy Chromium) */
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path");
const R = path.join(__dirname, ".."), TY = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webmanifest": "application/manifest+json", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2" };
let bad = 0; const fail = (m) => { bad++; console.log("✘ " + m); };
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(R, decodeURIComponent(q.url.split(/[?#]/)[0]).replace(/\/$/, "/index.html")); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { "Content-Type": TY[path.extname(f)] || "text/plain" }); r.end(e ? "" : d); }); }).listen(0);
  const U = "http://localhost:" + srv.address().port + "/", b = await chromium.launch(), c = await b.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: "block" }), p = await c.newPage(), W = process.argv[2], on = (x) => !W || W === x; p.setDefaultTimeout(5000);
  let at = ""; p.on("pageerror", (e) => fail(at + ": " + e.message + " " + (e.stack || "").split("\n")[1])); p.on("console", (m) => { if (m.type() === "error") fail(at + ": konzol: " + m.text()); });
  await p.goto(U); await p.waitForTimeout(300);
  const N = await p.evaluate(() => [1, 2].map((y) => topics(y).length));
  /* egy feladat megoldása a felületen, a mintamegoldással */
  const SOLVE = `window.SOLVE = (q, P, j, box) => {
          if (q.k === "racs" || q.k === "sql") { const r = box.querySelector(".rn"), E = editors[r.id]; if (q.k === "racs") { E.g = QBE.parse(q.m, E.D); qbDraw(r.id); qbView(r.id, "ds"); qbView(r.id, "sql"); qbView(r.id, "d"); qbCheck(r.id); } else { r.querySelector("textarea").value = q.m; sqRun(r.id); sqCheck(r.id); } }
          else if (q.k === "kapcsolat") { const r = box.querySelector(".rn"), E = editors[r.id]; E.fk.forEach((f) => { qbLink(r.id, f.b, f.bf, f.a, f.af); document.querySelector("#qbm .btn").click(); }); qbCheck(r.id); }
          else if (q.k === "tabla") { const r = box.querySelector(".rn"); q.sol.forEach((s, i) => { const x = r.querySelectorAll("select")[i]; x.value = s[1][0]; x.onchange(); if (s[2]) r.querySelectorAll("input")[i].click(); }); tdCheck(r.id); }
          else if (q.k === "import") { const r = box.querySelector(".rn"), I = q.imp, set = (n, v) => r.querySelector('input[name="' + r.id + n + '"][value="' + v + '"]').click(); set("sep", I.sep); set("enc", I.enc); const h = () => r.querySelector("[role=switch]"); if (h().checked !== I.hdr) h().click(); I.types.forEach((t, i) => { const x = r.querySelectorAll("thead select")[i]; x.value = t; x.onchange(); }); const k = [...r.querySelectorAll("select")].pop(); k.value = String(I.key); k.onchange(); imCheck(r.id); }
          else if (q.pz) { const o = $("pz_" + elemId(P, j)), L = [...o.children]; q.pz.forEach((s) => { const k = L.findIndex((x) => x && x.querySelector(".pl").textContent === s); o.append(L[k]); L[k] = null; }); box.querySelector(".chk").click(); }
          else if (q.tr) { box.querySelectorAll("input.tc").forEach((x) => { const v = q.tr.rows[+x.dataset.r][+x.dataset.c]; x.value = v === "NULL" || v === "" ? "-" : v; }); box.querySelector(".chk").click(); }
          else if (q.o) box.querySelector('.o[data-i="' + q.a + '"]').click();
          else { $("in_" + elemId(P, j)).value = q.i[0]; box.querySelector(".chk").click(); }
  };`;
  await p.evaluate(SOLVE);
  /* látható szövegben maradt jelölés: <címke>, **, ` */
  const RAW = () => { const v = document.querySelector("#v").cloneNode(true); v.querySelectorAll("code,pre,.pl,script,textarea,.qst,.sqe").forEach((x) => x.remove()); return (v.textContent.match(/.{0,20}(<\/?[a-z]+[^>]*>|\*\*|`|&[a-z]+;).{0,20}/g) || []); };
  /* emoji nem maradhat a lapon (szövegben, listában, CSS-ben): mindet SVG-ikonnak kell felváltania, lásd tools/icons_gen.py */
  const EMOJI = () => { const E = /(?![©®™])(?:\p{Emoji_Presentation}|\p{Extended_Pictographic})/u, o = new Set(), w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let t; while ((t = w.nextNode())) if (E.test(t.data) && !t.parentNode.closest("script,style")) o.add(t.parentNode.tagName + "." + t.parentNode.className + ": " + t.data.trim().slice(0, 50)); document.querySelectorAll("body *").forEach((x) => ["::before", "::after"].forEach((s) => { const c = getComputedStyle(x, s).content; if (E.test(c)) o.add(x.tagName + s + " " + c); })); return [...o]; };
  const emo = async () => (await p.evaluate(EMOJI)).forEach((x) => fail(at + ": emoji: " + x));
  let n = 0;
  for (const y of [1, 2].filter((y) => on(["access", "sql"][y - 1]))) for (let i = 0; i < N[y - 1]; i++) {
    at = (y === 1 ? "access " : "sql ") + (i + 1);
    await p.evaluate(([y, i]) => openL(y, i), [y, i]);
    const res = await p.evaluate(([y, i]) => {
      const P = y + "-" + i, T = TOPICS[P], out = [];
      T.t.forEach((q, j) => {
        const f = $("f_" + elemId(P, j)); if (!f) { out.push("nincs a lapon: " + q.q); return; }
        const box = f.parentNode;
        try {
          SOLVE(q, P, j, box);
        } catch (e) { out.push(e.message + " @ " + q.q); }
        if (!solved(P, j)) out.push("nem fogadta el: " + q.q + " → " + box.innerText.slice(-200));
      });
      return out;
    }, [y, i]);
    n += await p.evaluate(([y, i]) => TOPICS[y + "-" + i].t.length, [y, i]);
    res.filter((x) => typeof x === "string").forEach((x) => fail(at + ": " + x));
    res.filter((x) => typeof x !== "string").forEach((x) => console.log(at, x.slice(1).join(" ")));
    (await p.evaluate(RAW)).forEach((x) => fail(at + ": nyers jelölés: " + x));
    await emo();
    const ov = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (ov > 0) fail(at + ": vízszintesen túllóg " + ov + " képponttal");
  }
  if (on("resz")) {
  /* a rács igazi egérrel: tábla hozzáadása, mező húzása a rácsba, feltétel beírása, futtatás */
  at = "rács egérrel"; await p.evaluate(() => { localStorage.clear(); }); await p.goto(U); await p.waitForTimeout(300); await p.evaluate(SOLVE); await p.evaluate(() => ws("konyvtar"));
  const B = (t) => p.locator(".qb button", { hasText: t }).first();
  await B("Tábla").click(); for (const t of ["diak", "kolcsonzes"]) await p.locator("#qbm button", { hasText: new RegExp("^" + t + "$") }).click(); await p.locator("#qbm button", { hasText: "Kész" }).click();
  if (await p.locator(".qbl path").count() < 1) fail("nem lett automatikus illesztés");
  const drag = async (a, z) => { const x = await a.boundingBox(), y = await z.boundingBox(); await p.mouse.move(x.x + 20, x.y + 8); await p.mouse.down(); await p.mouse.move(x.x + 40, x.y + 30, { steps: 4 }); await p.mouse.move(y.x + 20, y.y + 8, { steps: 8 }); await p.mouse.up(); };
  await p.locator(".qbg").scrollIntoViewIfNeeded();
  await drag(p.locator('.qbk[data-a="diak"] li[data-f="nev"]'), p.locator('.qbg td[data-c="0"]').nth(1));
  await p.locator('.qbk[data-a="kolcsonzes"] li[data-f="kivitel"]').dblclick();
  await p.locator('.qbg [data-p="c"][data-c="1"][data-r="0"], .qbg [data-p="crit"][data-c="1"][data-r="0"]').first().fill("Is Not Null"); await p.keyboard.press("Tab"); await p.waitForTimeout(100);
  const sql = await p.locator(".qbs").innerText(); if (!/SELECT diak.nev, kolcsonzes.kivitel[\s\S]*INNER JOIN[\s\S]*IS NOT NULL/i.test(sql)) fail("a rács SQL-je: " + sql);
  await B("Futtatás").click(); if (!(await p.locator(".qb .rout2 td").count())) fail("nincs eredmény");

  /* a Műhely fülei: váltáskor egyik munka sem vész el; a kapcsolatok vonala kirajzolódik */
  at = "műhely"; await p.evaluate(() => { const d = document.querySelector("#v .qb"), g = editors[d.id].g; home(); MUH.ws = { d: "konyvtar", g: g }; [...document.querySelectorAll(".tools .btn")].find((b) => /Műhely/.test(b.textContent)).click(); }); if (!await p.locator("#v .qb").count()) fail("a Műhely menüpont nem az Access műhelyt nyitja"); await p.evaluate(() => { muhTab("play"); }); await p.locator(".sqe textarea").fill("SELECT 42;"); await p.locator("#v .tabs button", { hasText: "Access" }).click();
  if (await p.locator('.qbg input[data-p="crit"]').nth(1).inputValue() !== "Is Not Null") fail("a rács elveszett fülváltáskor");
  await p.locator("#v .tabs button", { hasText: "SQL" }).click(); if (await p.locator(".sqe textarea").inputValue() !== "SELECT 42;") fail("az SQL-kód elveszett fülváltáskor");
  await p.locator(".dbx summary").first().click(); await p.waitForTimeout(200); if (await p.locator(".sch .ln").count() !== 2) fail("a kapcsolatok vonala hiányzik");

  /* adatlap: a mezőnév melletti nyíl menüje */
  at = "adatlap szűrő"; await p.evaluate(() => { openL(1, 3); }); const T = p.locator(".ds").first(), rec = () => T.locator(".rtn").innerText(), F = await p.evaluate(() => { const C = DBS.mozi.t.film; const k = (n) => C.c.findIndex((x) => x.startsWith(n + " ")); return { all: C.r.length, vig: C.r.filter((x) => x[k("mufaj")] === "vígjáték").length, both: C.r.filter((x) => x[k("mufaj")] === "vígjáték" && x[k("perc")] > 100).length }; });
  const nyil = (n) => T.locator(".dsa[aria-label^='" + n + ":']");
  await nyil("mufaj").click(); await p.locator("#dsma").uncheck(); await p.locator('#dsm .dsc[value="vígjáték"]').check(); await p.locator("#dsm .btn", { hasText: "OK" }).click(); if (!(await rec()).includes("Rekord: " + F.vig + " /")) fail("értéklista: " + await rec());
  await nyil("perc").click(); await p.locator("#dsmo").selectOption(">"); await p.locator("#dsmv").fill("100"); await p.keyboard.press("Enter"); if (!(await rec()).includes("Rekord: " + F.both + " /")) fail("feltétel: " + await rec());
  await T.locator(".dst").click(); if (!(await rec()).includes("Rekord: " + F.all + " /")) fail("szűrő ki: " + await rec());
  await nyil("perc").click(); await p.keyboard.press("Escape"); if (await p.locator("#dsm").count()) fail("Escape nem zárja a menüt");

  /* minden érettségi feladatsor beadása a mintamegoldással: teljes pontszám */
  await p.evaluate(() => { window.exImSolve = (i) => { const e = EX[i]; if (e.g !== "k") return; $("exdb").value = e.db; examState.im.forEach((id, k) => { exImTab(k); const r = $(id), I = editors[id].q.imp, set = (n, v) => r.querySelector('input[name="' + id + n + '"][value="' + v + '"]').click(); if (!k) { set("sep", "tab"); set("enc", "utf8"); r.querySelector("[role=switch]").click(); } I.types.forEach((t, c) => { const x = r.querySelectorAll("thead select")[c]; x.value = t; x.onchange(); }); const s = [...r.querySelectorAll("select")].pop(); s.value = String(I.key); s.onchange(); if (I.nk) { const k = r.querySelector("#" + id + "kn"); k.value = I.nk; k.oninput(); } }); if (examState.rel) { exImTab(examState.im.length); const E = editors[examState.rel]; E.fk.forEach((f) => { qbLink(examState.rel, f.b, f.bf, f.a, f.af); $("qri").checked = false; document.querySelector("#qbm .btn").click(); }); } }; });
  const nE = await p.evaluate(() => EX.length);
  for (let i = 0; i < nE; i++) { at = "érettségi " + (i + 1); await p.evaluate((i) => { exSetup(i); }, i); await p.locator("button", { hasText: "Indítás" }).click(); const t = await p.evaluate((i) => { window.exImSolve && exImSolve(i); EX[i].parts.forEach((q, j) => { const id = examState.ids[j]; exTab(j + exOff(EX[i])); if (q.k === "racs") { editors[id].g = QBE.parse(q.m, editors[id].D); qbDraw(id); } else $(id).querySelector("textarea").value = q.m; }); exSubmit(); return document.querySelector("#exres h3").textContent; }, i); if (!/100%/.test(t)) fail(at + ": " + t + await p.evaluate(() => [...document.querySelectorAll(".exl .mid,.exl .no")].map((x) => x.innerText).join())); }

  /* részpontok: üres beadás, csak importálás, felesleges mező, segédlekérdezés mentése és felhasználása */
  at = "érettségi részpont"; const rp = await p.evaluate(async () => {
    window.confirm = () => true; const o = [], k = EX.findIndex((e) => e.id === "k4-mozi"), e = EX[k], go = () => { exSetup(k); exRun(k); }, sum = () => document.querySelector("#exres h3").textContent.match(/(\d+)\/15/)[1];
    go(); exSubmit(); if (sum() !== "0") o.push("üres: " + sum());
    go(); exImSolve(k); exSubmit(); if (sum() !== "1") o.push("csak import: " + sum());
    go(); $("exdb").value = "Mozi.accdb"; exSubmit(); if (sum() !== "0") o.push("csak név: " + sum());
    go(); exImSolve(k); { const E = editors[examState.im[1]]; E.R.t[1] = "Dupla"; } exSubmit(); if (sum() !== "0") o.push("rossz típus: " + sum());
    /* hiányzó kapcsolat: elvész a típusok és kulcsok pontja, és a rács sem köti össze magától a táblákat */
    go(); exImSolve(k); editors[examState.rel].g.joins.shift(); { const id = examState.ids[0], E = editors[id], J = () => E.g.joins.length; exTab(1); ["film", "vetites", "terem"].forEach((t) => qbTabPut(id, t)); if (J() !== 1) o.push("illesztés hiányzó kapcsolatnál: " + J()); qbReset(id); qbTabPut(id, "film"); } exSubmit(); if (!/Feladatpontok: 1\/19/.test(document.querySelector(".exl").innerText) || !/Még 1 kapcsolat hiányzik/.test(document.querySelector(".exl").innerText)) o.push("hiányzó kapcsolat: " + document.querySelector(".exl").innerText.slice(0, 300));
    go(); exImSolve(k); { const id = examState.ids[0]; exTab(1); ["film", "vetites", "terem"].forEach((t) => qbTabPut(id, t)); if (editors[id].g.joins.length !== 2) o.push("a beállított kapcsolat nem jelenik meg a rácsban"); }
    go(); e.parts.forEach((q, j) => { const E = editors[examState.ids[j]]; E.g = QBE.parse(q.m, E.D); }); { const E = editors[examState.ids[0]]; E.g.cols.forEach((c) => { c.show = true; }); } exSubmit(); if (sum() !== "12" || !/Feladatpontok: 16\/19/.test(document.querySelector(".exl").innerText)) o.push("felesleges mező: " + sum());
    go(); const id = examState.ids[4], E = editors[id]; exTab(5); E.g = QBE.parse('T film\nperc\ncim @hid | "Robotok nyara"', E.D); qbSave(id); $("qsn").value = "6seged"; qbSavePut(id);
    if (!$(id).querySelector(".qbh").textContent.includes("6seged")) o.push("nem látszik a segédlekérdezés");
    const vw = E.g.vw; E.g = QBE.parse("T! film, 6seged\nfilm.cim\nfilm.perc | <[6seged].[perc]", E.D); E.g.vw = vw; qbDraw(id); exSubmit(); if (sum() !== "2" || !/Feladatpontok: 3\/19/.test(document.querySelector(".exl").innerText)) o.push("segédlekérdezés: " + sum() + document.querySelector(".exl").innerText);
    return o; }); rp.forEach((x) => fail(at + " " + x));

  /* emelt szint: üres beadás, érintetlen ???-es váz, négy lekérdezés, felesleges mező, hibás SQL */
  at = "emelt részpont"; const re = await p.evaluate(() => {
    const o = [], k = EX.findIndex((e) => e.id === "e1-szalloda"), e = EX[k], go = () => { exSetup(k); exRun(k); }, put = (j, t) => { $(examState.ids[j]).querySelector("textarea").value = t; }, sum = () => document.querySelector("#exres h3").textContent.match(/(\d+)\/35/)[1], li = () => document.querySelector(".exl").innerText, raw = () => +li().match(/Feladatpontok: (\d+)\//)[1], all = exRaw(e), P = (...J) => J.reduce((a, j) => a + e.parts[j].p, 0);
    go(); const v = document.querySelector("#v").innerText; if (!/2csaladi/.test(v) || !/elsődleges kulcs/.test(v) || !/idegen kulcs/.test(v) || !/szalloda\.sql/.test(v)) o.push("hiányos feladatlap");
    if (!$(examState.ids[5]).querySelector("textarea").value.includes("???")) o.push("nincs váz a kiegészítendő feladatban");
    exSubmit(); if (raw() !== 0) o.push("üres: " + raw());
    go(); [0, 1, 2].forEach((j) => put(j, e.parts[j].m)); exSubmit(); if (raw() !== P(0, 1, 2)) o.push("három: " + raw());
    go(); [0, 1, 2, 3].forEach((j) => put(j, e.parts[j].m)); exSubmit(); if (raw() !== P(0, 1, 2, 3) + 2 || +sum() !== Math.floor(raw() * 35 / all)) o.push("négy: " + raw() + " " + sum());
    go(); e.parts.forEach((q, j) => put(j, j ? q.m : q.m.replace("szam,", "id, szam,"))); exSubmit(); if (raw() !== all - 1 || sum() !== String(Math.floor((all - 1) * 35 / all))) o.push("felesleges mező: " + raw() + " " + sum());
    go(); e.parts.forEach((q, j) => put(j, j ? q.m : q.m.replace("ar < 40000", "ar <"))); exSubmit(); if (raw() !== all - 1 || !/#1064/.test(li())) o.push("hibás SQL: " + raw());
    return o; }); re.forEach((x) => fail(at + " " + x));

  /* a táblák felugró ablaka: megnyitás, lapváltás, húzás, szűrőmenü, Escape */
  at = "táblaablak"; await p.evaluate(() => ws("konyvtar")); await p.locator(".dbh .tbt", { hasText: "diak" }).click(); if (!/Rekord: 48/.test(await p.locator("#dbw").innerText())) fail("nem nyílt meg a tábla");
  await p.locator("#dbw .dbwt button", { hasText: "konyv" }).first().click(); if (!/Rekord: 40/.test(await p.locator("#dbw [data-p=konyv]").innerText())) fail("lapváltás");
  { const h = p.locator(".dbwh"), a = await h.boundingBox(); await p.mouse.move(a.x + 60, a.y + 15); await p.mouse.down(); await p.mouse.move(a.x - 140, a.y - 85, { steps: 4 }); await p.mouse.up(); const z = await h.boundingBox(); if (Math.abs(z.x - a.x + 200) > 3 || Math.abs(z.y - a.y + 100) > 3) fail("nem húzható"); }
  await p.locator("#dbw .dsa[data-i='1']:visible").click(); await p.keyboard.press("Escape"); if (await p.locator("#dsm").count() || !await p.locator("#dbw").count()) fail("az Escape előbb a menüt zárja"); await p.keyboard.press("Escape"); if (await p.locator("#dbw").count()) fail("az Escape nem zárja az ablakot");
  await p.locator(".dbh .tbt").first().click(); await p.evaluate(() => home()); if (await p.locator("#dbw").count()) fail("oldalváltáskor nyitva marad");
  /* „Kipróbálom”: megnyitás és bezárás mindkét blokkban */
  for (const y of [1, 2]) { at = "kipróbálom " + y; await p.evaluate((y) => openL(y, 5), y); await p.locator(".try").first().click(); if (!await p.locator(".rnbox .rn").count()) fail("nem nyílt meg"); await p.locator(".rnbox .btn", { hasText: "Bezárás" }).last().click(); if (await p.locator(".rnbox .rn").count() || !/Kipróbálom/.test(await p.locator(".try").first().innerText())) fail("nem zárult be"); }

  /* saját adatbázis szövegfájlokból (UTF-8 tabulátorral, Windows-1250 pontosvesszővel) és .sql fájlból */
  at = "saját adatbázis"; const fl = (name, t) => ({ name, mimeType: "text/plain", buffer: Buffer.isBuffer(t) ? t : Buffer.from(t) });
  await p.evaluate(() => { muhely(); ownDb(); });
  await p.locator("#owf").setInputFiles([fl("csapat.txt", "id\tnév\talapítva\r\n1\tŐrjítő Űrhajósok\t2001. 05. 03.\r\n2\tKék\t1999. 12. 31.\r\n"), fl("jatekos.csv", Buffer.from("azon;nev;csapatid;magas;tel\n1;K\xe1lm\xe1n;1;1,82;0630\n2;\xd5ry;1;1,75;0620\n3;Zo\xe9;2;;0670\n", "latin1"))]);
  await p.locator(".owt").nth(1).waitFor(); await p.locator("#own").fill("Kis bajnokság"); await p.locator("#ow .btn", { hasText: "Kész" }).click();
  let ow = await p.evaluate(() => JSON.stringify(DBS["Kis_bajnokság"] && [DBS["Kis_bajnokság"].t, QBE.run(QBE.parse("T csapat, jatekos\njatekos.nev\ncsapat.név\nalapítva | >#2000. 01. 01.#", SQL.make(DBS["Kis_bajnokság"])), SQL.make(DBS["Kis_bajnokság"])).res.rows.length]));
  if (ow !== JSON.stringify([{ csapat: { c: ["id int pk", "név str? 50", "alapítva date?"], i: ["elsődleges kulcs", "név", "alapítva"], r: [[1, "Őrjítő Űrhajósok", "2001-05-03"], [2, "Kék", "1999-12-31"]] }, jatekos: { c: ["azon int pk", "nev str? 50", "csapatid int? >csapat.id", "magas dec?", "tel str? 50"], i: ["elsődleges kulcs", "nev", "a(z) csapat.id mezőre hivatkozik", "magas", "tel"], r: [[1, "Kálmán", 1, 1.82, "0630"], [2, "Őry", 1, 1.75, "0620"], [3, "Zoé", 2, null, "0670"]] } }, 2])) fail("szövegfájlok: " + ow + " " + await p.locator("#v").innerText());
  await p.evaluate(() => muhTab("play")); await p.locator(".sqe textarea").fill("SELECT COUNT(*) FROM jatekos JOIN csapat ON csapat.id = csapatid;"); await p.evaluate(() => { const d = $("wdb"); d.value = "Kis_bajnokság"; d.onchange(); }); await p.locator(".sqe textarea").fill("SELECT COUNT(*) AS n FROM jatekos JOIN csapat ON csapat.id = csapatid;"); await p.locator(".sqe .btn", { hasText: "Futtatás" }).click(); if (!/n\s+3/.test(await p.locator(".sqe .rout2").innerText())) fail("SQL: " + await p.locator(".sqe .rout2").innerText());
  await p.goto(U); await p.waitForTimeout(300); await p.evaluate(SOLVE); if (!await p.evaluate(() => !!DBS["Kis_bajnokság"])) fail("újratöltés után elveszett");
  await p.evaluate(() => { muhely(); ownDb(); });
  await p.locator("#owf").setInputFiles([fl("dump.sql", "-- phpMyAdmin SQL Dump\nSET SQL_MODE = \"NO_AUTO_VALUE_ON_ZERO\";\nSTART TRANSACTION;\n/*!40101 SET NAMES utf8mb4 */;\n\nCREATE TABLE `ember` (\n  `id` int(11) NOT NULL,\n  `nev` varchar(40) NOT NULL,\n  `varosid` int(11) DEFAULT NULL\n) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_hungarian_ci;\n\nINSERT INTO `ember` (`id`, `nev`, `varosid`) VALUES\n(1, 'Anna', 2),\n(2, 'Béla', NULL);\n\nCREATE TABLE `varos` (\n  `id` int(11) NOT NULL,\n  `nev` varchar(40) NOT NULL\n) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_hungarian_ci;\n\nINSERT INTO `varos` (`id`, `nev`) VALUES\n(2, 'Paks');\n\nALTER TABLE `ember`\n  ADD PRIMARY KEY (`id`),\n  ADD KEY `varosid` (`varosid`);\n\nALTER TABLE `varos`\n  ADD PRIMARY KEY (`id`);\n\nALTER TABLE `ember`\n  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;\n\nALTER TABLE `ember`\n  ADD CONSTRAINT `ember_ibfk_1` FOREIGN KEY (`varosid`) REFERENCES `varos` (`id`);\nCOMMIT;\n")]);
  await p.locator("#ow .owt").first().waitFor({ timeout: 2000 }).catch(() => {}); if (await p.locator("#owe").innerText()) fail("phpMyAdmin-mentés: " + await p.locator("#owe").innerText());
  else { await p.locator("#own").fill("dump"); await p.locator("#ow .btn", { hasText: "Kész" }).click(); ow = await p.evaluate(() => JSON.stringify(DBS.dump && DBS.dump.t.ember)); if (!/"id int 11? ?pk|"id int pk ai/.test(ow) || !/varosid int\? >varos\.id/.test(ow)) fail("sql-fájl: " + ow); }
  /* hibás beállítás: ismétlődő kulcs, rossz típus, pár nélküli idegen kulcs */
  const hb = await p.evaluate(() => { OWN = { n: "x", old: "", T: [ownTable("a.txt", "id\tn\n1\tx\n2\ty"), ownTable("b.txt", "aid\tn\n1\tx\n1\ty\n9\tz")] }; ownRefs(); const a = ownBuild().m.join("|"); OWN.T[1].cols[0].ref = ""; OWN.T[1].cols[0].pk = true; const b = ownBuild().m.join("|"); OWN.T[1].cols[0].pk = false; OWN.T[1].cols[1].t = "int"; return [a, b, ownBuild().m.join("|")]; });
  if (!/nincs párja/.test(hb[0]) || !/ismétlődik/.test(hb[1]) || !/nem „egész szám”/.test(hb[2])) fail("hibaüzenetek: " + hb.join(" # "));
  /* új mező: számláló kulcs, üres mező, elhagyás; a határoló és a fejléc átállítása után is megmarad */
  at = "új mező"; await p.evaluate(() => { muhely(); ownDb(); OWN.T = [ownTable("nevek.txt", "nev\tkor\nAnna\t15\nBéla\nCili\t16")]; ownDraw(); });
  const ob = (t) => p.locator("#ow button", { hasText: t }).click(), oc = () => p.evaluate(() => { const r = ownBuild(); return JSON.stringify(r.m || Object.values(r.D.t)[0]); });
  await p.locator("#own").fill("ujmezo"); await ob("Számláló kulcs"); await ob("Új mező"); await p.keyboard.type("megjegyzés"); await p.keyboard.press("Tab"); await emo();
  const um = '{"c":["id int pk ai","nev str? 50","kor int?","megjegyzés str? 50"],"i":["elsődleges kulcs","nev","kor","megjegyzés"],"r":[[1,"Anna",15,null],[2,"Béla",null,null],[3,"Cili",16,null]]}';
  if (await oc() !== um) fail(await oc()); await p.locator(".owc input").click(); await p.locator(".owc input").click(); if (await oc() !== um) fail("fejléc átállítása után: " + await oc());
  await p.locator("[aria-label='nevek.megjegyzés: típus']").selectOption("ai"); if (!/csak egy számláló/.test(await oc())) fail("két számláló: " + await oc()); await p.locator("[aria-label='nevek.megjegyzés: mező elhagyása']").click();
  await p.locator("[aria-label='nevek.id: elsődleges kulcs']").click(); if (!/jelöld be kulcsnak/.test(await oc())) fail("kulcs nélküli számláló: " + await oc()); await p.locator("[aria-label='nevek.id: elsődleges kulcs']").click();
  await ob("Kész"); await emo(); { const r = await p.evaluate(() => { const S = SQL.open([SQL.make(DBS.ujmezo)]); S.cur = S.cur || S.srv.values().next().value; S.run("USE ujmezo; INSERT INTO nevek (nev) VALUES ('Dani');"); return JSON.stringify([...S.srv.values()][0].tables.get("nevek").rows.pop()); }); if (!/^\[4,"Dani"/.test(r)) fail("a számláló nem folytatja: " + r); }
  await p.evaluate(() => { ownDb("ujmezo"); ownAdd(0, 0); }); if (await p.evaluate(() => DBS.ujmezo.t.nevek.r[0].length) !== 3) fail("a módosítás mentés nélkül is átírta az adatbázist");
  await p.evaluate(() => { window.confirm = () => true; muhely(); ownDel("ujmezo"); ownDel("dump"); ownDel("Kis_bajnokság"); }); if (await p.evaluate(() => localStorage.getItem("adt-own")) !== "{}") fail("nem törlődött");

  /* Adatnyomozó mindkét módon */
  for (const my of [false, true]) { at = "nyomozó " + my; const r = await p.evaluate((my) => { State.cs = {}; CS.my = my; const o = []; CASES.forEach((l, i) => { caseLevel(i); const r = document.querySelector("#v .rn") || document.querySelector(".rn"); if (my) { r.querySelector("textarea").value = l.m; sqCheck(r.id); } else { editors[r.id].g = QBE.parse(l.g, editors[r.id].D); qbDraw(r.id); qbCheck(r.id); } if (csStars(l.id) !== 3) o.push(l.t + ": " + csStars(l.id)); }); return o; }, my); r.forEach((x) => fail(at + " " + x)); }

  /* digitális feladatlap: véletlen összeállítások, azonnali és beadás utáni értékeléssel */
  at = "digitális lap";
  for (let k = 0; k < 6; k++) { const r = await p.evaluate(async (k) => {
      const c = shDefault(); c.g = Object.keys(TOPICS).filter((x) => x[0] === String(k % 2 + 1)); SHEET_TYPES.forEach((t) => { c.n[t.k] = 4; });
      const o = { t: "Próba", g: c.g, n: c.n, p: c.p, seed: "ABC" + k, nf: k > 3 ? 1 : 0, b: c.band };
      history.replaceState(null, "", "#lap=" + b64e(JSON.stringify(o))); if (!route()) return "nem nyílt meg";
      LAP.L.forEach((x, j) => { const f = $("f_" + elemId("0-0", j)), q = x.it.q; if (LAP.nf && q.o) lapSel(j, q.a, f.parentNode.querySelector('.o[data-i="' + q.a + '"]')); else SOLVE(q, "0-0", j, f.parentNode); });
      if (LAP.nf) { lapFinish(); await new Promise((z) => setTimeout(z, 1500)); }
      return LAP.L.length > 10 && lapDone() === LAP.L.length ? "" : lapDone() + "/" + LAP.L.length + " " + LAP.L.filter((_, j) => !LAP.ok[j]).map((x) => x.it.kind + ":" + x.it.q.q).join(" | ");
    }, k); if (r) fail(at + " " + k + ": " + r); }

  /* a hibás megoldást nem szabad elfogadni: a WHERE, HAVING, illetve LIMIT elhagyása */
  at = "hibás megoldás"; const w = await p.evaluate(() => { const o = []; let n = 0; Object.keys(TOPICS).filter((k) => k !== "0-0").forEach((P) => TOPICS[P].t.forEach((q) => {
      if (q.k === "racs") { const g = QBE.parse(q.m, SQL.make(DBS[q.db])); if (!g.cols.some((c) => (c.crit || []).some(Boolean))) return; g.cols.forEach((c) => { c.crit = []; }); n++; let r; try { r = CHK.task(q, g); } catch (e) { return; } if (r.ok) o.push(P + " " + q.q); }
      if (q.k === "sql" && /^\s*SELECT/i.test(q.m)) { const m = q.m.replace(/\n(WHERE|HAVING|LIMIT)[^\n]*(?=\n|$)/, ""); if (m === q.m || (m.match(/\(/g) || []).length !== (m.match(/\)/g) || []).length) return; n++; if (CHK.task(q, m).ok) o.push(P + " " + q.q); } })); return [n, o]; });
  /* itt a feltétel csak a szándékot mutatja, az AVG magától is kihagyja a hiányzó értéket */
  w[1].filter((x) => !/kiszállításra/.test(x)).forEach((x) => fail("elfogadta a hiányos megoldást: " + x)); console.log(w[0] + " hiányos megoldás kipróbálva");

  /* kvíz végig, projektek megnyitása */
  at = "kvíz"; await p.evaluate(() => { quiz(); qzStart(); for (let i = 0; i < 200 && document.querySelector("#qzgo"); i++) qzNext(); if (!document.querySelector(".qzend")) throw new Error("nem ért véget"); });
  at = "projektek"; await p.evaluate(() => { projects(); PROJECTS.forEach((x) => { project(x.id); if (!document.querySelector("#v").innerText.includes(x.t)) throw new Error(x.id); }); });
  }
  if (on("mobil")) {
  /* aloldalak három szélességben, világos és sötét módban */
  const PG = await p.evaluate(() => ["home", "info", "muhely", "play", "ws", "cases", "exams", "projects", "sheet", "quiz", "daily", "cheat", "gloss", "awards", "review", "map"].filter((f) => typeof window[f] === "function"));
  for (const w of [360, 820, 1280]) { await p.setViewportSize({ width: w, height: 800 }); for (const f of PG) { at = f + " " + w; await p.evaluate((f) => window[f](), f); await p.waitForTimeout(80); await emo(); (await p.evaluate(RAW)).forEach((x) => fail(at + ": nyers jelölés: " + x)); const ov = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (ov > 0) fail(at + ": túllóg " + ov); } }
  await p.setViewportSize({ width: 360, height: 800 });
  for (const y of [1, 2]) for (let i = 0; i < N[y - 1]; i++) { at = "mobil " + y + "-" + (i + 1); await p.evaluate(([y, i]) => openL(y, i), [y, i]); const ov = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (ov > 0) fail(at + ": túllóg " + ov); }
  await p.setViewportSize({ width: 1280, height: 900 });
  for (const t of await p.evaluate(() => INFO_TABS.map((x) => x[0]))) { at = "info " + t; await p.evaluate((t) => info(t), t); await emo(); }
  for (const x of await p.evaluate(() => PROJECTS.map((x) => x.id))) { at = "projekt " + x; await p.evaluate((x) => project(x), x); await emo(); }
  for (const i of [0, 1]) { at = "érettségi " + i; await p.evaluate((g) => { window.confirm = () => true; const k = EX.findIndex((e) => e.g === g); exSetup(k); exRun(k); }, "ke"[i]); await emo(); await p.evaluate(() => exSubmit()); await p.waitForTimeout(100); await emo(); }
  at = "emoji a menüben és az üzenetekben"; await p.evaluate(() => { [...document.querySelectorAll("header button")].pop().click(); toast("🎓 ✅ próba"); celebrate({ i: "🆙", t: "próba" }); }); await p.waitForTimeout(100); await emo();
  console.log("aloldalak: " + PG.join(", "));
  }
  console.log(n + " feladat átnézve, " + bad + " hiba"); await b.close(); srv.close(); process.exit(bad ? 1 : 0);
})();
