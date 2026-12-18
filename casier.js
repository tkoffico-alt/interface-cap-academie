/* Mon casier — fiches et devoirs rangés par l'élève. Tout texte venant du serveur est inséré avec textContent. */
(function () {
  'use strict';
  var API = 'https://api.edukatchat.org/api/casier';
  var etat = { sceau: '', fiches: [], courante: null, maximum: 60 };

  function $(id) { return document.getElementById(id); }
  function lire(c) { try { return localStorage.getItem(c) || ''; } catch (e) { return ''; } }
  function el(balise, classe, texte) {
    var e = document.createElement(balise);
    if (classe) e.className = classe;
    if (texte !== undefined) e.textContent = texte;
    return e;
  }
  function ecran(nom) {
    ['chargement', 'erreur', 'liste', 'fiche'].forEach(function (n) { $('ecran-' + n).classList.toggle('cache', n !== nom); });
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
    var complet = Object.assign({ matricule: etat.sceau }, corps || {});
    return fetch(API + chemin, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(complet) }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) { return { ok: r.ok, statut: r.status, donnees: d }; });
    }).catch(function () { return { ok: false, statut: 0, donnees: {} }; });
  }
  function messageErreur(res) {
    if (res.statut === 0) return 'Connexion impossible. Vérifie ta connexion et réessaie.';
    if (res.statut === 403) return 'Code d’accès invalide. Ouvre EdukaTchat, entre ton code (ELV-…) puis reviens ici.';
    if (res.statut === 429) return 'Trop de demandes. Réessaie dans une minute.';
    var d = res.donnees && res.donnees.detail;
    return typeof d === 'string' ? d : 'Une erreur est survenue. Réessaie.';
  }
  var LIB_MAT = { maths: 'maths', physique: 'physique-chimie', informatique: 'TICE', tice: 'TICE', svt: 'SVT', francais: 'français', philosophie: 'philosophie', histoire_geo: 'histoire-géo', edhc: 'EDHC', anglais: 'anglais', espagnol: 'espagnol', allemand: 'allemand', musique: 'éducation musicale', arts_plastiques: 'arts plastiques' };
  function libMat(m) { var k = String(m || '').toLowerCase(); return LIB_MAT[k] || String(m || '').replace(/_/g, ' '); }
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
    var lignes = String(markdown || '').replace(/\\\[([\s\S]*?)\\\]/g, function (m, x) { return '\\[' + x.replace(/\s+/g, ' ').trim() + '\\]'; }).split('\n');
    var i = 0, liste = null, typeListe = '';
    function fermerListe() { liste = null; typeListe = ''; }
    while (i < lignes.length) {
      var l = lignes[i], t = l.trim();
      if (!t) { fermerListe(); i++; continue; }
      if (t.indexOf('```') === 0) {
        fermerListe(); var bloc = el('div', 'carte-devoir'); i++;
        bloc.style.cssText = 'background:#EFF6FF;border:1px solid #BFDBFE;border-radius:12px;padding:12px 14px;margin:10px 0;';
        while (i < lignes.length && lignes[i].trim().indexOf('```') !== 0) { var d = el('div', '', lignes[i] || ' '); d.style.whiteSpace = 'pre-wrap'; bloc.appendChild(d); i++; }
        i++; conteneur.appendChild(bloc); continue;
      }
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

  /* ---------- Fiche de révision : regroupement en blocs colorés (18/12/2026), toujours par le DOM ----------
     Le plan est imposé par le prompt de l'Espace de Préparation. Le titre « Fiche de révision — … » est déjà en haut de la page :
     il n'est pas répété. Repli : sous 2 sections reconnues, le texte reste tel quel. */
  function typeSectionFiche(txt) {
    var t = String(txt || '').replace(/[:\s]+$/, '').trim();
    if (/^fiche de r[ée]vision\b/i.test(t)) return 'entete';
    if (/^(?:[àa] retenir|l.essentiel)\b/i.test(t)) return 'retenir';
    if (/^(?:d[ée]finitions?|formules?|notions?|rep[èe]res?|vocabulaire)\b/i.test(t)) return 'definitions';
    if (/^(?:m[ée]thode|comment)\b/i.test(t)) return 'methode';
    if (/^exemples?\b/i.test(t)) return 'exemple';
    if (/^(?:erreurs?|pi[èe]ges?)\b/i.test(t)) return 'erreurs';
    if (/^(?:je v[ée]rifie|v[ée]rifie)\b/i.test(t)) return 'verifier';
    return '';
  }
  function habillerFicheRevision(zone) {
    var noeuds = Array.prototype.slice.call(zone.childNodes);
    var estTitre = function (n) { return n.nodeType === 1 && /^H[1-4]$/.test(n.tagName); };
    var debut = -1;
    noeuds.forEach(function (n, k) { if (debut < 0 && estTitre(n) && typeSectionFiche(n.textContent) === 'entete') debut = k; });
    if (debut < 0) return;
    var intro = noeuds.slice(0, debut), reste = noeuds.slice(debut + 1), fin = -1;
    reste.forEach(function (n, k) { if (fin < 0 && n.nodeType === 1 && n.tagName === 'HR') fin = k; });
    var corps = fin >= 0 ? reste.slice(0, fin) : reste, queue = fin >= 0 ? reste.slice(fin + 1) : [];
    var blocs = [], courant = null, nb = 0;
    corps.forEach(function (n) {
      if (estTitre(n)) {
        var type = typeSectionFiche(n.textContent);
        if (type && type !== 'entete') {
          courant = el('div', 'fr-bloc fr-' + type);
          courant.appendChild(el('h3', 'fr-titre', n.textContent.trim()));
          blocs.push(courant); nb++; return;
        }
      }
      if (!courant) { courant = el('div', 'fr-bloc fr-autre'); blocs.push(courant); }
      courant.appendChild(n);
    });
    if (nb < 2) return;
    zone.textContent = '';
    zone.classList.add('fiche-revision');
    intro.forEach(function (n) { zone.appendChild(n); });
    blocs.forEach(function (b) { zone.appendChild(b); });
    if (queue.length && !/casier/i.test(queue.map(function (n) { return n.textContent || ''; }).join(' '))) { var cl = el('div', 'fr-cloture'); queue.forEach(function (n) { cl.appendChild(n); }); zone.appendChild(cl); }
  }

  /* ---------- Formules mathématiques (KaTeX) ---------- */
  var katexPret = null;
  function chargerKatex(suite) {
    if (window.renderMathInElement) { suite(); return; }
    if (katexPret) { katexPret.push(suite); return; }
    katexPret = [suite];
    var base = 'https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/';
    var css = document.createElement('link'); css.rel = 'stylesheet'; css.href = base + 'katex.min.css'; document.head.appendChild(css);
    var s1 = document.createElement('script'); s1.src = base + 'katex.min.js';
    s1.onload = function () {
      var s2 = document.createElement('script'); s2.src = base + 'contrib/auto-render.min.js';
      s2.onload = function () { var l = katexPret; katexPret = null; l.forEach(function (f) { f(); }); };
      document.head.appendChild(s2);
    };
    document.head.appendChild(s1);
  }
  function formules(zone) {
    if (!/\\\(|\\\[|\$\$/.test(zone.textContent)) return;
    chargerKatex(function () {
      try { window.renderMathInElement(zone, { delimiters: [{ left: '\\[', right: '\\]', display: true }, { left: '$$', right: '$$', display: true }, { left: '\\(', right: '\\)', display: false }], throwOnError: false }); } catch (e) { /* texte brut conservé */ }
    });
  }

  /* ---------- Liste ---------- */
  function ligne(titre, info, texteBouton, action) {
    var li = el('li', 'tache');
    var corps = el('div', 'tache-corps');
    corps.appendChild(el('div', 'tache-nom', titre));
    if (info) corps.appendChild(el('div', 'tache-info', info));
    li.appendChild(corps);
    var b = el('button', 'btn-petit', texteBouton); b.type = 'button';
    b.addEventListener('click', action);
    li.appendChild(b);
    return li;
  }
  function afficherListe(donnees) {
    var attente = donnees.devoirs_en_attente || [];
    $('bloc-afaire').classList.toggle('cache', !attente.length);
    var ua = $('liste-afaire'); ua.textContent = '';
    attente.forEach(function (d) {
      ua.appendChild(ligne('Devoir ' + (/^[aeiouyéèh]/i.test(libMat(d.matiere)) ? 'd’' : 'de ') + libMat(d.matiere), d.date ? 'donné le ' + dateCourte(d.date) : '', 'Ouvrir', function () { ouvrir({ devoir_matiere: d.matiere }); }));
    });
    var ul = $('liste-fiches'); ul.textContent = '';
    etat.fiches.forEach(function (f) {
      var type = f.source === 'devoir' ? '📝 Devoir' : '📄 Fiche';
      var rappel = '';
      if (f.source !== 'devoir') { rappel = f.maitrisee ? '✅ maîtrisée' : (f.rappel ? '⏰ rappel le ' + String(f.rappel).slice(5).split('-').reverse().join('/') : ''); }
      var infos = [type, libMat(f.matiere), dateCourte(f.date), rappel].filter(Boolean).join(' · ');
      ul.appendChild(ligne(f.titre, infos, 'Ouvrir', function () { ouvrir({ id: f.id }); }));
    });
    $('liste-vide').classList.toggle('cache', etat.fiches.length > 0);
    $('liste-compteur').textContent = etat.fiches.length ? (etat.fiches.length + ' rangé(s) sur ' + etat.maximum + ' possibles.' + (donnees && donnees.maitrisees ? ' · ✅ ' + donnees.maitrisees + ' fiche(s) maîtrisée(s)' : '')) : '';
    ecran('liste');
  }
  /* ---------- Copie sur l'appareil (lecture hors connexion, 09/11/2026) ----------
     Les fiches déjà ouvertes (et celles récupérées discrètement en arrière-plan) restent lisibles sans réseau.
     Tout ce qui demande l'assistant ou le serveur (réviser, ranger, supprimer, partager) attend le retour du réseau. */
  var CLE_HC = 'eduka_casier_hc';
  function lireCopie() {
    try {
      var c = JSON.parse(localStorage.getItem(CLE_HC) || 'null');
      if (c && c.sceau === etat.sceau && c.fiches) return c;
    } catch (e) { /* copie illisible : ignorée */ }
    return { sceau: etat.sceau, liste: null, fiches: {} };
  }
  function ecrireCopie(c) {
    try { localStorage.setItem(CLE_HC, JSON.stringify(c)); } catch (e) { /* stockage plein : sans gravité */ }
  }
  function memoriserFiche(id, f) {
    if (!id || !f || !f.contenu) return;
    var c = lireCopie();
    c.fiches[id] = { titre: f.titre, source: f.source, matiere: f.matiere, date: f.date, contenu: f.contenu };
    ecrireCopie(c);
  }
  function memoriserListe(donnees) {
    var c = lireCopie();
    c.liste = donnees;
    var gardees = {};
    (donnees.fiches || []).forEach(function (f) { if (c.fiches[f.id]) gardees[f.id] = c.fiches[f.id]; });
    c.fiches = gardees; // une fiche retirée du casier disparaît aussi de l'appareil
    ecrireCopie(c);
  }
  function bandeauHorsConnexion(afficher) {
    var b = $('bandeau-hc');
    if (!afficher) { if (b) b.classList.add('cache'); return; }
    if (!b) {
      b = el('div', '', '📴 Tu es hors connexion : tu peux relire les fiches déjà enregistrées sur cet appareil. Pour réviser, ranger ou supprimer, reconnecte-toi.');
      b.id = 'bandeau-hc';
      b.style.cssText = 'margin:0 0 12px;padding:10px 14px;border-radius:12px;background:#FEF3C7;border:1px solid #FCD34D;color:#78350F;font-size:0.92em;';
      var u = $('liste-fiches'); u.parentNode.insertBefore(b, u);
    }
    b.classList.remove('cache');
  }
  // Récupère en douceur (une par une, 20 au plus) les fiches du casier pas encore présentes sur l'appareil.
  function precharger() {
    var c = lireCopie();
    var manquantes = (etat.fiches || []).filter(function (f) { return !c.fiches[f.id]; }).slice(0, 20);
    (function suite() {
      var f = manquantes.shift();
      if (!f) return;
      appel('/lire', { id: f.id }).then(function (res) {
        if (res.ok) memoriserFiche(f.id, res.donnees);
        if (res.statut === 0) return; // plus de réseau : on s'arrête
        setTimeout(suite, 400);
      });
    })();
  }
  /* ---------- Carnet d'erreurs (27/11/2026) ---------- */
  function afficherErreurs(donnees) {
    var liste = (donnees && donnees.erreurs) || [];
    $('bloc-erreurs').classList.toggle('cache', !liste.length);
    var ul = $('liste-erreurs'); ul.textContent = '';
    var total = donnees && donnees.etapes ? donnees.etapes : 5;
    liste.forEach(function (e) {
      var info;
      if (e.maitrisee) info = '✅ maîtrisée';
      else if (e.a_revoir) info = '⏰ à revoir aujourd’hui';
      else info = '⏰ prochain rappel le ' + dateCourte(e.prochaine);
      var infos = [e.matiere, info, e.maitrisee ? '' : (e.etape + '/' + total + ' réussites')].filter(Boolean).join(' · ');
      if (e.maitrisee) { ul.appendChild(ligne(e.notion, infos, '', function () {})); ul.lastChild.querySelector('button').remove(); return; }
      ul.appendChild(ligne(e.notion, infos, 'Me retester', function () {
        try {
          localStorage.setItem('eduka_reviser', JSON.stringify({ matiere: e.avatar || '', matiere_libelle: e.matiere || '', titre: e.notion || '', erreur_id: e.id, contenu: 'Notion à retravailler : ' + (e.notion || '') }));
          window.location.href = 'index.html?reviser=1';
        } catch (x) { /* stockage indisponible */ }
      }));
    });
  }
  /* ---------- Évaluations à venir (28/11/2026) ---------- */
  var MAT_EVAL = { maths: 'Mathématiques', physique: 'Physique-Chimie', informatique: 'TICE', svt: 'SVT', francais: 'Français', philosophie: 'Philosophie', histoire_geo: 'Histoire-Géo', edhc: 'EDHC', anglais: 'Anglais', espagnol: 'Espagnol', allemand: 'Allemand', musique: 'Éducation musicale', arts_plastiques: 'Arts plastiques' };
  /* ---------- Calendrier de révision conservé (29/11/2026) ---------- */
  function normaliserCal(t) {
    return String(t || '').replace(/\s*(lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)\s+(\d{1,2}\/\d{2})/gi, '\n$1 $2').trim();
  }
  function ligneDuJourCal(cal) {
    var d = new Date(), jj = String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0');
    var re = new RegExp('(^|[^0-9])' + jj + '([^0-9]|$)'), lignes = normaliserCal(cal).split('\n');
    for (var i = 0; i < lignes.length; i++) { if (re.test(lignes[i])) return lignes[i].replace(/[*_#]/g, '').replace(/^\s*[-•]\s*/, '').trim(); }
    return '';
  }
  function blocCalendrier(e) {
    var li = el('li', ''), det = el('details', 'cal-bloc');
    det.appendChild(el('summary', '', '📅 Mon calendrier de révision'));
    var jour = e.jours > 0 ? ligneDuJourCal(e.calendrier) : '';
    normaliserCal(e.calendrier).split('\n').forEach(function (l, i) {
      var t = l.replace(/[*_#]/g, '').replace(/^\s*[-•]\s*/, '').trim();
      if (!t || (i > 0 && !/\d{1,2}\/\d{2}/.test(t))) return;   // on garde le titre et les lignes datées, pas les phrases d'encouragement
      det.appendChild(el('div', 'cal-ligne' + (jour && t === jour ? ' jour' : ''), t));
    });
    if (jour) {
      var b = el('button', 'btn-petit', 'Me réviser avec le programme d’aujourd’hui'); b.type = 'button';
      b.addEventListener('click', function () {
        try {
          localStorage.setItem('eduka_reviser', JSON.stringify({ matiere: e.matiere || '', matiere_libelle: MAT_EVAL[e.matiere] || e.libelle || '', titre: 'son évaluation ' + (e.jours === 1 ? 'demain' : 'dans ' + e.jours + ' jours'), jour: jour, contenu: jour }));
          window.location.href = 'index.html?reviser=1';
        } catch (x) { /* stockage indisponible */ }
      });
      det.appendChild(b);
    } else if (e.jours > 0) { det.appendChild(el('div', 'tache-info', 'Rien de prévu aujourd’hui : profite de ta journée, le prochain jour est dans le calendrier.')); }
    if (jour) det.open = true;
    li.appendChild(det);
    return li;
  }
  function afficherEvaluations(liste) {
    var ul = $('liste-eval'); ul.textContent = '';
    (liste || []).forEach(function (e) {
      var quand = e.jours <= 0 ? 'aujourd’hui' : (e.jours === 1 ? 'demain' : 'dans ' + e.jours + ' jours');
      ul.appendChild(ligne((e.genre_libelle || 'Évaluation') + ' · ' + (MAT_EVAL[e.matiere] || e.libelle), dateCourte(e.date) + ' · ' + quand, 'Supprimer', function () {
        appel('/evaluation_supprimer', { id: e.id }).then(function (res) { if (res.ok && res.donnees && res.donnees.status === 'success') afficherEvaluations(res.donnees.evaluations); });
      }));
      if (e.calendrier) ul.appendChild(blocCalendrier(e));
    });
  }
  function initEvaluations() {
    var sel = $('eval-matiere');
    if (!sel.options.length) {
      Object.keys(MAT_EVAL).forEach(function (k) { var o = document.createElement('option'); o.value = k; o.textContent = MAT_EVAL[k]; sel.appendChild(o); });
      var d = new Date(); $('eval-date').min = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
      $('eval-ajouter').addEventListener('click', function () {
        var msg = $('eval-msg'); msg.textContent = '';
        if (!$('eval-date').value) { msg.textContent = 'Choisis la date.'; return; }
        appel('/evaluation_ajouter', { matiere: sel.value, genre: $('eval-genre').value, date: $('eval-date').value }).then(function (res) {
          if (res.ok && res.donnees && res.donnees.status === 'success') { afficherEvaluations(res.donnees.evaluations); $('eval-date').value = ''; try { localStorage.removeItem('eduka_eval_masque'); } catch (x) { /* ignoré */ } }
          else msg.textContent = (res.donnees && res.donnees.detail) ? String(res.donnees.detail) : 'Impossible d’enregistrer pour le moment.';
        });
      });
    }
    appel('/evaluations').then(function (res) { if (res.ok && res.donnees && res.donnees.status === 'success') afficherEvaluations(res.donnees.evaluations); });
  }
  function chargerErreurs() {
    appel('/erreurs').then(function (res) { if (res.ok && res.donnees && res.donnees.status === 'success') afficherErreurs(res.donnees); });
  }
  function chargerListe() {
    ecran('chargement');
    appel('/liste').then(function (res) {
      if (res.ok) {
        etat.fiches = res.donnees.fiches || []; etat.maximum = res.donnees.maximum || 60;
        memoriserListe(res.donnees);
        bandeauHorsConnexion(false);
        afficherListe(res.donnees);
        chargerErreurs();
        initEvaluations();
        precharger();
        return;
      }
      var copie = res.statut === 0 ? lireCopie() : null;
      if (copie && copie.liste) {
        etat.fiches = copie.liste.fiches || []; etat.maximum = copie.liste.maximum || 60;
        var horsDevoirs = Object.assign({}, copie.liste, { devoirs_en_attente: [] }); // un devoir à faire a besoin du serveur
        afficherListe(horsDevoirs);
        bandeauHorsConnexion(true);
        return;
      }
      erreur('Casier indisponible', messageErreur(res));
    });
  }

  /* ---------- Fiche ---------- */
  function afficherFiche(f, corps, horsConnexion) {
    etat.courante = { id: corps.id, contenu: f.contenu, enAttente: !!corps.devoir_matiere };
    $('fiche-titre').textContent = f.titre;
    $('fiche-meta').textContent = [f.source === 'devoir_en_attente' ? 'Devoir à faire' : (f.source === 'devoir' ? 'Devoir' : 'Fiche'), libMat(f.matiere), f.date ? dateCourte(f.date) : ''].filter(Boolean).join(' · ');
    /* un devoir s'affiche dans un cadre (comme dans les fiches), le texte copié reste le texte brut */
    var estDevoir = (f.source === 'devoir' || f.source === 'devoir_en_attente') && String(f.contenu || '').indexOf('```') < 0;
    rendre(estDevoir ? '```\n' + f.contenu + '\n```' : f.contenu, $('fiche-corps'));
    $('fiche-corps').classList.remove('fiche-revision');
    if (f.source === 'fiche') { try { habillerFicheRevision($('fiche-corps')); } catch (e) { /* repli : texte simple */ } }
    formules($('fiche-corps'));
    $('btn-supprimer').classList.toggle('cache', etat.courante.enAttente || horsConnexion);
    etat.courante.matiere = f.matiere || ''; etat.courante.titre = f.titre || '';
    $('btn-reviser').classList.toggle('cache', etat.courante.enAttente || f.source !== 'fiche' || horsConnexion);
    preparerPartage(f.source === 'fiche' && !horsConnexion);
    $('fiche-msg').textContent = horsConnexion ? '📴 Hors connexion : lecture seule. Reconnecte-toi pour réviser avec cette fiche.' : '';
    ecran('fiche');
  }
  function ouvrir(corps) {
    ecran('chargement');
    appel('/lire', corps).then(function (res) {
      if (res.ok) {
        if (corps.id) memoriserFiche(corps.id, res.donnees);
        afficherFiche(res.donnees, corps, false);
        return;
      }
      var copie = (res.statut === 0 && corps.id) ? lireCopie().fiches[corps.id] : null;
      if (copie) { afficherFiche(copie, corps, true); return; }
      erreur('Introuvable', res.statut === 0 ? 'Tu es hors connexion et cet élément n’est pas encore enregistré sur cet appareil. Reconnecte-toi pour l’ouvrir.' : messageErreur(res));
    });
  }
  function copier() {
    var f = etat.courante; if (!f) return;
    var texte = f.contenu + '\n\n© EdukaTchat™ - Propriété Intellectuelle Exclusive';
    var ok = function () { $('fiche-msg').textContent = 'Texte copié ✓'; };
    var ko = function () { $('fiche-msg').textContent = 'Copie impossible : sélectionne le texte à la main.'; };
    try { navigator.clipboard.writeText(texte).then(ok, ko); } catch (e) { ko(); }
  }
  function supprimer() {
    var f = etat.courante;
    if (!f || f.enAttente || !window.confirm('Retirer cet élément de ton casier ?')) return;
    appel('/supprimer', { id: f.id }).then(function (res) {
      if (!res.ok) { $('fiche-msg').textContent = messageErreur(res); return; }
      etat.courante = null; chargerListe();
    });
  }

  /* ---------- Partage dans une salle d'étude (salles mémorisées sur cet appareil) ---------- */
  function sallesMemorisees() {
    try { var l = JSON.parse(lire('eduka_salles') || '[]'); return Array.isArray(l) ? l.filter(function (x) { return x && x.code; }) : []; } catch (e) { return []; }
  }
  function preparerPartage(estFiche) {
    var zone = $('zone-partage'), aide = $('p-aide');
    zone.classList.add('cache'); aide.classList.add('cache');
    if (!estFiche) return;
    var salles = sallesMemorisees();
    if (!salles.length) { aide.classList.remove('cache'); return; }
    var sel = $('p-salle'); sel.textContent = '';
    salles.forEach(function (s) { var o = el('option', '', s.titre || s.code); o.value = s.code; sel.appendChild(o); });
    zone.classList.remove('cache');
  }
  function partagerSalle() {
    var f = etat.courante; var msg = $('fiche-msg'); msg.textContent = '';
    var code = $('p-salle').value;
    if (!f || !f.id || !code) return;
    fetch('https://api.edukatchat.org/api/salles/' + encodeURIComponent(code) + '/fiche/partager', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ matricule: etat.sceau, appareil: lire('eduka_appareil_defi'), id: f.id })
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) {
        msg.textContent = r.ok ? 'Fiche partagée dans la salle ✓' : (typeof d.detail === 'string' ? d.detail : 'Partage impossible pour le moment.');
      });
    }).catch(function () { msg.textContent = 'Connexion impossible. Réessaie dans un instant.'; });
  }

  function demarrer() {
    var retour = $('btn-retour-app');
    // Retour : vers la matière d'où l'élève est venu (point de départ retenu par le site) ; sinon page précédente ; sinon accueil.
    try {
      retour.addEventListener('click', function (e) {
        var depart = null;
        try { depart = localStorage.getItem('eduka_retour'); } catch (x) {}
        if (depart) { e.preventDefault(); window.location.href = 'index.html?retour=1'; return; }
        try { if (document.referrer && new URL(document.referrer).origin === location.origin) { e.preventDefault(); history.back(); } } catch (x) {}
      });
    } catch (e) {}
    etat.sceau = lire('eduka_sceau');
    if (!etat.sceau || etat.sceau.indexOf('ENS-') === 0) { erreur('🔒 Mon casier : réservé aux abonnés Premium', 'Avec l’abonnement Premium élève, tu ranges ici tes fiches et tes devoirs corrigés pour les retrouver quand tu veux. Ouvre EdukaTchat, entre ton code d’accès élève (ELV-…), puis reviens ici.'); return; }
    $('btn-retour-liste').addEventListener('click', chargerListe);
    $('btn-reviser').addEventListener('click', function () {
      var f = etat.courante; if (!f) return;
      try {
        localStorage.setItem('eduka_reviser', JSON.stringify({ matiere: f.matiere || '', titre: f.titre || '', contenu: String(f.contenu || '').slice(0, 6000) }));
        window.location.href = 'index.html?reviser=1';
      } catch (e) { $('fiche-msg').textContent = 'Impossible de lancer la révision sur cet appareil.'; }
    });
    $('btn-copier').addEventListener('click', copier);
    $('btn-imprimer').addEventListener('click', function () { window.print(); });
    $('btn-supprimer').addEventListener('click', supprimer);
    $('btn-partager-salle').addEventListener('click', partagerSalle);
    chargerListe();
  }
  document.addEventListener('DOMContentLoaded', demarrer);
})();
