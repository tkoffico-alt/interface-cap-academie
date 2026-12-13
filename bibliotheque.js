/* Ma bibliothèque — fiches enregistrées par l'enseignant. Tout texte venant du serveur est inséré avec textContent. */
(function () {
  'use strict';
  var API = 'https://api.edukatchat.org/api/bibliotheque';
  var etat = { sceau: '', fiches: [], courante: null, onglet: '' };
  var NOMS_OUTILS = { atelier: 'Atelier des Évaluations', forge: 'Forge des Leçons', cabinet: 'Cabinet d’Étude', forge_primaire: 'Forge (primaire)', cabinet_primaire: 'Cabinet (primaire)' };

  var NOMS_OUTILS_COURTS = { atelier: 'l’Atelier des Évaluations', forge: 'la Forge des Leçons', cabinet: 'le Cabinet d’Étude', forge_primaire: 'la Forge (primaire)', cabinet_primaire: 'le Cabinet (primaire)' };
  function $(id) { return document.getElementById(id); }
  function lire(c) { try { return localStorage.getItem(c) || ''; } catch (e) { return ''; } }
  function el(balise, classe, texte) {
    var e = document.createElement(balise);
    if (classe) e.className = classe;
    if (texte !== undefined) e.textContent = texte;
    return e;
  }
  function ecran(nom) {
    ['chargement', 'erreur', 'liste', 'fiche', 'titres'].forEach(function (n) { $('ecran-' + n).classList.toggle('cache', n !== nom); });
    window.scrollTo(0, 0);
    suivreEcran(nom);
  }
  // ❖ 11/12/2026 : chaque écran (liste, fiche…) ajoute une étape à l'historique ; « Retour » et le bouton retour du téléphone
  // reviennent d'abord à l'écran précédent, puis seulement à la page d'où l'élève venait.
  var _ecranVu = false;
  function suivreEcran(nom) {
    if (nom === 'chargement' || nom === 'erreur') return;
    try {
      var st = history.state;
      if (!_ecranVu || !st || st.e === undefined) { history.replaceState({ e: nom, n: 0 }, ''); _ecranVu = true; }
      else if (st.e !== nom) history.pushState({ e: nom, n: (st.n || 0) + 1 }, '');
    } catch (x) { /* jamais bloquant */ }
  }
  document.addEventListener('click', function (ev) {
    var t = ev.target && ev.target.closest ? ev.target.closest('#btn-retour-app, .retour-bas, #btn-retour-liste') : null;
    if (t && history.state && history.state.n > 0) { ev.preventDefault(); ev.stopImmediatePropagation(); history.back(); }
  }, true);
  window.addEventListener('popstate', function (ev) {
    var st = ev.state || {};
    try { history.replaceState({ e: 'liste', n: st.n || 0 }, ''); } catch (x) {}
    chargerListe();
  });
  function erreur(titre, texte) { $('erreur-titre').textContent = titre; $('erreur-texte').textContent = texte; ecran('erreur'); }
  function appel(chemin, corps) {
    if (etat.apercu) return Promise.resolve({ ok: false, statut: 0, donnees: {} }); // aperçu : aucun appel au serveur
    var complet = Object.assign({ matricule: etat.sceau }, corps || {});
    return fetch(API + chemin, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(complet) }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) { return { ok: r.ok, statut: r.status, donnees: d }; });
    }).catch(function () { return { ok: false, statut: 0, donnees: {} }; });
  }
  function messageErreur(res) {
    if (res.statut === 0) return 'Connexion impossible. Vérifiez votre connexion et réessayez.';
    if (res.statut === 404) return 'Cet espace est réservé aux enseignants (code ENS-). Si vous êtes élève, vous rejoignez une séance avec le lien donné par votre enseignant.';
    if (res.statut === 429) return 'Trop de demandes. Réessayez dans une minute.';
    var d = res.donnees && res.donnees.detail;
    return typeof d === 'string' ? d : 'Une erreur est survenue. Réessayez.';
  }
  function dateCourte(s) { return String(s || '').slice(0, 10).split('-').reverse().join('/'); }

  /* ---------- Rendu Markdown sûr (DOM, jamais innerHTML) ---------- */
  function inline(parent, texte) {
    var morceaux = texte.split(/(\*\*[^*]+\*\*|\*[^*\s][^*]*\*)/g);
    morceaux.forEach(function (m) {
      if (!m) return;
      if (/^\*\*[^*]+\*\*$/.test(m)) parent.appendChild(el('strong', '', m.slice(2, -2)));
      else if (/^\*[^*]+\*$/.test(m)) parent.appendChild(el('em', '', m.slice(1, -1)));
      else parent.appendChild(document.createTextNode(m));
    });
  }
  function cellules(ligne) { return ligne.replace(/^\s*\|/, '').replace(/\|\s*$/, '').split('|').map(function (c) { return c.trim(); }); }
  function rendre(markdown, conteneur) {
    conteneur.textContent = '';
    var lignes = String(markdown || '').split('\n');
    var i = 0, liste = null, typeListe = '';
    function fermerListe() { liste = null; typeListe = ''; }
    while (i < lignes.length) {
      var l = lignes[i], t = l.trim();
      if (!t) { fermerListe(); i++; continue; }
      var m;
      if ((m = /^(#{1,4})\s+(.*)$/.exec(t))) { fermerListe(); var h = el('h' + Math.min(m[1].length + 1, 4)); inline(h, m[2]); conteneur.appendChild(h); i++; continue; }
      if (/^(-{3,}|\*{3,})$/.test(t)) { fermerListe(); conteneur.appendChild(el('hr')); i++; continue; }
      if (t.charAt(0) === '|' && i + 1 < lignes.length && /^\s*\|?[\s:\-|]+\|?\s*$/.test(lignes[i + 1]) && lignes[i + 1].indexOf('-') >= 0) {
        fermerListe();
        var table = el('table', 'tableau-suivi'), tete = el('tr');
        cellules(t).forEach(function (c) { var th = el('th'); inline(th, c); tete.appendChild(th); });
        table.appendChild(tete); i += 2;
        while (i < lignes.length && lignes[i].trim().charAt(0) === '|') {
          var tr = el('tr'); cellules(lignes[i].trim()).forEach(function (c) { var td = el('td'); inline(td, c); tr.appendChild(td); });
          table.appendChild(tr); i++;
        }
        var enveloppe = el('div', 'tableau-defil'); enveloppe.appendChild(table); conteneur.appendChild(enveloppe); continue;
      }
      if ((m = /^([-*•])\s+(.*)$/.exec(t)) || (m = /^(\d+)[.)]\s+(.*)$/.exec(t))) {
        var ordonnee = /\d/.test(m[1]);
        if (!liste || typeListe !== (ordonnee ? 'ol' : 'ul')) { typeListe = ordonnee ? 'ol' : 'ul'; liste = el(typeListe); conteneur.appendChild(liste); }
        var li = el('li'); inline(li, m[2]); liste.appendChild(li); i++; continue;
      }
      fermerListe();
      var p = el('p'); inline(p, t); conteneur.appendChild(p); i++;
    }
  }

  /* ---------- Fiche avec sa mise en page d'origine (HTML nettoyé, isolé dans un Shadow DOM) ---------- */
  var BALISES_INTERDITES = /^(script|style|link|meta|base|iframe|object|embed|form|input|textarea|select|button|frame|frameset|applet|template|noscript)$/i;
  function urlSure(v, cible) {
    v = String(v || '').trim();
    if (cible === 'href') return /^(https?:|mailto:|#)/i.test(v);
    return /^(https:|data:image\/(png|jpe?g|gif|webp|svg\+xml);|\/|\.\/|[a-z0-9_\-]+\/|#)/i.test(v) || /^[a-z0-9_\-.]+\.(png|jpe?g|gif|webp|svg)$/i.test(v);
  }
  function assainir(html) {
    var doc = new DOMParser().parseFromString('<!doctype html><body>' + html, 'text/html');
    var aSupprimer = [];
    doc.body.querySelectorAll('*').forEach(function (n) {
      if (BALISES_INTERDITES.test(n.localName)) { aSupprimer.push(n); return; }
      Array.prototype.slice.call(n.attributes).forEach(function (a) {
        var nom = a.name.toLowerCase();
        if (nom.indexOf('on') === 0) { n.removeAttribute(a.name); return; }
        if (nom === 'href' || nom === 'xlink:href') { if (!urlSure(a.value, 'href')) n.removeAttribute(a.name); return; }
        if (nom === 'src' || nom === 'srcset' || nom === 'poster' || nom === 'action' || nom === 'formaction') { if (nom !== 'src' || !urlSure(a.value, 'src')) n.removeAttribute(a.name); return; }
        if (nom === 'style' && /expression\s*\(|javascript:|@import/i.test(a.value)) n.removeAttribute(a.name);
      });
    });
    aSupprimer.forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); });
    return doc.body;
  }
  function rendreHtml(html, conteneur) {
    conteneur.textContent = '';
    var hote = el('div', 'fiche-html-hote');
    conteneur.appendChild(hote);
    var ombre = hote.attachShadow({ mode: 'open' });
    ['https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.css', 'style.css?v=lib'].forEach(function (href) {
      var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = href; ombre.appendChild(l);
    });
    var st = document.createElement('style');
    st.textContent = ':host{display:block} .fiche-zone{background:#fff;color:#0F172A;padding:14px;border-radius:12px;overflow-wrap:anywhere;font-family:system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;line-height:1.55} .fiche-zone img,.fiche-zone svg{max-width:100%;height:auto} .fiche-zone .bot-message{background:transparent;box-shadow:none;border:0;padding:0;margin:0;max-width:none;width:auto} .fiche-zone>p,.fiche-zone .bot-message>p{margin:0 0 .7em} .fiche-zone>ul,.fiche-zone>ol,.fiche-zone .bot-message>ul,.fiche-zone .bot-message>ol{margin:0 0 .7em;padding-left:1.4em}';
    /* Terre cuite (22/11/2026) : titres en brique, texte en encre, filets sable (la fiche vit dans un shadow DOM : le CSS de la page ne l'atteint pas) */
    st.textContent += ' .fiche-zone{color:#2A1D19} .fiche-zone h1,.fiche-zone h2,.fiche-zone h3{color:#7E3326;font-family:Literata,Georgia,serif;font-weight:600} .fiche-zone h4,.fiche-zone strong{color:#2A1D19} .fiche-zone th{color:#7E3326;border-bottom:2px solid #DDD2C2} .fiche-zone td{border-bottom:1px solid #EADFD0}';
    ombre.appendChild(st);
    var zone = document.createElement('div'); zone.className = 'fiche-zone';
    var corps = assainir(html);
    while (corps.firstChild) zone.appendChild(corps.firstChild);
    ombre.appendChild(zone);
  }

  /* ---------- Liste ---------- */
  var ONGLETS = [{ id: '', nom: 'Toutes' }, { id: 'forge', nom: 'Leçons' }, { id: 'atelier', nom: 'Évaluations' }, { id: 'cabinet', nom: 'Conseils' }];
  var TYPE_COURT = { forge: 'Leçon', forge_primaire: 'Leçon', atelier: 'Évaluation', cabinet: 'Conseil', cabinet_primaire: 'Conseil' };
  var MATIERES = ['Français', 'Mathématiques', 'Anglais', 'Espagnol', 'Allemand', 'Histoire-Géographie', 'SVT', 'Physique-Chimie', 'Philosophie', 'EDHC', 'Éducation musicale', 'Arts plastiques', 'Informatique', 'EPS'];
  var TEINTES = { 'francais': 3, 'mathematiques': 0, 'svt': 5, 'physique-chimie': 2, 'histoire-geographie': 7, 'anglais': 6, 'philosophie': 1, 'arts plastiques': 4 };
  function teinte(m) { var s = normaliser(m), n = 0; if (TEINTES[s] !== undefined) return TEINTES[s]; for (var i = 0; i < s.length; i++) n = (n * 31 + s.charCodeAt(i)) % 997; return n % 8; }
  function groupe(f) { return f.outil === 'forge_primaire' ? 'forge' : (f.outil === 'cabinet_primaire' ? 'cabinet' : f.outil); }
  function normaliser(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  function matiereDe(f) {
    if (f.matiere) return f.matiere;
    // Matière déduite du début du titre, seulement si c'est une vraie matière (jamais un nom ou un mot au hasard).
    var t = (f.titre || '').split(' — ')[0].trim();
    if (!t || t.length > 40) return '';
    var cle = normaliser(t).replace(/^(fiche|evaluation|cours)( de| d')?\s*/, '').trim();
    for (var i = 0; i < MATIERES.length; i++) { if (cle === normaliser(MATIERES[i])) return MATIERES[i]; }
    return '';
  }
  function lireEpingles() { try { return JSON.parse(localStorage.getItem('eduka_biblio_epingles') || '[]') || []; } catch (e) { return []; } }
  function ecrireEpingles(l) { try { localStorage.setItem('eduka_biblio_epingles', JSON.stringify(l)); } catch (e) { /* sans conséquence */ } }
  function remplirSelect(id, tousLibelle, valeurs) {
    var sel = $(id), courant = sel.value;
    sel.textContent = ''; var o0 = el('option', '', tousLibelle); o0.value = ''; sel.appendChild(o0);
    valeurs.forEach(function (v) { var o = el('option', '', v); o.value = v; sel.appendChild(o); });
    sel.value = valeurs.indexOf(courant) >= 0 ? courant : '';
  }
  function remplirFiltre() {
    var mats = {}, cls = {};
    etat.fiches.forEach(function (f) { var m = matiereDe(f); if (m) mats[m] = 1; if (f.classe) cls[f.classe] = 1; });
    remplirSelect('filtre-matiere', 'Matière', Object.keys(mats).sort(function (x, y) { return x.localeCompare(y, 'fr'); }));
    remplirSelect('filtre-classe', 'Classe', Object.keys(cls).sort(function (x, y) { return x.localeCompare(y, 'fr', { numeric: true }); }));
  }
  function dessinerOnglets() {
    var conteneur = $('bib-onglets'); conteneur.textContent = '';
    ONGLETS.forEach(function (o) {
      var n = etat.fiches.filter(function (f) { return !o.id || groupe(f) === o.id; }).length;
      var b = el('button', 'bib-onglet ok-demo' + (o.id ? ' o-' + o.id : '')); b.type = 'button'; b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', String(etat.onglet === o.id));
      b.appendChild(document.createTextNode(o.nom)); b.appendChild(el('small', '', '(' + n + ')'));
      b.addEventListener('click', function () { etat.onglet = o.id; afficherListe(); });
      conteneur.appendChild(b);
    });
  }
  function reperDate(f) {
    var d = new Date(String(f.cree_le || '').slice(0, 10) + 'T12:00:00'); if (isNaN(d.getTime())) return 'Plus ancien';
    var jours = Math.floor((Date.now() - d.getTime()) / 86400000);
    if (jours <= 0) return 'Aujourd’hui';
    if (jours <= 7) return 'Cette semaine';
    if (jours <= 31) return 'Ce mois-ci';
    return 'Plus ancien';
  }
  function ligneFiche(f, epingles) {
    var li = el('li', 'bib-ligne type-' + groupe(f));
    var ouvrir = el('button', 'bib-ouvrir'); ouvrir.type = 'button';
    ouvrir.appendChild(el('div', 'bib-nom', f.titre));
    var p = el('div', 'bib-pastilles');
    p.appendChild(el('span', 'bib-pastille type-' + groupe(f), TYPE_COURT[f.outil] || f.outil));
    var m = matiereDe(f); if (m) p.appendChild(el('span', 'bib-pastille m' + teinte(m), m));
    if (f.classe) p.appendChild(el('span', 'bib-pastille classe', f.classe));
    p.appendChild(el('span', 'bib-date', dateCourte(f.cree_le)));
    ouvrir.appendChild(p);
    ouvrir.classList.add('ok-demo');
    ouvrir.addEventListener('click', function () { ouvrirFiche(f.id); });
    li.appendChild(ouvrir);
    var epingle = epingles.indexOf(String(f.id)) >= 0;
    var e = el('button', 'bib-etoile ok-demo', epingle ? '★' : '☆'); e.type = 'button';
    e.setAttribute('aria-pressed', String(epingle)); e.title = epingle ? 'Ne plus garder en tête de liste' : 'Garder en tête de liste';
    e.setAttribute('aria-label', e.title);
    e.addEventListener('click', function () {
      var l = lireEpingles().map(String), i = l.indexOf(String(f.id));
      if (i >= 0) l.splice(i, 1); else l.push(String(f.id));
      ecrireEpingles(l); afficherListe();
    });
    li.appendChild(e);
    return li;
  }
  function afficherListe() {
    var mat = $('filtre-matiere').value, cl = $('filtre-classe').value, q = normaliser($('recherche').value.trim());
    var conteneur = $('liste-fiches'); conteneur.textContent = '';
    var epingles = lireEpingles().map(String);
    $('liste-vide').classList.toggle('cache', etat.fiches.length > 0);
    $('bib-onglets').classList.toggle('cache', etat.fiches.length === 0);
    dessinerOnglets();
    var visibles = etat.fiches.filter(function (f) {
      if (etat.onglet && groupe(f) !== etat.onglet) return false;
      if (mat && matiereDe(f) !== mat) return false;
      if (cl && f.classe !== cl) return false;
      if (q && normaliser([f.titre, matiereDe(f), f.classe, TYPE_COURT[f.outil]].join(' ')).indexOf(q) < 0) return false;
      return true;
    });
    $('liste-aucune').classList.toggle('cache', !(etat.fiches.length > 0 && visibles.length === 0));
    // Repères : « À garder » (étoiles), puis par date de création.
    var sections = [], index = {};
    function ajouter(nom, f) { if (!index[nom]) { index[nom] = []; sections.push(nom); } index[nom].push(f); }
    visibles.forEach(function (f) { ajouter(epingles.indexOf(String(f.id)) >= 0 ? '★ À garder' : reperDate(f), f); });
    var ordre = ['★ À garder', 'Aujourd’hui', 'Cette semaine', 'Ce mois-ci', 'Plus ancien'];
    sections.sort(function (a, b) { return ordre.indexOf(a) - ordre.indexOf(b); });
    sections.forEach(function (nom) {
      conteneur.appendChild(el('h2', 'bib-repere ' + ({ '★ À garder': 'r-garder', 'Aujourd’hui': 'r-auj', 'Cette semaine': 'r-sem', 'Ce mois-ci': 'r-mois' }[nom] || ''), nom + ' (' + index[nom].length + ')'));
      var ul = el('ul', 'bib-liste');
      index[nom].forEach(function (f) { ul.appendChild(ligneFiche(f, epingles)); });
      conteneur.appendChild(ul);
    });
    var faibles = etat.fiches.filter(function (f) { return f.titre_propose; });
    $('bandeau-titres').classList.toggle('cache', etat.apercu || faibles.length === 0);
    $('bandeau-titres-texte').textContent = faibles.length + (faibles.length > 1 ? ' fiches ont un titre peu clair.' : ' fiche a un titre peu clair.');
    $('liste-compteur').textContent = etat.fiches.length ? (visibles.length + ' fiche(s) affichée(s) · ' + etat.fiches.length + ' enregistrée(s) sur ' + etat.maximum + ' possibles.') : '';
    ecran('liste');
  }
  function chargerListe() {
    if (etat.apercu) { etat.fiches = FICHES_DEMO; etat.maximum = 150; remplirFiltre(); afficherListe(); griserDemo(); return; }
    ecran('chargement');
    appel('/liste').then(function (res) {
      if (!res.ok) { erreur('Bibliothèque indisponible', messageErreur(res)); return; }
      etat.fiches = res.donnees.fiches || []; etat.maximum = res.donnees.maximum || 150;
      remplirFiltre(); afficherListe();
    });
  }

  /* ---------- Titres proposés (13/12/2026) ---------- */
  function ouvrirTitres() {
    var zone = $('titres-liste'); zone.textContent = ''; $('titres-msg').textContent = '';
    etat.fiches.filter(function (f) { return f.titre_propose; }).forEach(function (f) {
      var ligne = el('div', 'bib-titre-ligne');
      var cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = true; cb.setAttribute('aria-label', 'Appliquer ce titre');
      ligne.appendChild(cb);
      var d = el('div');
      d.appendChild(el('div', 'ancien', f.titre));
      if (f.titre_ressemble_nom) d.appendChild(el('div', 'bib-alerte-nom', 'Ce titre ressemble à un nom de personne : mieux vaut le remplacer.'));
      var inp = document.createElement('input'); inp.type = 'text'; inp.maxLength = 120; inp.value = f.titre_propose;
      d.appendChild(inp); ligne.appendChild(d);
      ligne._f = f; ligne._cb = cb; ligne._inp = inp;
      zone.appendChild(ligne);
    });
    ecran('titres');
  }
  function appliquerTitres() {
    var lignes = Array.prototype.slice.call($('titres-liste').children).filter(function (l) { return l._cb.checked && l._inp.value.trim(); });
    if (!lignes.length) { $('titres-msg').textContent = 'Rien à appliquer.'; return; }
    $('btn-titres-appliquer').disabled = true; $('titres-msg').textContent = 'Enregistrement…';
    var faits = 0, echecs = 0;
    (function suite(i) {
      if (i >= lignes.length) {
        $('btn-titres-appliquer').disabled = false;
        if (echecs) { $('titres-msg').textContent = faits + ' titre(s) corrigé(s), ' + echecs + ' échec(s). Réessayez.'; }
        chargerListe();
        return;
      }
      var f = lignes[i]._f;
      appel('/renommer', { id: f.id, titre: lignes[i]._inp.value.trim(), matiere: f.matiere || '', classe: f.classe || '' }).then(function (res) {
        if (res.ok) faits++; else echecs++;
        suite(i + 1);
      });
    })(0);
  }

  /* ---------- Fiche ---------- */
  function ouvrirFiche(id) {
    if (etat.apercu) {
      var d = FICHES_DEMO.filter(function (x) { return x.id === id; })[0]; if (!d) return;
      etat.courante = d;
      $('fiche-titre').textContent = d.titre;
      $('fiche-meta').textContent = [NOMS_OUTILS[d.outil] || d.outil, d.matiere, d.classe, 'exemple fictif'].filter(Boolean).join(' · ');
      rendre(d.contenu, $('fiche-corps'));
      $('btn-reutiliser').textContent = '✏️ Réutiliser dans ' + (NOMS_OUTILS_COURTS[d.outil] || 'l’atelier');
      $('zone-renommer').classList.add('cache'); $('fiche-msg').textContent = '';
      ecran('fiche'); griserDemo(); return;
    }
    ecran('chargement');
    appel('/lire', { id: id }).then(function (res) {
      if (!res.ok) { erreur('Fiche introuvable', messageErreur(res)); return; }
      var f = res.donnees.fiche; etat.courante = f;
      $('fiche-titre').textContent = f.titre;
      $('fiche-meta').textContent = [NOMS_OUTILS[f.outil] || f.outil, f.matiere, f.classe, 'enregistrée le ' + dateCourte(f.cree_le)].filter(Boolean).join(' · ');
      if (f.contenu_html) rendreHtml(f.contenu_html, $('fiche-corps')); else rendre(f.contenu, $('fiche-corps'));
      $('btn-reutiliser').textContent = '✏️ Réutiliser dans ' + (NOMS_OUTILS_COURTS[f.outil] || 'l’atelier');
      $('zone-renommer').classList.add('cache'); $('fiche-msg').textContent = '';
      ecran('fiche');
    });
  }
  function copier() {
    var f = etat.courante; if (!f) return;
    var texte = f.contenu + '\n\n© EdukaTchat™ - Propriété Intellectuelle Exclusive';
    var ok = function () { $('fiche-msg').textContent = 'Texte copié ✓'; };
    var ko = function () { $('fiche-msg').textContent = 'Copie impossible : sélectionnez le texte à la main.'; };
    try { navigator.clipboard.writeText(texte).then(ok, ko); } catch (e) { ko(); }
  }
  function renommer() {
    var f = etat.courante;
    appel('/renommer', { id: f.id, titre: $('r-titre').value, matiere: $('r-matiere').value, classe: $('r-classe').value }).then(function (res) {
      if (!res.ok) { $('fiche-msg').textContent = messageErreur(res); return; }
      ouvrirFiche(f.id);
    });
  }
  function supprimer() {
    var f = etat.courante;
    if (!f || !window.confirm('Supprimer définitivement cette fiche de votre bibliothèque ?')) return;
    appel('/supprimer', { id: f.id }).then(function (res) {
      if (!res.ok) { $('fiche-msg').textContent = messageErreur(res); return; }
      etat.courante = null; chargerListe();
    });
  }

  /* ---------- Aperçu pour l'enseignant non abonné (11/11/2026) ---------- */
  var FICHES_DEMO = [
    { id: 'demo1', outil: 'forge', titre: 'Mathématiques — Le théorème de Thalès (fiche de leçon)', matiere: 'Mathématiques', classe: '3e', cree_le: '2026-10-12',
      contenu: '# Le théorème de Thalès\n\n**Compétence visée :** résoudre une situation-problème en utilisant le théorème de Thalès.\n\n## Objectifs\n- Reconnaître une configuration de Thalès.\n- Écrire l’égalité de trois rapports.\n- Calculer une longueur inconnue.\n\n## Déroulement\n| Étape | Durée | Activité |\n| --- | --- | --- |\n| Situation de départ | 10 min | Mesurer la hauteur d’un arbre avec son ombre |\n| Découverte | 15 min | Les élèves conjecturent l’égalité des rapports |\n| Application | 20 min | Trois exercices progressifs |\n\n*Exemple fictif : vos fiches réelles sont générées par l’IA à partir de votre chapitre.*' },
    { id: 'demo2', outil: 'atelier', titre: 'Français — Évaluation : le récit au passé', matiere: 'Français', classe: '4e', cree_le: '2026-10-20',
      contenu: '# Évaluation : le récit au passé\n\n**Durée :** 1 heure\n\n## Partie 1 : Compréhension (8 points)\n1. Relevez les verbes conjugués à l’imparfait dans le texte.\n2. Quelle est la valeur de l’imparfait dans la phrase 3 ?\n\n## Partie 2 : Production écrite (12 points)\nRacontez, en quinze lignes, une journée de marché en utilisant le passé simple et l’imparfait.\n\n*Exemple fictif : le barème et le corrigé sont fournis avec la vraie fiche.*' },
    { id: 'demo3', outil: 'cabinet', titre: 'Conseil pédagogique — Élève distrait en cours', matiere: '', classe: '6e', cree_le: '2026-11-02',
      contenu: '# Élève distrait en cours\n\n## Pistes à essayer\n- Placer l’élève près du tableau et alterner les questions orales.\n- Découper la tâche en étapes courtes avec un petit retour après chacune.\n- Valoriser chaque progrès, même minime.\n\n*Exemple fictif : le Cabinet adapte ses conseils à votre classe et à votre situation.*' }
  ];
  function bandeauDemo() {
    var b = el('div', 'carte'); b.id = 'bandeau-apercu'; b.style.borderLeft = '5px solid #F59E0B';
    var t = el('p', '', '👀 Aperçu : voici ce que vous retrouverez avec un abonnement enseignant. Les fiches ci-dessous sont fictives et les boutons sont désactivés.');
    t.style.margin = '0 0 10px';
    var a = el('a', 'btn', 'Découvrir l’abonnement enseignant'); a.href = 'index.html?abo=enseignant';
    var v = el('p', 'doux', ''); v.style.margin = '10px 0 0'; var lv = el('a', '', 'Voir aussi un aperçu des Séances de classe →'); lv.href = 'seance-prof.html'; lv.style.color = '#2563EB'; v.appendChild(lv); v.appendChild(document.createTextNode(' · ')); var le = el('a', '', '🎁 Essai gratuit de la semaine'); le.href = 'essai-enseignant.html'; le.style.color = '#2563EB'; v.appendChild(le);
    b.appendChild(t); b.appendChild(a); b.appendChild(v);
    var main = document.querySelector('main'); if (main && main.parentNode) main.parentNode.insertBefore(b, main);
  }
  function griserDemo() {
    if (!etat.apercu) return;
    var gardes = { 'btn-retour-liste': 1, 'filtre-matiere': 1, 'filtre-classe': 1, 'recherche': 1 };
    var champs = document.querySelectorAll('main button, main input, main textarea, main select');
    Array.prototype.forEach.call(champs, function (e) {
      if (gardes[e.id] || e.classList.contains('ok-demo')) return;
      e.disabled = true;
      if (e.tagName === 'BUTTON') e.title = 'Disponible avec l’abonnement enseignant';
    });
  }

  function demarrer() {
    var retour = $('btn-retour-app');
    try { if (localStorage.getItem('eduka_retour')) { retour.addEventListener('click', function (e) { e.preventDefault(); window.location.href = 'index.html?retour=1'; }); } else if (document.referrer && new URL(document.referrer).origin === location.origin) retour.addEventListener('click', function (e) { e.preventDefault(); history.back(); }); } catch (e) {}
    etat.sceau = lire('eduka_sceau_enseignant') || lire('eduka_sceau');
    // Sans code enseignant : aperçu en lecture seule (exemples fictifs, aucun appel au serveur, actions grisées).
    etat.apercu = !etat.sceau;
    if (etat.apercu) bandeauDemo();
    $('filtre-matiere').addEventListener('change', afficherListe);
    $('filtre-classe').addEventListener('change', afficherListe);
    $('recherche').addEventListener('input', afficherListe);
    $('btn-proposer').addEventListener('click', ouvrirTitres);
    $('btn-titres-retour').addEventListener('click', chargerListe);
    $('btn-titres-appliquer').addEventListener('click', appliquerTitres);
    $('btn-retour-liste').addEventListener('click', chargerListe);
    $('btn-copier').addEventListener('click', copier);
    $('btn-reutiliser').addEventListener('click', function () { if (etat.courante) location.href = 'index.html?reutiliser=' + encodeURIComponent(etat.courante.id); });
    $('btn-imprimer').addEventListener('click', function () { window.print(); });
    $('btn-renommer').addEventListener('click', function () {
      var f = etat.courante; $('r-titre').value = f.titre; $('r-matiere').value = f.matiere || ''; $('r-classe').value = f.classe || '';
      $('zone-renommer').classList.toggle('cache');
    });
    $('btn-valider-renommer').addEventListener('click', renommer);
    $('btn-supprimer').addEventListener('click', supprimer);
    chargerListe();
  }
  document.addEventListener('DOMContentLoaded', demarrer);
})();
