/* ❖ Gardien de l'Accueil dans le site (29/11/2026) ❖  Bouton flottant + panneau de chat. Sans compte, 20 messages/jour. */
(function () {
  "use strict";
  var API = (window.SALLE_API || "https://api.edukatchat.org") + "/api/gardien/message";
  var WHATSAPP = "https://wa.me/2250142674315";
  var CLE_H = "gardien_historique", MAX_H = 40;
  var SUGGESTIONS = ["Comment ça marche ?", "Combien coûte l'abonnement ?", "Qu'est-ce que le défi de la semaine ?", "Comment devenir relais ?"];
  var dejaOuvert = false, occupe = false;

  function lire(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function ecrire(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function appareil() {
    var a = lire("eduka_appareil");
    if (!a || a.length < 16) { a = (window.crypto && crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2) + Date.now()) + "-s"; ecrire("eduka_appareil", a); }
    return a;
  }
  function historique() { try { return JSON.parse(lire(CLE_H) || "[]"); } catch (e) { return []; } }
  function sauver(h) { ecrire(CLE_H, JSON.stringify(h.slice(-MAX_H))); }
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function mettreEnForme(t) {
    return esc(t).replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>").replace(/\*([^*\n]+)\*/g, "<b>$1</b>")
      .replace(/(https?:\/\/[^\s<]+[^\s<.,;:!?)])/g, '<a href="$1" target="_blank" rel="noopener">$1</a>').replace(/\n/g, "<br>");
  }

  var css = document.createElement("style");
  css.textContent =
    "#gd-bouton{position:fixed;right:16px;bottom:16px;z-index:9000;display:flex;align-items:center;gap:8px;min-height:48px;padding:0 16px;border:0;border-radius:99px;background:#1e3a6e;color:#fff;font:600 .95rem system-ui,sans-serif;box-shadow:0 4px 14px rgba(20,30,60,.3);cursor:pointer}" +
    "#gd-bouton:focus-visible,#gd-panneau button:focus-visible,#gd-panneau input:focus-visible{outline:0;border-color:#1e3a6e;box-shadow:0 0 0 3px rgba(30,58,110,.18)}" +
    "#gd-panneau{position:fixed;right:16px;bottom:16px;z-index:9001;width:min(380px,calc(100vw - 24px));height:min(560px,calc(100vh - 32px));display:none;flex-direction:column;background:#fff;color:#1b2335;border:1px solid #dde2ec;border-radius:18px;box-shadow:0 10px 30px rgba(20,30,60,.3);font:15px/1.45 system-ui,sans-serif;overflow:hidden}" +
    "#gd-panneau.ouvert{display:flex}" +
    "#gd-tete{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:12px 14px;background:#1e3a6e;border-bottom:0}" +
    "#gd-tete b{font:700 1.12rem Georgia,serif;color:#fff}#gd-tete small{display:block;color:#c9d6ee;font-size:.78rem}" +
    "#gd-panneau #gd-fermer{flex:0 0 auto;width:40px;height:40px;min-height:40px;padding:0;border:0;border-radius:50%;background:rgba(255,255,255,.18) !important;color:#fff !important;font:700 1.5rem/1 system-ui,sans-serif;cursor:pointer;display:flex;align-items:center;justify-content:center}" +
    "#gd-fil{flex:1;overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:8px;background:#f3f5f9}" +
    ".gd-m{max-width:88%;padding:9px 12px;border-radius:14px;word-wrap:break-word}.gd-m a{color:#1e3a6e}" +
    ".gd-g{border-bottom-left-radius:4px;align-self:flex-start;background:#fff;border:1px solid #dde2ec}.gd-e{border-bottom-right-radius:4px;align-self:flex-end;background:#1e3a6e;color:#fff}" +
    ".gd-i{align-self:center;font-size:.85rem;color:#657088;text-align:center}" +
    "#gd-sugg{display:flex;flex-wrap:wrap;gap:6px}#gd-sugg button{border:1px solid #cfd8e8;background:#fff;color:#1e3a6e;border-radius:99px;padding:7px 14px;font-weight:500;transition:background .15s,border-color .15s;font:inherit;font-size:.88rem;cursor:pointer;min-height:36px}" +
    "#gd-form{display:flex;gap:8px;padding:10px;border-top:1px solid #dde2ec;background:#fff}" +
    "#gd-form input{flex:1;min-width:0;min-height:44px;padding:0 12px;border:1px solid #dde2ec;border-radius:10px;font:inherit;background:#f3f5f9;color:#1b2335}" +
    "#gd-form button{min-height:44px;padding:0 14px;border:0;border-radius:10px;background:#1e3a6e;color:#fff;font:600 .95rem system-ui,sans-serif;cursor:pointer}#gd-form button[disabled]{opacity:.5}" +
    "#gd-pied{padding:6px 12px 10px;font-size:.78rem;color:#657088;background:#fff}#gd-pied a{color:#1e3a6e}" +
    "#gd-sugg button:hover{background:#eef1f8;border-color:#1e3a6e}" +
    "@media(max-width:520px){#gd-panneau{right:8px;left:8px;bottom:8px;width:auto;height:min(78vh,560px);height:min(78dvh,560px)}}" +
    "@media(prefers-color-scheme:dark){body.dark-theme #gd-panneau,#gd-panneau{}}";
  document.head.appendChild(css);

  var bouton = document.createElement("button");
  bouton.id = "gd-bouton"; bouton.type = "button"; bouton.setAttribute("aria-label", "Poser une question au Gardien");
  bouton.innerHTML = "<span aria-hidden='true'>💬</span> Une question ?";
  var p = document.createElement("div");
  p.id = "gd-panneau"; p.setAttribute("role", "dialog"); p.setAttribute("aria-label", "Le Gardien de l'Accueil");
  p.innerHTML = "<div id='gd-tete'><div><b>Le Gardien de l'Accueil</b><small>Réponses sur EdukaTchat · gratuit</small></div><button id='gd-fermer' type='button' aria-label='Fermer'>×</button></div>" +
    "<div id='gd-fil' aria-live='polite'></div>" +
    "<form id='gd-form'><input id='gd-champ' maxlength='500' autocomplete='off' placeholder='Écris ta question…' aria-label='Ta question'><button id='gd-envoyer' type='submit'>Envoyer</button></form>" +
    "<div id='gd-pied'>Tu préfères WhatsApp ? <a href='" + WHATSAPP + "' target='_blank' rel='noopener'>Continuer sur WhatsApp</a></div>";
  document.body.appendChild(bouton); document.body.appendChild(p);
  var fil = p.querySelector("#gd-fil"), champ = p.querySelector("#gd-champ"), env = p.querySelector("#gd-envoyer");

  function bulle(texte, qui) {
    var d = document.createElement("div"); d.className = "gd-m " + (qui === "g" ? "gd-g" : "gd-e"); d.innerHTML = mettreEnForme(texte);
    fil.appendChild(d); fil.scrollTop = fil.scrollHeight; return d;
  }
  function info(texte) { var d = document.createElement("div"); d.className = "gd-i"; d.textContent = texte; fil.appendChild(d); fil.scrollTop = fil.scrollHeight; }
  function afficher() {
    fil.innerHTML = "";
    var h = historique();
    if (!h.length) {
      bulle("Bonjour ! Je suis le Gardien de l'Accueil. Pose-moi ta question sur EdukaTchat : fonctionnement, abonnement, espaces, défi de la semaine…", "g");
      var s = document.createElement("div"); s.id = "gd-sugg";
      SUGGESTIONS.forEach(function (t) { var b = document.createElement("button"); b.type = "button"; b.textContent = t; b.onclick = function () { envoyer(t); }; s.appendChild(b); });
      fil.appendChild(s);
    } else h.forEach(function (m) { bulle(m.t, m.q); });
  }
  function ouvrir() { p.classList.add("ouvert"); bouton.style.display = "none"; if (!dejaOuvert) { afficher(); dejaOuvert = true; } setTimeout(function () { champ.focus(); }, 50); }
  function fermer() { p.classList.remove("ouvert"); bouton.style.display = surAccueil() ? "flex" : "none"; }
  bouton.onclick = ouvrir; p.querySelector("#gd-fermer").onclick = fermer;
  window.ouvrirGardien = ouvrir;
  // Dans les espaces (Sas, ateliers…), la bulle gênerait la saisie : on la cache, le menu « Besoin d'aide ? » ouvre le Gardien.
  function surAccueil() { var h = document.getElementById("home-view"); return !h || getComputedStyle(h).display !== "none"; }
  setInterval(function () { if (!p.classList.contains("ouvert")) bouton.style.display = surAccueil() ? "flex" : "none"; }, 600);
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("#menu-nav-aide");
    if (!a) return; e.preventDefault(); e.stopPropagation();
    if (typeof fermerMenuNavigation === "function") fermerMenuNavigation();
    ouvrir();
  }, true);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && p.classList.contains("ouvert")) fermer(); });

  async function envoyer(texte) {
    texte = (texte || "").trim(); if (!texte || occupe) return;
    occupe = true; env.disabled = true; var s = p.querySelector("#gd-sugg"); if (s) s.remove();
    var h = historique(); h.push({ q: "e", t: texte }); sauver(h); bulle(texte, "e"); champ.value = "";
    var attente = bulle("…", "g");
    try {
      var r = await fetch(API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ appareil: appareil(), message: texte }) });
      var j = {}; try { j = await r.json(); } catch (e) {}
      if (!r.ok) throw new Error(j.detail || "Service indisponible. Réessaie dans un instant.");
      if (j.status === "success") {
        attente.innerHTML = mettreEnForme(j.reponse); h = historique(); h.push({ q: "g", t: j.reponse }); sauver(h);
        if (j.restants <= 3) info(j.restants === 0 ? "C'était ton dernier message du jour." : "Il te reste " + j.restants + " message" + (j.restants > 1 ? "s" : "") + " aujourd'hui.");
      } else { attente.innerHTML = mettreEnForme(j.message || "Le Gardien ne peut pas répondre pour le moment."); }
    } catch (e) { attente.innerHTML = esc(e.message || "Connexion impossible. Vérifie ton réseau et réessaie."); }
    occupe = false; env.disabled = false; fil.scrollTop = fil.scrollHeight; champ.focus();
  }
  p.querySelector("#gd-form").onsubmit = function (e) { e.preventDefault(); envoyer(champ.value); };
})();
