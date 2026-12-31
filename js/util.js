/* Közös segédfüggvények: a tananyag tárolója, szövegkezelés, SQL-színezés. */
var TOPICS = {};   /* a leckék: js/data/access.js és js/data/sql.js tölti fel */

var $ = function (id) { return document.getElementById(id); };
var esc = function (s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); };

/* SQL színezése: megjegyzések, szövegek, számok, kulcsszavak, függvények */
var HL_FN = "COUNT|SUM|AVG|MIN|MAX|ROUND|YEAR|MONTH|DAY|HOUR|MINUTE|SECOND|DATEDIFF|DATEPART|DATEADD|DATESERIAL|NOW|CURDATE|CURTIME|CONCAT|CONCAT_WS|CHAR_LENGTH|LENGTH|LEN|UPPER|LOWER|UCASE|LCASE|SUBSTRING|MID|REPLACE|INSTR|TRIM|IFNULL|COALESCE|NZ|IIF|FLOOR|CEIL|ABS|MOD|TIMEDIFF|TIMESTAMPDIFF|TIME_TO_SEC|SEC_TO_TIME|DATE_ADD|DATE_SUB|DATE_FORMAT|WEEKDAY|DAYOFWEEK|DAYNAME|GROUP_CONCAT|ISNULL|INT|FIRST|LAST|STDEV";
var HL_KW = SQL.KW.concat(["TOP", "VIEW", "TRUNCATE", "MODIFY", "COLUMN", "AUTO_INCREMENT", "COLLATE", "CHARACTER", "TABLES", "DATABASES", "VARCHAR", "DOUBLE", "DATE", "TIME", "DATETIME", "BOOLEAN", "DECIMAL", "TEXT", "REPLACE", "RENAME", "TO"]).filter(function (k) { return k !== "MOD"; }).join("|");
var HL_RE = new RegExp("(--[^\\n]*|/\\*[\\s\\S]*?\\*/)|(\"(?:[^\"\\\\\\n]|\\\\.)*\"?|'(?:[^'\\\\\\n]|\\\\.)*'?|#\\d[^#\\n]*#)|(\\b\\d+(?:\\.\\d+)?\\b)|(\\b(?:" + HL_FN + ")(?=\\())|(\\b(?:INT|" + HL_KW + ")\\b)|([\\p{L}_][\\p{L}\\d_]*|[\\s\\S])", "giu");
var highlight = function (c) {
  return c.replace(HL_RE, function (m, a, b, d, f, k) {
    var e = esc(m);
    return a ? '<span class="c">' + e + "</span>" : b ? '<span class="s">' + e + "</span>" : d ? '<span class="n">' + e + "</span>" : f ? '<span class="f">' + e + "</span>" : k ? '<span class="k">' + e + "</span>" : e;
  });
};

/* Gomb HTML-ként: btnHtml("Felirat", "fv()", "gh") -> <button class="btn gh" onclick="fv()">Felirat</button> */
var btnHtml = function (label, onclick, cls) { return '<button class="btn' + (cls ? " " + cls : "") + '" onclick="' + onclick + '">' + label + "</button>"; };

/* Szöveg -> HTML: "- " felsorolás, "1. " számozott lista, egyébként bekezdés. */
var textHtml = function (p) {
  var o = [], m = "";
  p.split("\n").forEach(function (l) {
    var u = /^- /.test(l) ? "ul" : /^\d+\. /.test(l) ? "ol" : "";
    if (u !== m) { if (m) o.push("</" + m + ">"); if (u) o.push("<" + u + ">"); m = u; }
    o.push(u ? "<li>" + l.replace(/^(- |\d+\. )/, "") + "</li>" : l ? "<p>" + l + "</p>" : "");
  });
  if (m) o.push("</" + m + ">");
  return o.join("");
};
/* a rács rövid leírásának mezőlistája: a tippekben és a feladatlapon szövegként */
var plain = function (h) { return h.replace(/<[^>]*>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&"); };
