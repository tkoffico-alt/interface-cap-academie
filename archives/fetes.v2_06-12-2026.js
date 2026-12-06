// ❖ 06/12/2026 (v2) : touches de fête (1er décembre → 6 janvier), très discrètes : une guirlande de petits points
// colorés enroulée autour du logo, et une étoile qui scintille doucement à côté. Rien derrière les cours ni les schémas.
// L'étoile sert aussi d'interrupteur (choix mémorisé). Le 7 janvier, tout disparaît seul. Aperçu hors période : ?fetes=1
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
    '.fetes-etoile{position:absolute;z-index:12;width:44px;height:44px;border:0;background:transparent;color:#D9A21B;font-size:22px;line-height:1;cursor:pointer;border-radius:50%;padding:0;}' +
    '.fetes-etoile.fetes-en-ligne{position:static;display:inline-block;vertical-align:middle;width:36px;height:36px;font-size:18px;margin-left:2px;}' +
    'html.fetes .fetes-etoile{animation:fetes-scint 3.2s ease-in-out infinite;}' +
    'html.fetes-masque .fetes-etoile{color:#94A3B8;opacity:.5;}' +
    '@keyframes fetes-scint{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.6;transform:scale(.85)}}' +
    '@media (prefers-reduced-motion:reduce){html.fetes .fetes-etoile{animation:none}}' +
    '.fetes-etoile:focus-visible{outline:2px solid #1D3FA8;outline-offset:2px;}' +
    '.fetes-guirlande{position:absolute;pointer-events:none;z-index:11;overflow:visible;display:none;}' +
    'html.fetes .fetes-guirlande{display:block;}' +
    '@media print{.fetes-guirlande,.fetes-etoile{display:none !important}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  var racine = document.documentElement;
  var bouton = null, svg = null, logo = null;
  var COULEURS = ['#C0392B', '#E0B040', '#2E8B57', '#E0B040'];

  function appliquer(actif) {
    racine.classList.toggle('fetes', actif);
    racine.classList.toggle('fetes-masque', !actif);
    if (bouton) {
      bouton.setAttribute('aria-pressed', actif ? 'true' : 'false');
      bouton.title = actif ? 'Masquer les décors de fête' : 'Remettre les décors de fête';
      bouton.setAttribute('aria-label', bouton.title);
    }
  }

  // Guirlande : un fil doré + des points colorés qui suivent le contour arrondi du logo
  function dessiner() {
    if (!logo || !svg) return;
    var w = logo.offsetWidth, h = logo.offsetHeight;
    if (!w || !h) return;
    var marge = 6, W = w + 2 * marge, H = h + 2 * marge, r = 12;
    var perim = 2 * (W + H - 4 * r) + 2 * Math.PI * r;
    var pas = perim / Math.round(perim / 13);
    var rect = function (couleur, decal, largeur, dash) {
      return '<rect x="0" y="0" width="' + W + '" height="' + H + '" rx="' + r + '" fill="none" stroke="' + couleur + '" stroke-width="' + largeur + '"' +
        (dash ? ' stroke-linecap="round" stroke-dasharray="0.01 ' + (4 * pas).toFixed(2) + '" stroke-dashoffset="' + (-decal).toFixed(2) + '"' : '') + '/>';
    };
    var contenu = rect('#E0B040', 0, 1, false);
    for (var i = 0; i < 4; i++) contenu += rect(COULEURS[i], i * pas, 5.5, true);
    svg.setAttribute('width', W); svg.setAttribute('height', H); svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    svg.innerHTML = contenu;
    svg.style.left = (logo.offsetLeft - marge) + 'px';
    svg.style.top = (logo.offsetTop - marge) + 'px';
    if (bouton && !bouton.classList.contains('fetes-en-ligne')) {
      bouton.style.left = (logo.offsetLeft + w + marge - 4) + 'px';
      bouton.style.top = (logo.offsetTop - marge - 10) + 'px';
    }
  }

  function installer() {
    var h = document.querySelector('header');
    if (!h) return;
    bouton = document.createElement('button');
    bouton.type = 'button'; bouton.className = 'fetes-etoile'; bouton.textContent = '✦';
    bouton.addEventListener('click', function () { var actif = !racine.classList.contains('fetes'); ecrire(!actif); appliquer(actif); });

    logo = h.querySelector('.logo-signature');
    var brand = logo && logo.closest('.brand');
    if (logo && brand) {
      if (getComputedStyle(brand).position === 'static') brand.style.position = 'relative';
      svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('class', 'fetes-guirlande'); svg.setAttribute('aria-hidden', 'true');
      brand.appendChild(svg); brand.appendChild(bouton);
      if (logo.complete) dessiner(); else logo.addEventListener('load', dessiner);
      window.addEventListener('resize', dessiner);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(dessiner);
      setTimeout(dessiner, 400);
    } else {
      // Pages sans logo image : l'étoile seule, à droite du titre
      bouton.classList.add('fetes-en-ligne');
      h.appendChild(bouton);
    }
    appliquer(!lire());
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', installer); else installer();
})();
