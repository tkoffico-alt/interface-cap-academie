/* Compteur de visiteurs EdukaTchat (14/12/2026).
   Envoie à la passerelle : la page ouverte + un identifiant d'appareil ANONYME (le même que le reste du site).
   Aucun nom, aucun matricule, aucun contenu. Pour exclure ses propres visites d'un appareil : ouvrir une page avec ?stats=off
   (pour les reprendre : ?stats=on). Ne gêne jamais la page : toute erreur est ignorée. */
(function () {
  'use strict';
  var API = 'https://api.edukatchat.org/api/visite';

  /* Sur un appareil exclu du comptage (celui de l'administrateur), l'accueil affiche un petit lien « Stats » en bas de page.
     Les visiteurs ordinaires ne le voient jamais ; la page elle-même reste protégée par le code administrateur. */
  function lienStats() {
    try {
      var p = (location.pathname.split('/').pop() || '').replace(/\.html$/, '');
      if (p && p !== 'index') return;
      var pied = document.querySelector('footer');
      if (!pied) return;
      var d = document.createElement('div');
      d.style.cssText = 'margin-top:10px;font-size:.85em;';
      var a = document.createElement('a');
      a.href = 'stats-admin.html'; a.textContent = '\uD83D\uDCCA Stats (administrateur)';
      a.style.cssText = 'color:#94A3B8;text-decoration:underline;';
      d.appendChild(a); pied.appendChild(d);
    } catch (e) {}
  }

  try {
    var q = location.search || '';
    if (/[?&]stats=off(&|$)/.test(q)) localStorage.setItem('eduka_pas_de_stats', '1');
    if (/[?&]stats=on(&|$)/.test(q)) localStorage.removeItem('eduka_pas_de_stats');
    if (localStorage.getItem('eduka_pas_de_stats') === '1') { lienStats(); return; }
  } catch (e) { return; }
  if (/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) || /\.localhost$/.test(location.hostname)) return;

  var page = (location.pathname.split('/').pop() || '').replace(/\.html$/, '');
  if (!page || page === 'index') page = 'accueil';

  function appareil() {
    try {
      var d = localStorage.getItem('eduka_device_id');
      if (!d) {
        d = (window.crypto && crypto.randomUUID && crypto.randomUUID()) || ('dev-' + Date.now() + '-' + Math.random().toString(36).slice(2));
        localStorage.setItem('eduka_device_id', d);
      }
      return d;
    } catch (e) { return ''; }
  }

  /* D'où vient le visiteur ? Un lien peut être marqué ?src=whatsapp (ou facebook, google) ; sinon on lit la page d'origine. */
  function source() {
    try {
      var m = /[?&]src=([a-z]+)/.exec(location.search || '');
      if (m && /^(whatsapp|facebook|google|direct)$/.test(m[1])) return m[1];
      var r = document.referrer || '';
      if (!r) return 'direct';
      var h = new URL(r).hostname.toLowerCase();
      if (h === location.hostname) return 'direct';
      if (/(^|\.)(whatsapp\.com|wa\.me)$/.test(h)) return 'whatsapp';
      if (/(^|\.)(facebook\.com|fb\.com|fb\.me)$/.test(h)) return 'facebook';
      if (/(^|\.)google\./.test(h)) return 'google';
      return 'autre';
    } catch (e) { return 'direct'; }
  }

  /* ❖ 22/12/2026 — Filtre anti-robots : on ne compte ni les navigateurs pilotés par un programme (navigator.webdriver),
     ni les agents qui se déclarent robots. Un visiteur n'est compté qu'à son PREMIER GESTE (toucher, clic, défilement,
     touche) : un robot qui charge la page et repart sans rien faire n'est plus compté. */
  try {
    var ua = navigator.userAgent || '';
    if (navigator.webdriver === true || /bot|crawl|spider|slurp|headless|lighthouse|preview|phantom|selenium|puppeteer|playwright|monitor/i.test(ua)) return;
  } catch (e) {}

  var id = appareil();
  if (!id) return;
  var salle = '';
  try { salle = (new URLSearchParams(location.search).get('c') || '').slice(0, 40); } catch (e) {}
  var src = source();

  function envoyer(type, pageEnvoyee) {
    try {
      var p = pageEnvoyee || page;
      fetch(API, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, keepalive: true,
        body: JSON.stringify({ page: p, appareil: id, type: type, source: src, salle: p === 'salle' ? salle : '' })
      }).catch(function () {});
    } catch (e) {}
  }

  /* Espaces ouverts à l'intérieur de l'accueil (sas d'accès libre, Académie, ateliers, parents…) : on « écoute » les fonctions
     d'ouverture du site sans les modifier. Le signal dit seulement QUEL espace s'ouvre, jamais ce que la personne y écrit. */
  var ESPACE_DE = { sas: 'espace-sas', eleve: 'espace-academie', enseignant: 'espace-enseignant' };
  var MATIERE_DE = { maths: 'maths', physique: 'physique', tice: 'tice', svt: 'svt', francais: 'francais', philosophie: 'philosophie',
    histoire_geo: 'histoire-geo', edhc: 'edhc', anglais: 'anglais', espagnol: 'espagnol', allemand: 'allemand', musique: 'musique', arts_plastiques: 'arts-plastiques' };
  function ecouter(nom, calcul) {
    try {
      var f = window[nom];
      if (typeof f !== 'function') return;
      window[nom] = function () {
        try { [].concat(calcul.apply(null, arguments) || []).forEach(function (p) { if (p) envoyer('vue', p); }); } catch (e) {}
        return f.apply(this, arguments);
      };
    } catch (e) {}
  }
  if (page === 'accueil') {
    ecouter('openSpace', function (s) { return ESPACE_DE[s]; });
    ecouter('ouvrirParentsModal', function () { return 'espace-parents'; });
    ecouter('ouvrirAtelier', function () { return 'atelier-orateur'; });
    ecouter('ouvrirPhilo', function () { return 'atelier-philosophie'; });
    ecouter('ouvrirSciences', function () { return 'atelier-sciences'; });
    ecouter('ouvrirElan', function () { return 'atelier-elan'; });
    ecouter('ouvrirBoussole', function () { return 'boussole'; });
    ecouter('ouvrirBoussoleUniv', function () { return 'boussole-univ'; });
    ecouter('entrerDansLeChat', function (m) {
      var esp = '';
      try { esp = (typeof espaceActuel !== 'undefined') ? espaceActuel : ''; } catch (e) {}
      return [esp === 'sas' ? 'discussion-sas' : 'discussion-academie', MATIERE_DE[m] ? 'matiere-' + MATIERE_DE[m] : ''];
    });
  }

  /* Premier geste du visiteur : c'est alors seulement que la vue est envoyée, puis le « pouls ». */
  var GESTES = ['pointerdown', 'touchstart', 'keydown', 'wheel', 'scroll', 'mousemove'];
  var demarre = false;
  function demarrer() {
    if (demarre) return;
    demarre = true;
    GESTES.forEach(function (g) { window.removeEventListener(g, demarrer, true); });
    envoyer('vue');
    /* « Pouls » : une fois par minute tant que la page est visible, pendant 30 minutes au plus (sert au « en ligne maintenant »). */
    var n = 0;
    var minuterie = setInterval(function () {
      if (++n > 30) { clearInterval(minuterie); return; }
      if (document.visibilityState === 'visible') envoyer('pouls');
    }, 60000);
  }
  GESTES.forEach(function (g) { window.addEventListener(g, demarrer, { capture: true, passive: true }); });
})();
