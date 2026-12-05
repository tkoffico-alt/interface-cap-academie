// ❖ 05/12/2026 : zoom sur les schémas du chat élève (et des fiches).
// Un appui sur un schéma du catalogue d'illustrations l'ouvre en grand : pincement à deux doigts,
// déplacement au doigt, double appui pour passer de « ajusté » à « 250 % », boutons + / − / ↺ / ✕.
// Les images ayant leur propre agrandissement (fiches.js : .f-boite / .f-vignette) ne sont pas touchées.
(function () {
  'use strict';
  var PREFIXE = '/images/illustrations/';
  var fond = null, img = null, etat = null;

  function estSchema(el) {
    if (!el || el.tagName !== 'IMG') return false;
    var src = el.getAttribute('src') || '';
    if (src.indexOf(PREFIXE) === -1) return false;
    if (el.closest('.f-boite, .f-vignette, #illu-resultats')) return false;
    return !!el.closest('.message, .fiche-illustration, .fiche-corps');
  }

  function appliquer() {
    img.style.transform = 'translate(' + etat.x + 'px,' + etat.y + 'px) scale(' + etat.s + ')';
  }
  function borner() {
    etat.s = Math.max(1, Math.min(6, etat.s));
    if (etat.s === 1) { etat.x = 0; etat.y = 0; return; }
    var l = fond.clientWidth, h = fond.clientHeight;
    var mx = Math.max(0, (img.offsetWidth * etat.s - l) / 2 + 40);
    var my = Math.max(0, (img.offsetHeight * etat.s - h) / 2 + 40);
    etat.x = Math.max(-mx, Math.min(mx, etat.x));
    etat.y = Math.max(-my, Math.min(my, etat.y));
  }
  function zoomer(facteur, cx, cy) {
    var ancien = etat.s;
    etat.s = Math.max(1, Math.min(6, etat.s * facteur));
    if (cx != null) {
      var r = fond.getBoundingClientRect();
      var px = cx - r.left - r.width / 2, py = cy - r.top - r.height / 2;
      var k = etat.s / ancien;
      etat.x = px - (px - etat.x) * k;
      etat.y = py - (py - etat.y) * k;
    }
    borner(); appliquer();
  }
  function fermer() {
    if (fond) { fond.remove(); fond = null; img = null; etat = null; }
    document.removeEventListener('keydown', surTouche);
  }
  function surTouche(e) { if (e.key === 'Escape') fermer(); }

  function bouton(txt, titre, fn) {
    var b = document.createElement('button');
    b.type = 'button'; b.textContent = txt; b.title = titre; b.setAttribute('aria-label', titre);
    b.style.cssText = 'min-width:46px;height:46px;border:0;border-radius:23px;background:rgba(255,255,255,.92);color:#111;font-size:22px;font-weight:700;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.4);';
    b.addEventListener('click', function (e) { e.stopPropagation(); fn(); });
    b.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    return b;
  }

  function ouvrir(source, alt) {
    fermer();
    fond = document.createElement('div');
    fond.setAttribute('role', 'dialog'); fond.setAttribute('aria-label', 'Schéma agrandi');
    fond.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;height:100dvh;z-index:2147483600;background:rgba(0,0,0,.92);overflow:hidden;touch-action:none;display:flex;align-items:center;justify-content:center;';
    img = document.createElement('img');
    img.src = source; img.alt = alt || 'Schéma agrandi'; img.draggable = false;
    img.style.cssText = 'max-width:100%;max-height:100%;width:auto;height:auto;background:#fff;transform-origin:center center;user-select:none;-webkit-user-select:none;will-change:transform;';
    etat = { s: 1, x: 0, y: 0 };
    fond.appendChild(img);

    var barre = document.createElement('div');
    barre.style.cssText = 'position:absolute;left:0;right:0;bottom:max(28px,calc(env(safe-area-inset-bottom) + 16px));display:flex;gap:10px;justify-content:center;align-items:center;pointer-events:none;';
    var groupe = document.createElement('div');
    groupe.style.cssText = 'display:flex;gap:10px;pointer-events:auto;';
    groupe.appendChild(bouton('−', 'Réduire', function () { zoomer(1 / 1.4); }));
    groupe.appendChild(bouton('+', 'Agrandir', function () { zoomer(1.4); }));
    groupe.appendChild(bouton('↺', 'Taille d\'origine', function () { etat.s = 1; borner(); appliquer(); }));
    barre.appendChild(groupe);
    fond.appendChild(barre);

    var x = bouton('✕', 'Fermer', fermer);
    x.style.cssText += 'position:absolute;top:max(12px,env(safe-area-inset-top));right:12px;';
    fond.appendChild(x);

    var aide = document.createElement('div');
    aide.textContent = 'Pince avec deux doigts pour zoomer · touche en dehors pour fermer';
    aide.style.cssText = 'position:absolute;top:max(20px,env(safe-area-inset-top));left:16px;right:76px;color:#fff;font:13px system-ui,sans-serif;opacity:.85;pointer-events:none;transition:opacity .6s;';
    fond.appendChild(aide);
    setTimeout(function () { aide.style.opacity = '0'; }, 3500);

    // Gestes : un doigt = déplacer, deux doigts = pincer, double appui = zoom ×2,5, molette = zoom
    var pts = {}, dist0 = 0, s0 = 1, debut = null, dernierTap = 0, bougé = false;
    function nb() { return Object.keys(pts).length; }
    function distance() { var k = Object.keys(pts); var a = pts[k[0]], b = pts[k[1]]; return Math.hypot(a.x - b.x, a.y - b.y); }
    function milieu() { var k = Object.keys(pts); var a = pts[k[0]], b = pts[k[1]]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }

    fond.addEventListener('pointerdown', function (e) {
      pts[e.pointerId] = { x: e.clientX, y: e.clientY };
      try { fond.setPointerCapture(e.pointerId); } catch (_) {}
      bougé = false;
      if (nb() === 2) { dist0 = distance(); s0 = etat.s; }
      else { debut = { x: e.clientX, y: e.clientY, ex: etat.x, ey: etat.y }; }
    });
    fond.addEventListener('pointermove', function (e) {
      if (!pts[e.pointerId]) return;
      pts[e.pointerId] = { x: e.clientX, y: e.clientY };
      if (nb() === 2) {
        bougé = true;
        var m = milieu();
        var cible = Math.max(1, Math.min(6, s0 * distance() / dist0));
        zoomer(cible / etat.s, m.x, m.y);
      } else if (nb() === 1 && debut) {
        var dx = e.clientX - debut.x, dy = e.clientY - debut.y;
        if (Math.abs(dx) + Math.abs(dy) > 6) bougé = true;
        if (etat.s > 1) { etat.x = debut.ex + dx; etat.y = debut.ey + dy; borner(); appliquer(); }
      }
    });
    function lever(e) {
      var existait = !!pts[e.pointerId];
      delete pts[e.pointerId];
      if (nb() === 1) { var k = Object.keys(pts)[0]; debut = { x: pts[k].x, y: pts[k].y, ex: etat.x, ey: etat.y }; }
      if (!existait || nb() > 0 || bougé) return;
      var maintenant = Date.now();
      if (e.target !== img) { fermer(); return; }          // appui hors du schéma : fermer
      if (maintenant - dernierTap < 320) {                   // double appui
        if (etat.s > 1) { etat.s = 1; borner(); appliquer(); } else { zoomer(2.5, e.clientX, e.clientY); }
        dernierTap = 0;
      } else { dernierTap = maintenant; }
    }
    fond.addEventListener('pointerup', lever);
    fond.addEventListener('pointercancel', function (e) { delete pts[e.pointerId]; });
    fond.addEventListener('wheel', function (e) { e.preventDefault(); zoomer(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX, e.clientY); }, { passive: false });

    document.body.appendChild(fond);
    document.addEventListener('keydown', surTouche);
  }

  document.addEventListener('click', function (e) {
    var el = e.target;
    if (el && el.classList && el.classList.contains('zoom-indice')) {
      var im = el.previousElementSibling;
      if (im && im.tagName === 'IMG') { e.preventDefault(); ouvrir(im.currentSrc || im.src, im.alt); }
      return;
    }
    if (!estSchema(el)) return;
    e.preventDefault();
    ouvrir(el.currentSrc || el.src, el.alt);
  }, true);

  // Pastille « Agrandir » sous chaque schéma : sans elle, l'élève ne saurait pas qu'il peut toucher l'image
  function ajouterIndices() {
    var liste = document.querySelectorAll('.message img[src*="' + PREFIXE + '"], .fiche-illustration img[src*="' + PREFIXE + '"], .fiche-corps img[src*="' + PREFIXE + '"]');
    for (var i = 0; i < liste.length; i++) {
      var im = liste[i];
      if (!estSchema(im)) continue;
      var suivant = im.nextElementSibling;
      if (suivant && suivant.classList.contains('zoom-indice')) continue;
      var p = document.createElement('span');
      p.className = 'zoom-indice'; p.setAttribute('role', 'button'); p.tabIndex = 0;
      p.textContent = '🔍 Agrandir le schéma';
      p.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); ev.target.click(); } });
      im.insertAdjacentElement('afterend', p);
    }
  }
  var planifie = false;
  function planifier() {
    if (planifie) return; planifie = true;
    requestAnimationFrame(function () { planifie = false; ajouterIndices(); });
  }
  new MutationObserver(planifier).observe(document.documentElement, { childList: true, subtree: true });
  planifier();

  // Curseur « loupe » sur les schémas concernés
  var st = document.createElement('style');
  st.textContent = '.message img[src*="' + PREFIXE + '"], .fiche-illustration img[src*="' + PREFIXE + '"], .fiche-corps img[src*="' + PREFIXE + '"]{cursor:zoom-in;}' +
    '.zoom-indice{display:block;width:max-content;max-width:100%;margin:-0.35rem auto 0.7rem;padding:5px 12px;border-radius:999px;background:#EFF6FF;color:#1E40AF;border:1px solid #BFDBFE;font:600 0.78rem system-ui,sans-serif;cursor:zoom-in;user-select:none;-webkit-user-select:none;}' +
    ':root[data-theme="dark"] .zoom-indice{background:#1E293B;color:#BFDBFE;border-color:#334155;}';
  document.head.appendChild(st);
})();
