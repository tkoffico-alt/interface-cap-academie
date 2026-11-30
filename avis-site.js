/* ❖ « Donner mon avis » dans le site (29/11/2026) ❖  Remplace l'ouverture de WhatsApp. Les avis ne sont lisibles que par l'architecte. */
(function () {
  "use strict";
  var API = (window.SALLE_API || "https://api.edukatchat.org") + "/api/avis";
  var WHATSAPP = "https://wa.me/2250748337699";
  function lire(k) { try { return localStorage.getItem(k) || ""; } catch (e) { return ""; } }
  function ecrire(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function appareil() {
    var a = lire("eduka_appareil");
    if (a.length < 16) { a = (window.crypto && crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2) + Date.now()) + "-s"; ecrire("eduka_appareil", a); }
    return a;
  }
  function matricule() { return lire("excellence_code") || lire("eduka_sceau"); }
  function espace() { try { return typeof detecterEspaceActuelPourAvis === "function" ? detecterEspaceActuelPourAvis() : "EdukaTchat"; } catch (e) { return "EdukaTchat"; } }
  async function appel(chemin, corps) {
    var r = await fetch(API + chemin, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corps) });
    var j = {}; try { j = await r.json(); } catch (e) {}
    if (!r.ok) { var e = new Error(j.detail || "Service indisponible. Réessaie dans un instant."); e.statut = r.status; throw e; }
    return j;
  }

  var css = document.createElement("style");
  css.textContent =
    "#av-fond{position:fixed;inset:0;z-index:9500;display:none;align-items:center;justify-content:center;padding:12px;background:rgba(15,23,42,.6);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}#av-fond.ouvert{display:flex}" +
    "#av-boite{width:min(460px,100%);max-height:92vh;overflow:auto;background:#fff;color:#1b2335;border:1px solid #e3e8f1;border-radius:18px;padding:0;position:relative;font:15px/1.45 system-ui,sans-serif;box-shadow:0 10px 30px rgba(20,30,60,.35)}" +
    "#av-tete{position:sticky;top:0;z-index:2;background:#1e3a6e;padding:16px 64px 14px 18px}#av-boite #av-tete h3{margin:0;color:#fff}#av-boite #av-tete p{margin:4px 0 0;color:#c9d6ee}#av-corps{padding:16px}" +
    "#av-boite #av-x{position:absolute;top:12px;right:12px;width:40px;height:40px;min-height:40px;padding:0;border:0;border-radius:50%;background:rgba(255,255,255,.18) !important;color:#fff !important;font:700 1.5rem/1 system-ui,sans-serif;cursor:pointer;display:flex;align-items:center;justify-content:center}" +
    "#av-boite h3{margin:0 0 4px;font:700 1.2rem Georgia,serif;color:#1b2335}#av-boite p{margin:4px 0 12px;color:#657088;font-size:.92rem}" +
    "#av-choix{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:12px}" +
    "#av-choix button{min-height:64px;border:2px solid #dde2ec;border-radius:12px;background:#fff;font:inherit;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;color:#1b2335}#av-choix button span{font-size:1.5rem}" +
    "#av-choix button[aria-pressed=true]{color:#fff;font-weight:700;border-color:transparent}#av-choix button[data-r=aime][aria-pressed=true]{background:#10b981}#av-choix button[data-r=moyen][aria-pressed=true]{background:#f59e0b}#av-choix button[data-r=ameliorer][aria-pressed=true]{background:#ec4899}" +
    "#av-texte,#av-code{width:100%;font:inherit;padding:10px 12px;border:1px solid #dde2ec;border-radius:10px;background:#f3f5f9;color:#1b2335;box-sizing:border-box}#av-texte{min-height:96px;resize:vertical}" +
    ".av-b{min-height:46px;padding:0 18px;border:0;border-radius:10px;background:#1e3a6e;color:#fff;font:600 .95rem system-ui,sans-serif;cursor:pointer}.av-b.sec{background:#fff;color:#1e3a6e;border:1px solid #1e3a6e}" +
    ".av-l{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}.av-msg{margin-top:10px;padding:10px 12px;border-radius:10px;background:#e7eefb}.av-msg.ko{background:#fbeceb;color:#b3392f}.av-msg.ok{background:#e4f4ec;color:#1d7a4c}" +
    "#av-boite a{color:#1e3a6e}.av-admin{margin-top:14px;padding-top:10px;border-top:1px dashed #dde2ec}.av-item{padding:8px 0;border-bottom:1px solid #eef0f5}.av-item small{color:#657088}" +
    "#av-boite button:focus-visible,#av-boite textarea:focus-visible,#av-boite input:focus-visible{outline:3px solid #1e3a6e;outline-offset:2px}";
  document.head.appendChild(css);

  var fond = document.createElement("div");
  fond.id = "av-fond"; fond.setAttribute("role", "dialog"); fond.setAttribute("aria-modal", "true"); fond.setAttribute("aria-label", "Donner mon avis");
  document.body.appendChild(fond);
  var ressenti = "";

  function fermer() { fond.classList.remove("ouvert"); }
  fond.addEventListener("click", function (e) { if (e.target === fond) fermer(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && fond.classList.contains("ouvert")) fermer(); });

  function formulaire() {
    ressenti = "";
    fond.innerHTML = "<div id='av-boite'><div id='av-tete'><button type='button' id='av-x' aria-label='Fermer'>×</button><h3>Donner mon avis</h3><p>Dis-nous ce que tu en penses : ton message nous aide à améliorer EdukaTchat.</p></div><div id='av-corps'>" +
      "<div id='av-choix'><button type='button' data-r='aime' aria-pressed='false'><span>👍</span>J'aime</button><button type='button' data-r='moyen' aria-pressed='false'><span>😐</span>Moyen</button><button type='button' data-r='ameliorer' aria-pressed='false'><span>👎</span>À améliorer</button></div>" +
      "<textarea id='av-texte' maxlength='1000' placeholder='Ton message (facultatif)' aria-label='Ton message'></textarea>" +
      "<div class='av-l'><button type='button' class='av-b' id='av-envoyer'>Envoyer</button><button type='button' class='av-b sec' id='av-annuler'>Fermer</button></div><div id='av-retour'></div>" +
      "<p style='margin-top:12px'>Tu préfères écrire sur WhatsApp ? <a href='" + WHATSAPP + "' target='_blank' rel='noopener'>Ouvrir WhatsApp</a></p><div id='av-admin'></div></div></div>";
    fond.querySelectorAll("#av-choix button").forEach(function (b) {
      b.onclick = function () { ressenti = b.dataset.r; fond.querySelectorAll("#av-choix button").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); }); };
    });
    fond.querySelector("#av-annuler").onclick = fermer; fond.querySelector("#av-x").onclick = fermer;
    fond.querySelector("#av-envoyer").onclick = envoyer;
    verifierAdmin(false);
  }
  async function envoyer() {
    var ret = fond.querySelector("#av-retour");
    if (!ressenti) { ret.innerHTML = "<div class='av-msg ko'>Choisis d'abord J'aime, Moyen ou À améliorer.</div>"; return; }
    var b = fond.querySelector("#av-envoyer"); b.disabled = true;
    try {
      var j = await appel("/envoyer", { appareil: appareil(), ressenti: ressenti, espace: espace(), message: fond.querySelector("#av-texte").value });
      ret.innerHTML = "<div class='av-msg ok'>" + esc(j.message) + "</div>"; fond.querySelector("#av-texte").value = "";
      verifierAdmin(false);
      setTimeout(fermer, 1800);
    } catch (e) { ret.innerHTML = "<div class='av-msg ko'>" + esc(e.message) + "</div>"; b.disabled = false; }
  }
  /* Partie réservée à l'architecte : n'apparaît que si le serveur reconnaît le code (sinon rien n'est affiché). */
  async function verifierAdmin(demanderCode) {
    var zone = fond.querySelector("#av-admin"); if (!zone) return;
    var m = matricule();
    if (!m) { if (demanderCode) codeArchitecte(zone); return; }
    try {
      var j = await appel("/liste", { matricule: m });
      var t = j.total || {};
      zone.innerHTML = "<div class='av-admin'><h3>Avis reçus (réservé à l'architecte)</h3><p>👍 " + (t.aime || 0) + " · 😐 " + (t.moyen || 0) + " · 👎 " + (t.ameliorer || 0) + "</p>" +
        (j.avis.length ? j.avis.map(function (x) { return "<div class='av-item'><small>" + esc(x.date) + " · " + ({ aime: "👍", moyen: "😐", ameliorer: "👎" }[x.ressenti] || "") + " · " + esc(x.espace) + "</small><br>" + (esc(x.message) || "<i>(sans message)</i>") + "</div>"; }).join("") : "<p>Aucun avis pour le moment.</p>") + "</div>";
    } catch (e) { if (demanderCode) codeArchitecte(zone); }
  }
  function codeArchitecte(zone) {
    zone.innerHTML = "<div class='av-admin'><p>Code architecte :</p><input id='av-code' type='password' autocomplete='off' aria-label='Code architecte'><div class='av-l'><button type='button' class='av-b' id='av-voir'>Afficher</button></div></div>";
    zone.querySelector("#av-voir").onclick = function () { ecrire("excellence_code", zone.querySelector("#av-code").value.trim()); verifierAdmin(false); };
  }
  window.donnerAvisWhatsApp = function () { formulaire(); fond.classList.add("ouvert"); };   // remplace l'ancienne version (WhatsApp)
  if (/[?&]avis=1(&|$)/.test(location.search)) { formulaire(); fond.classList.add("ouvert"); verifierAdmin(true); }
})();
