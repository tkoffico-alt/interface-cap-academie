// ❖ 06/12/2026 (v3) : touches de fête (1er décembre → 6 janvier), sobres : à droite du logo une petite branche de sapin
// (boules, nœud rouge, étoiles dorées), à gauche « Joyeuses fêtes ». Dessins originaux, en SVG (aucune image à télécharger).
// La branche sert d'interrupteur (choix mémorisé). Rien derrière les cours ni les schémas. Le 7 janvier, tout disparaît seul.
// Aperçu hors période : ajouter ?fetes=1 à l'adresse.
(function () {
  'use strict';
  var maintenant = new Date(), m = maintenant.getMonth() + 1, j = maintenant.getDate();
  var enPeriode = (m === 12) || (m === 1 && j <= 6);
  var forcer = /[?&]fetes=1(&|$)/.test(location.search);
  if (!enPeriode && !forcer) return;

  var CLE = 'eduka_fetes_off';
  function lire() { try { return localStorage.getItem(CLE) === '1'; } catch (e) { return false; } }
  function ecrire(v) { try { if (v) localStorage.setItem(CLE, '1'); else localStorage.removeItem(CLE); } catch (e) {} }

  var css =
    '.fetes-btn{position:absolute;z-index:12;border:0;background:transparent;padding:0;margin:0;cursor:pointer;line-height:0;}' +
    '.fetes-btn:focus-visible{outline:2px solid #1D3FA8;outline-offset:2px;border-radius:8px;}' +
    '.fetes-btn.fetes-en-ligne{position:static;display:inline-block;vertical-align:middle;width:36px;height:36px;}' +
    '.fetes-btn .fetes-etoile-seule{display:none;color:#94A3B8;font-size:20px;line-height:44px;width:44px;opacity:.55;}' +
    'html.fetes-masque .fetes-btn svg{display:none;}' +
    'html.fetes-masque .fetes-btn .fetes-etoile-seule{display:block;}' +
    '.fetes-btn.fetes-en-ligne .fetes-etoile-seule{display:block;color:#D9A21B;opacity:1;line-height:36px;width:36px;font-size:18px;}' +
    'html.fetes-masque .fetes-btn.fetes-en-ligne .fetes-etoile-seule{color:#94A3B8;opacity:.55;}' +
    '.fetes-voeux{position:absolute;z-index:11;pointer-events:none;text-align:right;font-family:"Brush Script MT","Segoe Script","Lucida Handwriting",Georgia,serif;font-style:italic;font-weight:700;font-size:21px;line-height:1.05;color:#B3261E;white-space:nowrap;text-shadow:0 1px 0 rgba(255,255,255,.7);}' +
    'body.dark-theme .fetes-voeux{color:#F5D372;text-shadow:none;}' +
    'html:not(.fetes) .fetes-voeux{display:none;}' +
    '@keyframes fetes-scint{0%,100%{opacity:1}50%{opacity:.45}}' +
    'html.fetes .fetes-scint{animation:fetes-scint 3.4s ease-in-out infinite;}' +
    '.fetes-scint.d2{animation-delay:1.1s !important}.fetes-scint.d3{animation-delay:2.2s !important}' +
    '@media (prefers-reduced-motion:reduce){html.fetes .fetes-scint{animation:none}}' +
    '@media print{.fetes-btn,.fetes-voeux{display:none !important}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  var racine = document.documentElement;
  var bouton = null, voeux = null, logo = null;

  function etoile(x, y, r, cls) {
    var p = 'M' + x + ' ' + (y - r) + 'L' + (x + r * 0.28) + ' ' + (y - r * 0.28) + 'L' + (x + r) + ' ' + y + 'L' + (x + r * 0.28) + ' ' + (y + r * 0.28) +
      'L' + x + ' ' + (y + r) + 'L' + (x - r * 0.28) + ' ' + (y + r * 0.28) + 'L' + (x - r) + ' ' + y + 'L' + (x - r * 0.28) + ' ' + (y - r * 0.28) + 'Z';
    return '<path class="fetes-scint ' + (cls || '') + '" d="' + p + '" fill="#F2B705"/>';
  }
  function boule(x, y, r, couleur, clair, fil) {
    return '<line x1="' + x + '" y1="' + fil + '" x2="' + x + '" y2="' + (y - r) + '" stroke="#D4A62A" stroke-width="1"/>' +
      '<rect x="' + (x - 2.6) + '" y="' + (y - r - 3) + '" width="5.2" height="3.6" rx="1" fill="#D4A62A"/>' +
      '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + couleur + '"/>' +
      '<circle cx="' + (x - r * 0.35) + '" cy="' + (y - r * 0.38) + '" r="' + (r * 0.28) + '" fill="' + clair + '" opacity=".85"/>';
  }
  // Branche de sapin : tige légèrement courbe, aiguilles de part et d'autre, boules suspendues, nœud, étoiles
  function ornement() {
    var s = '<svg width="112" height="82" viewBox="0 0 112 82" aria-hidden="true">';
    var tige = [], N = 19, i, t, x, y;
    for (i = 0; i <= N; i++) { t = i / N; x = 4 + t * 100; y = 19 + 9 * Math.sin(t * 1.6) + t * 3; tige.push([x, y]); }
    s += '<path d="M' + tige.map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join('L') + '" stroke="#5E3B1E" stroke-width="2.2" fill="none" stroke-linecap="round"/>';
    for (i = 1; i <= N; i++) {
      x = tige[i][0]; y = tige[i][1]; var long = 16.5 - i * 0.62;
      s += '<path d="M' + x.toFixed(1) + ' ' + y.toFixed(1) + 'l' + (long * 0.55).toFixed(1) + ' ' + (-long).toFixed(1) + '" stroke="' + (i % 2 ? '#2E7D32' : '#3C9A44') + '" stroke-width="2.6" stroke-linecap="round"/>';
      s += '<path d="M' + x.toFixed(1) + ' ' + y.toFixed(1) + 'l' + (long * 0.5).toFixed(1) + ' ' + (long * 0.95).toFixed(1) + '" stroke="' + (i % 2 ? '#3C9A44' : '#2E7D32') + '" stroke-width="2.6" stroke-linecap="round"/>';
      s += '<path d="M' + x.toFixed(1) + ' ' + y.toFixed(1) + 'l' + (long * 1.05).toFixed(1) + ' ' + (-long * 0.25).toFixed(1) + '" stroke="#2A6F2E" stroke-width="2.2" stroke-linecap="round"/>';
    }
    s += boule(33, 55, 9, '#C0392B', '#F7B4AC', tige[6][1] + 6);
    s += boule(62, 60, 8, '#E0B040', '#FFF0B8', tige[11][1] + 8);
    s += boule(89, 50, 7, '#1B9AAA', '#B8F0F5', tige[16][1] + 8);
    s += '<g transform="translate(13 21)"><path d="M0 0 L-9 -6 L-9 6 Z" fill="#C0392B"/><path d="M0 0 L9 -6 L9 6 Z" fill="#C0392B"/><circle r="3.2" fill="#9E2A1F"/><path d="M-2 3 L-6 13 M2 3 L6 13" stroke="#C0392B" stroke-width="2.4" stroke-linecap="round"/></g>';
    s += etoile(105, 9, 5, '') + etoile(47, 72, 3.4, 'd2') + etoile(76, 38, 3, 'd3') + etoile(16, 66, 3, 'd3');
    return s + '</svg>';
  }

  function appliquer(actif) {
    racine.classList.toggle('fetes', actif);
    racine.classList.toggle('fetes-masque', !actif);
    if (bouton) {
      bouton.setAttribute('aria-pressed', actif ? 'true' : 'false');
      bouton.title = actif ? 'Masquer les décors de fête' : 'Remettre les décors de fête';
      bouton.setAttribute('aria-label', bouton.title);
    }
  }

  function placer() {
    if (!logo) return;
    var w = logo.offsetWidth, h = logo.offsetHeight;
    if (!w || !h) return;
    bouton.style.left = (logo.offsetLeft + w + 6) + 'px';
    bouton.style.top = (logo.offsetTop - 6) + 'px';
    voeux.style.right = 'calc(100% - ' + (logo.offsetLeft - 12) + 'px)';
    voeux.style.top = (logo.offsetTop + h / 2 - 22) + 'px';
  }

  function installer() {
    var hd = document.querySelector('header');
    if (!hd) return;
    bouton = document.createElement('button');
    bouton.type = 'button'; bouton.className = 'fetes-btn';
    bouton.addEventListener('click', function () { var actif = !racine.classList.contains('fetes'); ecrire(!actif); appliquer(actif); });

    logo = hd.querySelector('.logo-signature');
    var brand = logo && logo.closest('.brand');
    if (logo && brand) {
      if (getComputedStyle(brand).position === 'static') brand.style.position = 'relative';
      bouton.innerHTML = ornement() + '<span class="fetes-etoile-seule" aria-hidden="true">✦</span>';
      voeux = document.createElement('div');
      voeux.className = 'fetes-voeux'; voeux.setAttribute('aria-hidden', 'true');
      voeux.innerHTML = 'Joyeuses<br>fêtes';
      brand.appendChild(voeux); brand.appendChild(bouton);
      if (logo.complete) placer(); else logo.addEventListener('load', placer);
      window.addEventListener('resize', placer);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(placer);
      setTimeout(placer, 400);
    } else {
      // Pages sans logo image : une petite étoile seule, à droite du titre
      bouton.className += ' fetes-en-ligne';
      bouton.innerHTML = '<span class="fetes-etoile-seule fetes-scint" aria-hidden="true">✦</span>';
      hd.appendChild(bouton);
    }
    appliquer(!lire());
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', installer); else installer();
})();
