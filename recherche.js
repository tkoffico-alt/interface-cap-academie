/* ❖ 13/12/2026 — Recherche guidée pour les élèves.
   Aucun texte rédigé par l'IA : des pistes (titre, court extrait, lien) venant de Vikidia, Lumni et Wikipédia. */
(function () {
  'use strict';
  var API = 'https://api.edukatchat.org/api/recherche/guidee';
  var HOTES = { 'vikidia.org': 'vikidia', 'lumni.fr': 'lumni', 'wikipedia.org': 'wikipedia' };
  var form = document.getElementById('r-form');
  var champ = document.getElementById('r-sujet');
  var bouton = document.getElementById('r-bouton');
  var zone = document.getElementById('r-resultats');
  var reste = document.getElementById('r-reste');
  var dernieresPistes = [];

  /* Retour au point de départ : arrivé depuis la Salle d'étude, « Retour » ramène dans CETTE salle (adresse d'origine
     avec son code), pas à l'accueil. Ailleurs, le retour reste l'accueil. */
  try {
    var ref = document.referrer || '';
    if (!ref || ref.indexOf(location.origin + '/salle.html') !== 0) { ref = sessionStorage.getItem('eduka_retour_salle') || ''; }
    if (ref && ref.indexOf(location.origin + '/salle.html') === 0) {
      var marque = document.querySelector('.marque'), bas = document.querySelector('.retour-bas');
      if (marque) { marque.href = ref; marque.textContent = '← Retour à la salle'; }
      if (bas) { bas.href = ref; bas.textContent = '← Retour à la salle d\u2019étude'; }
    }
  } catch (e) { /* jamais bloquant */ }

  function idAppareil() {
    try {
      var d = localStorage.getItem('eduka_device_id');
      if (!d) {
        d = (window.crypto && crypto.randomUUID && crypto.randomUUID()) || ('dev-' + Date.now() + '-' + Math.random().toString(36).slice(2));
        localStorage.setItem('eduka_device_id', d);
      }
      return d;
    } catch (e) { return ''; }
  }
  function famille(url) {
    try {
      var u = new URL(url);
      if (u.protocol !== 'https:') return '';
      var h = u.hostname.toLowerCase();
      for (var d in HOTES) { if (h === d || h.slice(-(d.length + 1)) === '.' + d) return HOTES[d]; }
    } catch (e) {}
    return '';
  }
  function el(tag, classe, texte) {
    var e = document.createElement(tag);
    if (classe) e.className = classe;
    if (texte) e.textContent = texte;
    return e;
  }
  function message(texte) {
    zone.textContent = '';
    zone.appendChild(el('p', 'r-msg', texte));
  }
  function majReste(n) {
    if (typeof n !== 'number') return;
    reste.hidden = false;
    reste.textContent = n === 0 ? "Plus de recherche aujourd'hui" : (n === 1 ? "Il te reste 1 recherche aujourd'hui" : 'Il te reste ' + n + " recherches aujourd'hui");
  }
  function afficher(pistes) {
    zone.textContent = '';
    dernieresPistes = [];
    var liste = el('ul', 'r-liste');
    pistes.forEach(function (p) {
      var fam = famille(p.url);
      if (!fam) return;
      dernieresPistes.push(p);
      var li = el('li', 'r-piste');
      li.appendChild(el('span', 'r-site s-' + fam, p.site));
      var a = el('a', 'r-titre', p.titre || p.url);
      a.href = p.url; a.target = '_blank'; a.rel = 'noopener noreferrer';
      li.appendChild(a);
      if (p.extrait) li.appendChild(el('p', 'r-extrait', p.extrait));
      liste.appendChild(li);
    });
    if (!dernieresPistes.length) { message("Je n'ai rien trouvé sur ce sujet. Essaie avec d'autres mots, par exemple un mot plus simple."); return; }
    zone.appendChild(liste);
    var c = el('div', 'r-conseil');
    c.appendChild(el('strong', '', 'Pour ton exposé'));
    var ol = el('ol');
    ['Lis les pages ci-dessus.', 'Écris avec tes propres mots, sans copier-coller.', 'Note tes sources à la fin de ton exposé.'].forEach(function (t) { ol.appendChild(el('li', '', t)); });
    c.appendChild(ol);
    var b = el('button', 'btn btn-sec', 'Copier mes sources');
    b.type = 'button';
    b.addEventListener('click', function () {
      var t = 'Sources :\n' + dernieresPistes.map(function (p) { return '- ' + p.site + ' : ' + (p.titre || '') + ' — ' + p.url; }).join('\n');
      var fin = function () { b.textContent = 'Sources copiées'; setTimeout(function () { b.textContent = 'Copier mes sources'; }, 2500); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(fin, function () { b.textContent = 'Copie impossible'; });
      else b.textContent = 'Copie impossible';
    });
    c.appendChild(b);
    zone.appendChild(c);
  }

  /* Un sujet de 2 à 4 mots qui commencent tous par une majuscule ressemble à un nom de personne : on demande
     confirmation au lieu de refuser (Victor Hugo, Houphouët-Boigny, La Révolution Française sont de vrais sujets). */
  function ressembleNom(s) {
    var mots = s.match(/[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ'’\-]*/g) || [];
    return mots.length >= 2 && mots.length <= 4 && mots.every(function (w) { return /^[A-ZÀ-ÖØ-Þ]/.test(w); });
  }
  function demanderConfirmation(sujet) {
    zone.textContent = '';
    var c = el('div', 'r-msg r-confirme');
    c.appendChild(el('strong', '', 'Est-ce bien un sujet ?'));
    c.appendChild(el('p', '', 'Un personnage célèbre, un pays, un événement ou une notion : oui. Une personne de ton entourage (camarade, voisin, toi) : non.'));
    var oui = el('button', 'btn', 'Oui, c\u2019est un sujet'); oui.type = 'button';
    var non = el('button', 'btn btn-sec', 'Je corrige'); non.type = 'button';
    oui.addEventListener('click', function () { lancer(sujet.toLocaleLowerCase('fr')); });
    non.addEventListener('click', function () { zone.textContent = ''; champ.focus(); champ.select(); });
    var rang = el('div', 'r-confirme-boutons'); rang.appendChild(oui); rang.appendChild(non);
    c.appendChild(rang);
    zone.appendChild(c);
  }

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var sujet = champ.value.replace(/\s+/g, ' ').trim();
    if (sujet.length < 3) { message('Écris un sujet un peu plus précis.'); return; }
    if (ressembleNom(sujet)) { demanderConfirmation(sujet); return; }
    lancer(sujet);
  });

  function lancer(sujet) {
    bouton.disabled = true; bouton.textContent = 'Recherche…';
    message('Recherche en cours…');
    fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sujet: sujet, device_id: idAppareil() }) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { return { ok: r.ok, d: d }; }); })
      .then(function (x) {
        var d = x.d || {};
        if (d.status === 'success') { afficher(d.resultats || []); majReste(d.restantes); }
        else if (d.status) { message(d.message || 'Recherche impossible pour le moment.'); majReste(d.restantes); }
        else message(typeof d.detail === 'string' ? d.detail : 'Recherche impossible pour le moment.');
      })
      .catch(function () { message('Le réseau est instable. Réessaie dans un instant.'); })
      .then(function () { bouton.disabled = false; bouton.textContent = 'Chercher'; });
  }
})();
