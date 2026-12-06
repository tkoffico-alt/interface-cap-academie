// ❖ 06/12/2026 (v4) : habillage de fête (1er décembre → 6 janvier) d'après la maquette de Constant : branches de sapin avec
// boules dorées et argentées dans les deux coins de l'en-tête, « Joyeuses fêtes » en écriture dorée au-dessus du logo.
// Images : fetes-gauche.webp, fetes-droite.webp, fetes-voeux.webp (≈ 10 Ko chacune). Pas d'animation.
// Un appui sur « Joyeuses fêtes » masque tout (choix mémorisé) ; il reste une petite étoile pour tout remettre.
// Le 7 janvier, tout disparaît seul. Aperçu hors période : ajouter ?fetes=1 à l'adresse.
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
    'html.fetes.fetes-logo header::before,html.fetes.fetes-logo header::after{content:"";position:absolute;top:0;height:min(100%,36vw);aspect-ratio:205/300;width:auto;pointer-events:none;z-index:0;background-repeat:no-repeat;background-size:100% 100%;}' +
    'html.fetes.fetes-logo header::before{left:0;background-image:url(fetes-gauche.webp);}' +
    'html.fetes.fetes-logo header::after{right:0;background-image:url(fetes-droite.webp);}' +
    'html.fetes.fetes-logo header .brand{position:relative;z-index:1;}' +
    'body.dark-theme header::before,body.dark-theme header::after{display:none !important;}' +
    '.fetes-btn{border:0;background:transparent;padding:0;margin:0;cursor:pointer;line-height:0;}' +
    '.fetes-btn:focus-visible{outline:2px solid #1D3FA8;outline-offset:3px;border-radius:8px;}' +
    '.fetes-btn img{height:30px;width:auto;display:block;}' +
    'body.dark-theme .fetes-btn img{filter:brightness(1.3) saturate(1.1);}' +
    '.fetes-btn .fetes-etoile-seule{display:none;font-size:20px;line-height:44px;width:44px;color:#94A3B8;opacity:.6;}' +
    'html.fetes-masque .fetes-btn{position:absolute;top:-6px;right:-30px;z-index:12;}' +
    'html.fetes-masque .fetes-btn img{display:none;}' +
    'html.fetes-masque .fetes-btn .fetes-etoile-seule{display:block;}' +
    '.fetes-btn.fetes-en-ligne{position:static !important;display:inline-block;width:36px;height:36px;}' +
    '.fetes-btn.fetes-en-ligne .fetes-etoile-seule{display:block;color:#D9A21B;opacity:1;line-height:36px;width:36px;font-size:18px;}' +
    'html.fetes-masque .fetes-btn.fetes-en-ligne .fetes-etoile-seule{color:#94A3B8;opacity:.6;}' +
    '@media (max-width:480px){.fetes-btn img{height:26px;}}' +
    '@media print{html.fetes header::before,html.fetes header::after,.fetes-btn{display:none !important}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  var racine = document.documentElement, bouton = null;

  function appliquer(actif) {
    racine.classList.toggle('fetes', actif);
    racine.classList.toggle('fetes-masque', !actif);
    if (bouton) {
      bouton.setAttribute('aria-pressed', actif ? 'true' : 'false');
      bouton.title = actif ? 'Masquer les décors de fête' : 'Remettre les décors de fête';
      bouton.setAttribute('aria-label', bouton.title);
    }
  }

  function installer() {
    var hd = document.querySelector('header');
    if (!hd) return;
    bouton = document.createElement('button');
    bouton.type = 'button'; bouton.className = 'fetes-btn';
    bouton.addEventListener('click', function () { var actif = !racine.classList.contains('fetes'); ecrire(!actif); appliquer(actif); });

    var logo = hd.querySelector('.logo-signature');
    var brand = logo && logo.closest('.brand');
    if (brand) {
      racine.classList.add('fetes-logo');
      if (getComputedStyle(hd).position === 'static') hd.style.position = 'relative';
      if (getComputedStyle(brand).position === 'static') brand.style.position = 'relative';
      bouton.innerHTML = '<img src="fetes-voeux.webp" alt="Joyeuses fêtes" decoding="async"><span class="fetes-etoile-seule" aria-hidden="true">✦</span>';
      brand.insertBefore(bouton, brand.firstChild);
    } else {
      // Pages sans logo image : une petite étoile seule, à droite du titre
      bouton.className += ' fetes-en-ligne';
      bouton.innerHTML = '<span class="fetes-etoile-seule" aria-hidden="true">✦</span>';
      hd.appendChild(bouton);
    }
    appliquer(!lire());
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', installer); else installer();
})();
