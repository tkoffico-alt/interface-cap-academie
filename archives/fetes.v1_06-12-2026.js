// ❖ 06/12/2026 : touches de fête (1er décembre → 6 janvier), sobres : filet doré sous l'en-tête, petite guirlande
// de points colorés, étoile qui scintille doucement. Aucun décor derrière les cours ni les schémas.
// L'élève peut tout masquer avec l'étoile (choix mémorisé). Rien à faire pour le retirer : le 7 janvier, tout disparaît seul.
(function () {
  'use strict';
  var maintenant = new Date(), m = maintenant.getMonth() + 1, j = maintenant.getDate();
  var enPeriode = (m === 12) || (m === 1 && j <= 6);
  var forcer = /[?&]fetes=1(&|$)/.test(location.search);   // aperçu : ajouter ?fetes=1 à l'adresse
  if (!enPeriode && !forcer) return;

  var CLE = 'eduka_fetes_off';
  function lire() { try { return localStorage.getItem(CLE) === '1'; } catch (e) { return false; } }
  function ecrire(v) { try { if (v) localStorage.setItem(CLE, '1'); else localStorage.removeItem(CLE); } catch (e) {} }

  var css =
    'html.fetes header{position:relative;border-bottom:2px solid #E0B040 !important;}' +
    'html.fetes header::after{content:"";position:absolute;left:0;right:0;bottom:-9px;height:8px;pointer-events:none;z-index:11;' +
      'background:' +
      'radial-gradient(circle at 6px 4px,#C0392B 2.6px,transparent 3.2px) 0 0/48px 8px repeat-x,' +
      'radial-gradient(circle at 18px 4px,#E0B040 2.6px,transparent 3.2px) 0 0/48px 8px repeat-x,' +
      'radial-gradient(circle at 30px 4px,#2E8B57 2.6px,transparent 3.2px) 0 0/48px 8px repeat-x,' +
      'radial-gradient(circle at 42px 4px,#E0B040 2.6px,transparent 3.2px) 0 0/48px 8px repeat-x;}' +
    '.fetes-etoile{display:none;position:absolute;right:10px;top:50%;transform:translateY(-50%);z-index:12;' +
      'width:44px;height:44px;border:0;background:transparent;color:#D9A21B;font-size:22px;line-height:1;cursor:pointer;border-radius:50%;}' +
    'html.fetes .fetes-etoile, html.fetes-masque .fetes-etoile{display:block;}' +
    'html.fetes-masque .fetes-etoile{color:#94A3B8;opacity:.55;}' +
    'html.fetes .fetes-etoile{animation:fetes-scint 3.2s ease-in-out infinite;}' +
    '@keyframes fetes-scint{0%,100%{opacity:1;transform:translateY(-50%) scale(1)}50%{opacity:.6;transform:translateY(-50%) scale(.88)}}' +
    '@media (prefers-reduced-motion:reduce){html.fetes .fetes-etoile{animation:none}}' +
    '.fetes-etoile:focus-visible{outline:2px solid #1D3FA8;outline-offset:2px;}' +
    '@media print{html.fetes header::after,.fetes-etoile{display:none !important}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  var racine = document.documentElement;
  function appliquer(actif) {
    racine.classList.toggle('fetes', actif);
    racine.classList.toggle('fetes-masque', !actif);
    var b = document.querySelector('.fetes-etoile');
    if (b) {
      b.setAttribute('aria-pressed', actif ? 'true' : 'false');
      b.title = actif ? 'Masquer les décors de fête' : 'Remettre les décors de fête';
      b.setAttribute('aria-label', b.title);
    }
  }
  function installer() {
    var h = document.querySelector('header');
    if (!h) return;
    if (getComputedStyle(h).position === 'static') h.style.position = 'relative';
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'fetes-etoile'; b.textContent = '✦';
    b.addEventListener('click', function () { var actif = !racine.classList.contains('fetes'); ecrire(!actif); appliquer(actif); });
    h.appendChild(b);
    appliquer(!lire());
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', installer); else installer();
})();
