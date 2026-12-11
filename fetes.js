// ❖ 06/12/2026 (v4) : habillage de fête (1er décembre → 6 janvier) d'après la maquette de Constant : branches de sapin avec
// boules dorées et argentées dans les deux coins de l'en-tête, « Joyeuses fêtes » en écriture dorée au-dessus du logo.
// Images : fetes-gauche.webp, fetes-droite.webp, fetes-voeux.webp (≈ 10 Ko chacune). Pas d'animation.
// Un appui sur « Joyeuses fêtes » masque tout (choix mémorisé) ; il reste une petite étoile pour tout remettre.
// Le 7 janvier, le décor disparaît seul et l'en-tête bleu reste (11/12/2026). Aperçu hors période : ajouter ?fetes=1 à l'adresse.
(function () {
  'use strict';
  // ❖ 11/12/2026 : l'en-tête bleu nuit à liseré doré RESTE toute l'année (décor de fête retiré le 7 janvier, bleu conservé).
  (function () {
    var hd0 = document.querySelector('header');
    if (!hd0 || !hd0.querySelector('.logo-signature')) return;
    document.documentElement.classList.add('entete-bleu');
    var cb =
      'html.entete-bleu header{background:radial-gradient(ellipse at 50% 55%,rgba(70,110,230,.34) 0%,rgba(70,110,230,0) 62%),linear-gradient(180deg,#10246A 0%,#0B1A55 55%,#081240 100%) !important;-webkit-backdrop-filter:none;backdrop-filter:none;border-bottom:3px solid #D9B45E !important;box-shadow:0 14px 30px -12px rgba(8,18,64,.6) !important;}' +
      'html.entete-bleu body.dark-theme header{background:radial-gradient(ellipse at 50% 55%,rgba(60,90,200,.24) 0%,rgba(60,90,200,0) 62%),linear-gradient(180deg,#0A1750 0%,#071039 55%,#050B2A 100%) !important;}' +
      'html.entete-bleu header .brand-text h1,html.entete-bleu header .brand-text h1 span,html.entete-bleu header .brand-text p{color:#FFFFFF !important;}' +
      'html.entete-bleu header .brand-text h1 .logo-eduka,html.entete-bleu header .brand-text h1 .logo-chat,html.entete-bleu header .brand-text h1 .logo-t{color:#FFFFFF !important;-webkit-text-fill-color:#FFFFFF !important;text-shadow:0 1px 8px rgba(5,11,42,.55);}' +
      'html.entete-bleu header .logo-t svg,html.entete-bleu header .logo-t svg *{fill:#FFFFFF !important;}' +
      'html.entete-bleu header .marque-tm{color:#F3D58C !important;}';
    var sb = document.createElement('style'); sb.textContent = cb; document.head.appendChild(sb);
  })();

  var maintenant = new Date(), m = maintenant.getMonth() + 1, j = maintenant.getDate();
  var enPeriode = (m === 12) || (m === 1 && j <= 6);
  var forcer = /[?&]fetes=1(&|$)/.test(location.search);
  if (!enPeriode && !forcer) return;

  var CLE = 'eduka_fetes_off';
  function lire() { try { return localStorage.getItem(CLE) === '1'; } catch (e) { return false; } }
  function ecrire(v) { try { if (v) localStorage.setItem(CLE, '1'); else localStorage.removeItem(CLE); } catch (e) {} }

  var css =
    'html.fetes.fetes-logo header::before,html.fetes.fetes-logo header::after{content:"";position:absolute;top:0;height:min(100%,36vw);aspect-ratio:205/300;width:auto;pointer-events:none;z-index:0;background-repeat:no-repeat;background-size:100% 100%;}' +
    'html.fetes.fetes-logo header::before{left:0;background-image:url(fetes-gauche-v2.webp?v=2);}' +
    'html.fetes.fetes-logo header::after{right:0;background-image:url(fetes-droite-v2.webp?v=2);}' +
    'html.fetes.fetes-logo header .brand{position:relative;z-index:1;}' +
    'html.fetes.fetes-logo header{background:radial-gradient(circle 46px at 14% 78%,rgba(255,214,140,.30) 0,rgba(255,214,140,.16) 60%,rgba(255,214,140,0) 100%),radial-gradient(circle 30px at 27% 22%,rgba(255,214,140,.22) 0,rgba(255,214,140,0) 100%),radial-gradient(circle 54px at 36% 84%,rgba(140,170,255,.20) 0,rgba(140,170,255,0) 100%),radial-gradient(circle 38px at 71% 26%,rgba(255,214,140,.20) 0,rgba(255,214,140,0) 100%),radial-gradient(circle 50px at 84% 80%,rgba(255,214,140,.26) 0,rgba(255,214,140,.12) 60%,rgba(255,214,140,0) 100%),radial-gradient(circle 26px at 93% 46%,rgba(255,214,140,.22) 0,rgba(255,214,140,0) 100%),radial-gradient(ellipse at 50% 55%,rgba(70,110,230,.34) 0%,rgba(70,110,230,0) 62%),linear-gradient(180deg,#10246A 0%,#0B1A55 55%,#081240 100%) !important;-webkit-backdrop-filter:none;backdrop-filter:none;border-bottom:3px solid #D9B45E !important;box-shadow:0 14px 30px -12px rgba(8,18,64,.6) !important;}' +
    'html.fetes.fetes-logo body.dark-theme header{background:radial-gradient(circle 46px at 14% 78%,rgba(255,214,140,.30) 0,rgba(255,214,140,.16) 60%,rgba(255,214,140,0) 100%),radial-gradient(circle 30px at 27% 22%,rgba(255,214,140,.22) 0,rgba(255,214,140,0) 100%),radial-gradient(circle 54px at 36% 84%,rgba(140,170,255,.20) 0,rgba(140,170,255,0) 100%),radial-gradient(circle 38px at 71% 26%,rgba(255,214,140,.20) 0,rgba(255,214,140,0) 100%),radial-gradient(circle 50px at 84% 80%,rgba(255,214,140,.26) 0,rgba(255,214,140,.12) 60%,rgba(255,214,140,0) 100%),radial-gradient(circle 26px at 93% 46%,rgba(255,214,140,.22) 0,rgba(255,214,140,0) 100%),radial-gradient(ellipse at 50% 55%,rgba(60,90,200,.24) 0%,rgba(60,90,200,0) 62%),linear-gradient(180deg,#0A1750 0%,#071039 55%,#050B2A 100%) !important;}' +
    'html.fetes.fetes-logo header .brand-text h1,html.fetes.fetes-logo header .brand-text h1 span,html.fetes.fetes-logo header .brand-text p{color:#FFFFFF !important;}' +
    'html.fetes.fetes-logo header .brand-text h1 .logo-eduka,html.fetes.fetes-logo header .brand-text h1 .logo-chat,html.fetes.fetes-logo header .brand-text h1 .logo-t{color:#FFFFFF !important;-webkit-text-fill-color:#FFFFFF !important;text-shadow:0 1px 8px rgba(5,11,42,.55);}' +
    'html.fetes.fetes-logo header .logo-t svg,html.fetes.fetes-logo header .logo-t svg *{fill:#FFFFFF !important;}' +
    'html.fetes.fetes-logo header .marque-tm{color:#F3D58C !important;}' +
    'html.fetes.fetes-logo header .fetes-btn img{filter:brightness(2.4) saturate(.8) drop-shadow(0 0 7px rgba(255,214,140,.65)) !important;}' +
    
    '.fetes-etincelles{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:0;display:none;}' +
    'html.fetes.fetes-logo .fetes-etincelles{display:block;}' +
    '.fetes-et{position:absolute;color:#FFE7AE;text-shadow:0 0 5px rgba(255,226,150,1),0 0 12px rgba(255,200,100,.85),0 0 22px rgba(255,190,90,.5);line-height:1;opacity:.35;animation:fetes-tw 3.6s ease-in-out infinite;}' +
    '.fetes-bk{position:absolute;border-radius:50%;background:radial-gradient(circle,rgba(255,244,214,.95) 0,rgba(255,214,140,.5) 45%,rgba(255,214,140,0) 70%);opacity:.5;animation:fetes-bk 6s ease-in-out infinite;}' +
    '@keyframes fetes-tw{0%,100%{opacity:.25;transform:scale(.75) rotate(0deg)}50%{opacity:1;transform:scale(1.25) rotate(18deg)}}' +
    '@keyframes fetes-bk{0%,100%{opacity:.3}50%{opacity:.85}}' +
    '@media (prefers-reduced-motion:reduce){.fetes-et{animation:none;opacity:.6}.fetes-bk{animation:none;opacity:.45}}' +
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
      var cadre = document.createElement('div'); cadre.className = 'fetes-etincelles'; cadre.setAttribute('aria-hidden', 'true');
      // [gauche %, haut %, taille px, délai s, type] : réparties autour des coins, jamais sur le texte
      [[6, 18, 13, 0, 'e'], [20, 12, 9, 1.4, 'e'], [14, 62, 11, 2.2, 'e'], [28, 40, 8, 0.7, 'e'], [78, 15, 10, 1.1, 'e'], [90, 38, 13, 2.6, 'e'], [84, 72, 9, 0.4, 'e'], [70, 55, 7, 1.9, 'e'], [34, 18, 8, 3.1, 'e'], [66, 24, 8, 0.9, 'e'], [8, 45, 9, 1.7, 'e'], [95, 62, 10, 2.9, 'e'],
       [3, 78, 46, 0.5, 'b'], [26, 74, 34, 2.1, 'b'], [93, 16, 40, 1.2, 'b'], [76, 80, 30, 3, 'b']].forEach(function (d) {
        var el = document.createElement('span');
        el.className = d[4] === 'e' ? 'fetes-et' : 'fetes-bk';
        el.style.left = d[0] + '%'; el.style.top = d[1] + '%';
        if (d[4] === 'e') { el.style.fontSize = d[2] + 'px'; el.textContent = '✦'; } else { el.style.width = el.style.height = d[2] + 'px'; }
        el.style.animationDelay = d[3] + 's';
        cadre.appendChild(el);
      });
      hd.insertBefore(cadre, hd.firstChild);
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
