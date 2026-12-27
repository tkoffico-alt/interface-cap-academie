/* EdukaTchat - Salle d'étude (phase 1, 30/10/2026).
   Aucune dépendance. Tout texte venant du serveur est inséré avec textContent (jamais innerHTML).
   Voir cahiers_des_charges/CAHIER_espace_collaboratif_SALLE_D_ETUDE.md */
(function () {
  'use strict';
  var API = 'https://api.edukatchat.org/api/salles';
  var code = (new URLSearchParams(location.search).get('c') || '').trim().toUpperCase();
  var etat = { appareil: '', pseudo: '', donnees: null, occupe: false };
  var minuterie = null;
  var OBJECTIFS = { devoir: 'Devoir', bepc: 'BEPC', bac: 'BAC', expose: 'Exposé', exercices: 'Exercices', autre: 'Révisions' };
  var REACTIONS = { bravo: '👏 Bravo', courage: '💪 Courage', merci: '🙏 Merci' };

  function $(id) { return document.getElementById(id); }
  function lire(cle) { try { return localStorage.getItem(cle) || ''; } catch (e) { return ''; } }
  // Code utilisé pour créer une salle : celui de l'élève (ELV-) ou du Créateur. Un code enseignant (ENS-) ne crée pas de salle.
  function sceauSalle() { return lire('eduka_sceau'); }
  function estPremium() { var c = sceauSalle(); return !!c && !/^ENS-/.test(c); }
  function ecrire(cle, valeur) { try { localStorage.setItem(cle, valeur); } catch (e) { /* indisponible */ } }
  // ❖ 02/12/2026 : barre de symboles (maths / physique-chimie) partagée : voir symboles.js
  // ❖ 27/12/2026 : clavier selon la matière de la salle (champ libre) : accents si espagnol / allemand, sinon symboles scientifiques.
  function contexteSalle() {
    var m = ((etat && etat.donnees && etat.donnees.matiere) || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (/espagnol|espanol|spanish/.test(m)) return 'espagnol';
    if (/allemand|deutsch|german/.test(m)) return 'allemand';
    return 'sciences';
  }
  var barresSymboles = [];
  function barreSymboles(zone) { var b = window.barreSymboles(zone, { replie: true, contexte: contexteSalle }); barresSymboles.push(b); return b; }
  function majBarresSymboles() { barresSymboles.forEach(function (b) { try { if (b && b.rafraichir) b.rafraichir(); } catch (e) {} }); }

  function el(balise, classe, texte) {
    var e = document.createElement(balise);
    if (classe) e.className = classe;
    if (texte !== undefined) e.textContent = texte;
    return e;
  }

  function identifiantAppareil() {
    var id = lire('eduka_appareil_defi');   // même identifiant que le Défi : jamais lié à une personne
    if (id && id.length >= 16) return id;
    try {
      if (window.crypto && crypto.randomUUID) id = crypto.randomUUID();
      else {
        var t = new Uint8Array(16); crypto.getRandomValues(t);
        id = Array.prototype.map.call(t, function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
      }
    } catch (e) { id = String(Date.now()) + Math.random().toString(16).slice(2) + 'xxxxxxxxxxxxxxxx'; }
    ecrire('eduka_appareil_defi', id);
    return id;
  }

  function ecran(nom) {
    etat.ecranCourant = nom;
    // Le lien du haut ramène d'abord au seuil de la salle d'étude ; il ne quitte l'espace salle que depuis le seuil.
    var lien = document.getElementById('btn-retour-app');
    if (lien) lien.textContent = (nom === 'liste' || nom === 'chargement') ? '\u2190 Retour à EdukaTchat' : '\u2190 Retour aux salles d\u2019étude';
    ['chargement', 'erreur', 'liste', 'creation', 'cree', 'accueil', 'salle'].forEach(function (n) {
      $('ecran-' + n).classList.toggle('cache', n !== nom);
    });
  }
  function erreur(titre, texte) {
    $('erreur-titre').textContent = titre;
    $('erreur-texte').textContent = texte;
    ecran('erreur');
  }
  function appel(chemin, methode, corps) {
    var options = { method: methode, headers: {} };
    if (corps) { options.headers['Content-Type'] = 'application/json'; options.body = JSON.stringify(corps); }
    return fetch(API + chemin, options).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) { return { ok: r.ok, statut: r.status, donnees: d }; });
    }).catch(function () { return { ok: false, statut: 0, donnees: {} }; });
  }
  function messageErreur(res) {
    if (res.statut === 0) return 'Connexion impossible. Vérifie ta connexion et réessaie.';
    return (typeof res.donnees.detail === 'string') ? res.donnees.detail : 'Une erreur est survenue. Réessaie dans un instant.';
  }
  function lienSalle(c) { return 'https://edukatchat.org/salle.html?c=' + c; }

  function copier(texte, messageEl, ok) {
    function fin(bon) { if (messageEl) { messageEl.style.color = bon ? '#15803d' : ''; messageEl.textContent = bon ? ok : 'Copie impossible : sélectionne le lien et copie-le à la main.'; } }
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(texte).then(function () { fin(true); }, function () { fin(false); }); return; }
    } catch (e) { /* repli ci-dessous */ }
    fin(false);
  }


  /* ---------- Libellés selon l'objectif ---------- */
  function adapterFormulaire() {
    var expose = ($('c-objectif').value === 'expose'), exo = ($('c-objectif').value === 'exercices');
    var EXO_DEF = 'Mathématiques\nSciences\nLettres';
    $('c-titre-label').textContent = expose ? 'Thème de l\u2019exposé (une phrase précise)' : 'Titre de la salle';
    $('c-titre-aide').textContent = expose ? 'L\u2019assistant s\u2019appuie sur ce thème pour proposer les parties : écris une phrase, pas un seul mot. Exemple : « Le cacao en Côte d\u2019Ivoire : culture et économie ».' : '';
    $('c-titre').placeholder = expose ? 'Ex. : Le cacao en Côte d\u2019Ivoire' : 'Ex. : Révision BEPC de maths';
    if (exo) {
      $('c-titre').placeholder = 'Ex. : Exercices de 3e du groupe A';
      $('c-chap-label').textContent = 'Rubriques (une par ligne, de 1 à 12) : matières ou thèmes';
      $('c-chap-aide').textContent = 'Dans chaque rubrique, vous déposez un exercice en photo ; les camarades proposent leurs solutions. Pas de fiche ni de plan de révision.';
      if (!$('c-chapitres').value.trim()) $('c-chapitres').value = EXO_DEF;
      $('btn-suggerer').classList.add('cache'); $('c-sug-note').classList.add('cache');
      return;
    }
    $('btn-suggerer').classList.toggle('cache', !!etat.binome); $('c-sug-note').classList.toggle('cache', !!etat.binome);
    if ($('c-chapitres').value === EXO_DEF) $('c-chapitres').value = '';
    $('c-chap-label').textContent = expose ? 'Parties de l\u2019exposé (une par ligne, une par élève)' : 'Chapitres à réviser (un par ligne, de 1 à 12)';
    $('c-chap-aide').textContent = expose ? 'Un exposé porte sur un thème : découpe-le en parties que vous vous répartirez (de 1 à 12).' : '';
    var zone = $('c-chapitres');
    if (expose && !zone.value.trim()) zone.value = 'Introduction\nDéveloppement\nConclusion';
    zone.placeholder = expose ? 'Introduction\nLes origines\nConclusion' : 'Calcul littéral\nThéorème de Thalès\nStatistiques';
  }

  /* ---------- Mes salles (mémorisées sur cet appareil) ---------- */
  function salleMemorisees() {
    try { var l = JSON.parse(lire('eduka_salles') || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; }
  }
  function memoriserSalle(c, titre) {
    var l = salleMemorisees().filter(function (x) { return x && x.code !== c; });
    l.unshift({ code: c, titre: String(titre || '').slice(0, 60) });
    ecrire('eduka_salles', JSON.stringify(l.slice(0, 8)));
  }
  function oublierSalle(c) {
    var l = salleMemorisees().filter(function (x) { return x && x.code !== c; });
    ecrire('eduka_salles', JSON.stringify(l));
  }
  /* ❖ 02/12/2026 : « n nouveautés » à côté de chaque salle (ce que les camarades ont ajouté depuis ta dernière visite). */
  function pastillesListe(l) {
    if (!l || !l.length || !etat.appareil || etat.appareil.length < 16) return;
    appel('/nouveautes', 'POST', { appareil: etat.appareil, codes: l.map(function (x) { return x.code; }) }).then(function (res) {
      if (!res.ok || !res.donnees || !res.donnees.nouveautes) return;
      var nouv = res.donnees.nouveautes;
      Array.prototype.forEach.call($('liste-salles').children, function (li) {
        var v = nouv[li.dataset.code];
        if (!v || !v.n) return;
        var det = [];
        if (v.fil) det.push(v.fil + ' message' + (v.fil > 1 ? 's' : ''));
        if (v.photos) det.push(v.photos + ' photo' + (v.photos > 1 ? 's' : ''));
        if (v.solutions) det.push(v.solutions + ' solution' + (v.solutions > 1 ? 's' : ''));
        if (v.fiches) det.push(v.fiches + ' fiche' + (v.fiches > 1 ? 's' : ''));
        var p = el('span', 'pastille-salle', v.n > 9 ? '9+' : String(v.n));
        p.title = det.join(', ');
        p.setAttribute('aria-label', 'Nouveautés : ' + det.join(', '));
        var lien = li.querySelector('a.membre-nom'); if (lien) lien.appendChild(p);
      });
    });
  }
  function afficherListe(l) {
    var ul = $('liste-salles'); ul.textContent = '';
    l.forEach(function (x) {
      var li = el('li', 'membre');
      var a = el('a', 'membre-nom', '👥 ' + x.titre); a.href = '?c=' + encodeURIComponent(x.code);
      li.dataset.code = x.code;
      li.appendChild(a);
      var bR = el('button', 'btn-petit', 'Retirer'); bR.type = 'button';
      bR.setAttribute('aria-label', 'Retirer cette salle de ma liste');
      bR.addEventListener('click', function () {
        if (confirm('Retirer cette salle de ta liste ? (Elle n\u2019est pas supprimée pour les autres.)')) { oublierSalle(x.code); afficherListe(salleMemorisees()); }
      });
      li.appendChild(bR); ul.appendChild(li);
    });
    pastillesListe(l);
    var prem = estPremium();
    ['btn-binome', 'btn-nouvelle'].forEach(function (id) { $(id).classList.toggle('cache', !prem); });
    $('bloc-premium').classList.toggle('cache', prem);
    ecran('liste');
  }

  /* ---------- Création ---------- */
  function modeBinome(actif) {
    etat.binome = !!actif;
    ['c-bloc-haut', 'c-bloc-classe', 'btn-suggerer', 'c-sug-note'].forEach(function (id) { $(id).classList.toggle('cache', !!actif); });
    $('creation-titre').textContent = actif ? 'Étudier en binôme' : 'Créer une salle d\u2019étude';
    $('cree-info').textContent = actif ? 'Envoie ce lien à ton camarade (2 personnes en tout) :' : 'Envoie ce lien à tes camarades (2 à 5 personnes en tout) :';
    if (actif) $('c-objectif').value = 'autre';
  }
  function afficherCreation(binome) {
    modeBinome(binome === true);
    var sceau = sceauSalle();
    if (!estPremium()) { erreur('Créer une salle : réservé aux abonnés Premium', "Pour créer une salle, connecte-toi à EdukaTchat avec ton abonnement Premium. Pour rejoindre la salle d\u2019un camarade, ouvre le lien qu\u2019il t\u2019a envoyé : aucun abonnement n\u2019est nécessaire."); return; }
    $('c-pseudo').value = lire('eduka_salle_pseudo');
    adapterFormulaire();
    ecran('creation');
  }
  /* Un exposé a besoin d'un thème précis : un seul mot (ex. « Potassage ») met l'assistant en difficulté. */
  function themeTropCourt() {
    if ($('c-objectif').value !== 'expose' || etat.binome) return false;
    var t = $('c-titre').value.trim();
    return t.split(/\s+/).filter(Boolean).length < 3 || t.length < 15;
  }
  var MSG_THEME = 'Pour un exposé, écris un thème précis en une phrase (au moins 3 mots), par exemple « La culture du cacao en Côte d\u2019Ivoire ». Un seul mot ne suffit pas pour que l\u2019assistant propose de bonnes parties.';
  function creer() {
    var msg = $('creation-msg'); msg.textContent = '';
    var chapitres = $('c-chapitres').value.split('\n').map(function (l) { return l.trim(); }).filter(Boolean);
    var titreSalle = etat.binome ? ('Binôme' + ($('c-matiere').value.trim() ? ' \u2014 ' + $('c-matiere').value.trim() : '')).slice(0, 60) : $('c-titre').value.trim();
    if (!titreSalle) { msg.textContent = 'Donne un titre à la salle.'; return; }
    if (themeTropCourt()) { msg.textContent = MSG_THEME; return; }
    if (chapitres.length < 1 || chapitres.length > 12) { msg.textContent = 'Écris entre 1 et 12 lignes, une par partie ou par chapitre.'; return; }
    if (!$('c-pseudo').value.trim()) { msg.textContent = 'Choisis un pseudonyme.'; return; }
    var b = $('btn-creer'); b.disabled = true; b.textContent = 'Création…';
    appel('', 'POST', {
      matricule: sceauSalle(), appareil: etat.appareil, pseudo: $('c-pseudo').value.trim(),
      titre: titreSalle, matiere: $('c-matiere').value.trim(), classe: etat.binome ? '' : $('c-classe').value.trim(),
      objectif: etat.binome ? 'autre' : $('c-objectif').value, date_cible: etat.binome ? '' : $('c-date').value, taches: chapitres, binome: !!etat.binome
    }).then(function (res) {
      b.disabled = false; b.textContent = 'Créer la salle';
      if (!res.ok) { msg.textContent = (res.statut === 404) ? "Cette fonction n'est pas disponible pour le moment." : messageErreur(res); return; }
      ecrire('eduka_salle_pseudo', $('c-pseudo').value.trim());
      code = res.donnees.code;
      var lien = res.donnees.lien;
      $('cree-lien').textContent = lien;
      $('btn-copier').onclick = function () { copier(lien, $('btn-copier'), ''); $('btn-copier').textContent = 'Lien copié ✓'; };
      $('btn-whatsapp').href = 'https://wa.me/?text=' + encodeURIComponent('Rejoins ma salle d’étude EdukaTchat : ' + lien);
      $('btn-entrer').onclick = function () { history.replaceState(null, '', '?c=' + code); charger(); };
      ecran('cree');
    });
  }

  /* ---------- Accueil (rejoindre) ---------- */
  function afficherAccueil(d) {
    var meta = [OBJECTIFS[d.objectif] || '', d.matiere, d.classe].filter(Boolean).join(' · ');
    $('accueil-meta').textContent = meta || 'Salle d’étude';
    $('accueil-meta').classList.toggle('cache', !meta);
    $('accueil-titre').textContent = d.titre;
    $('accueil-createur').textContent = 'Salle ouverte par ' + d.createur_pseudo;
    var p = d.places_restantes;
    $('accueil-infos').textContent = d.nb_taches + ' chapitres à réviser · ' + d.nb_membres + ' membre' + (d.nb_membres > 1 ? 's' : '') +
      ' · ' + (p > 1 ? p + ' places restantes' : (p === 1 ? 'dernière place' : 'salle complète'));
    $('pseudo').value = lire('eduka_salle_pseudo');
    if (p <= 0) { $('accueil-msg').textContent = 'Cette salle est complète.'; $('btn-rejoindre').disabled = true; }
    ecran('accueil');
  }
  function rejoindre() {
    if (etat.occupe) return;
    var pseudo = $('pseudo').value.trim();
    if (!pseudo) { $('accueil-msg').textContent = 'Choisis un pseudonyme.'; return; }
    etat.occupe = true; $('btn-rejoindre').disabled = true; $('accueil-msg').textContent = '';
    appel('/' + code + '/rejoindre', 'POST', { appareil: etat.appareil, pseudo: pseudo }).then(function (res) {
      etat.occupe = false; $('btn-rejoindre').disabled = false;
      if (!res.ok) { $('accueil-msg').textContent = messageErreur(res); return; }
      ecrire('eduka_salle_pseudo', res.donnees.pseudo);
      actualiser();
    });
  }

  /* ---------- La salle ---------- */
  function jours(d) {
    if (d.jours_restants == null) return 'Ouverte jusqu’au ' + d.expire_le.slice(8, 10) + '/' + d.expire_le.slice(5, 7);
    if (d.jours_restants < 0) return 'Date passée';
    if (d.jours_restants === 0) return 'C’est aujourd’hui !';
    return 'J-' + d.jours_restants;
  }
  function afficherSalle(d) {
    etat.donnees = d;
    majBarresSymboles();
    memoriserSalle(code, d.titre);
    $('salle-meta').textContent = [OBJECTIFS[d.objectif] || '', d.matiere, d.classe].filter(Boolean).join(' · ') || 'Salle';
    $('salle-jours').textContent = jours(d);
    $('salle-titre').textContent = d.titre;
    $('salle-pct').textContent = d.progression_groupe + ' %';
    $('salle-barre').style.width = d.progression_groupe + '%';

    $('consigne-bloc').classList.toggle('cache', !d.consigne);
    $('consigne-texte').textContent = d.consigne || '';
    $('consigne-edition').classList.toggle('cache', !d.est_createur);
    if (d.est_createur && $('consigne-form').classList.contains('cache')) { $('consigne-saisie').value = d.consigne || ''; }
    var plan = $('liste-plan'); plan.textContent = '';
    // 24/11/2026 : demandes d'aide bien visibles (encadré rouge) avec un moyen d'aider (encouragement) et le conseil pour le faire
    var encAides = document.getElementById('plan-aides');
    if (!encAides) {
      encAides = el('div', 'bulle-comm'); encAides.id = 'plan-aides';
      encAides.style.cssText = 'background:rgba(239,68,68,.10);border:1px solid #DC2626;margin:0 0 12px;';
      plan.parentNode.insertBefore(encAides, plan);
    }
    encAides.textContent = '';
    var demandes = [];
    d.plan.forEach(function (t, k) { (t.aides || []).forEach(function (nom) { if (nom !== d.moi) demandes.push({ nom: nom, chap: t.texte, index: k }); }); });
    if (demandes.length) {
      encAides.appendChild(el('strong', '', '🙋 ' + (demandes.length > 1 ? 'Des camarades demandent de l\u2019aide' : 'Un camarade demande de l\u2019aide')));
      demandes.forEach(function (x) {
        var ligne = el('div', '', '');
        ligne.style.cssText = 'margin-top:8px;';
        ligne.appendChild(el('span', '', x.nom + ' bloque sur « ' + x.chap + ' » '));
        var be = el('button', 'btn-petit', '💪 Encourager ' + x.nom); be.type = 'button';
        be.addEventListener('click', function () { reagir(x.nom, 'courage'); be.textContent = 'Encouragement envoyé ✓'; be.disabled = true; });
        ligne.appendChild(be);
        var br = el('button', 'btn-petit', '💬 Répondre à ' + x.nom); br.type = 'button';
        br.addEventListener('click', function () { ouvrirFil(x.index, x.chap); });
        ligne.appendChild(br);
        encAides.appendChild(ligne);
      });
      var conseil = el('div', 'doux', 'Comment l\u2019aider : relis ensemble la fiche de ce chapitre, explique-lui avec tes mots l\u2019exercice qu\u2019il a raté, puis réponds-lui dans la discussion du chapitre et envoie-lui un encouragement.');
      conseil.style.cssText = 'margin-top:8px;';
      encAides.appendChild(conseil);
      encAides.style.display = '';
    } else { encAides.style.display = 'none'; }
    // 24/11/2026 : rappel au créateur (fiches à générer) et information pour les camarades (fiche pas encore prête)
    var sansFiche = d.plan.filter(function (t) { return !t.fiche; }).length;
    var rappel = document.getElementById('plan-rappel');
    if (!rappel) {
      rappel = el('div', 'bulle-comm'); rappel.id = 'plan-rappel';
      rappel.style.cssText = 'background:rgba(245,158,11,.16);border:1px solid #D97706;margin:0 0 12px;';
      plan.parentNode.insertBefore(rappel, plan);
    }
    if (d.est_createur && estEleve() && (sansFiche > 0 || etat.genTout)) {
      rappel.textContent = '';
      if (etat.genTout) {
        rappel.appendChild(el('strong', '', '⏳ Génération en cours : ' + etat.genTout.fait + ' / ' + etat.genTout.total + ' fiche' + (etat.genTout.total > 1 ? 's' : '') + ' prête' + (etat.genTout.fait > 1 ? 's' : '') + '. '));
        rappel.appendChild(document.createTextNode('Garde cette page ouverte (environ 30 secondes par fiche).'));
      } else {
        rappel.appendChild(document.createTextNode('✨ À faire : génère la fiche de chaque chapitre. ' +
          'Tes camarades travaillent à partir de ces fiches : tant qu\u2019elles ne sont pas générées, ils ne voient aucun contenu. ' +
          (sansFiche === d.plan.length ? 'Aucune fiche n\u2019est prête pour l\u2019instant.' : sansFiche + ' chapitre' + (sansFiche > 1 ? 's' : '') + ' sans fiche sur ' + d.plan.length + '.')));
        if (sansFiche > 1) {
          var bt = el('button', 'btn-petit btn-generer', '✨ Générer toutes les fiches (' + sansFiche + ')'); bt.type = 'button';
          bt.style.cssText = 'display:block;margin-top:8px;';
          bt.addEventListener('click', function () { genererToutesLesFiches(); });
          rappel.appendChild(bt);
        }
      }
      rappel.classList.remove('cache'); rappel.style.display = '';
    } else { rappel.style.display = 'none'; }
    var exo = (d.objectif === 'exercices');
    if (exo) { rappel.style.display = 'none'; encAides.style.display = 'none'; }
    $('salle-pct-ligne').classList.toggle('cache', exo); $('salle-barre-ligne').classList.toggle('cache', exo);
    d.plan.forEach(function (t, i) {
      if (exo) {
        var lx = el('li', 'tache rub rub-' + (i % 6)), cx = el('div', 'tache-corps');
        cx.appendChild(el('div', 'tache-nom', t.texte));
        cx.appendChild(el('div', 'tache-info', (t.nb_img || 0) + ' exercice' + (t.nb_img > 1 ? 's' : '') + ' en photo'));
        var ax = el('div', 'tache-info');
        var bx = el('button', 'btn-petit', '📷 Exercices et solutions' + (t.nb_img ? ' (' + t.nb_img + ')' : '') + (t.nb_fil ? ' · 💬 ' + t.nb_fil : '')); bx.type = 'button';
        bx.addEventListener('click', function () { ouvrirFil(i, t.texte); });
        ax.appendChild(bx); cx.appendChild(ax); lx.appendChild(cx); plan.appendChild(lx);
        return;
      }
      var fait = d.mes_faits.indexOf(i) !== -1;
      var li = el('li', 'tache' + (fait ? ' fait' : ''));
      var cb = el('input'); cb.type = 'checkbox'; cb.checked = fait;
      cb.setAttribute('aria-label', 'Chapitre révisé : ' + t.texte);
      cb.addEventListener('change', function () { cocher(i, cb.checked); });
      var corps = el('div', 'tache-corps');
      corps.appendChild(el('div', 'tache-nom', t.texte));
      var info = t.nb_faits + ' / ' + d.membres.length + ' ont révisé ce chapitre';
      if (t.aides.length) info += ' · 🙋 ' + t.aides.join(', ') + (t.aides.length > 1 ? ' demandent' : ' demande') + ' de l’aide';
      corps.appendChild(el('div', 'tache-info', info));
      if (t.commentaire) {
        var bulle = el('div', 'bulle-comm');
        bulle.appendChild(el('strong', '', '💬 Commentaire du créateur : '));
        bulle.appendChild(document.createTextNode(t.commentaire));
        corps.appendChild(bulle);
      }
      {
        var actF = el('div', 'tache-info'), exp = (d.objectif === 'expose');
        if (t.fiche) {
          var bf = el('button', 'btn-petit btn-fiche', (exp ? '📖 Fiche de départ' : '📖 Fiche du chapitre')); bf.type = 'button';
          bf.addEventListener('click', function () { ouvrirChapitre(i); });
          actF.appendChild(bf);
        } else if (d.est_createur && estEleve()) {
          var bg = el('button', 'btn-petit btn-generer', (exp ? '✨ Générer la fiche de départ' : '✨ Générer la fiche')); bg.type = 'button';
          bg.addEventListener('click', function () { genererFiche(i, false, bg); });
          actF.appendChild(bg);
          var bi = el('button', 'btn-petit', '📥 Importer un paquet'); bi.type = 'button';
          bi.addEventListener('click', function () { importerPaquet(i); });
          actF.appendChild(bi);
        } else if (!d.est_createur) {
          actF.appendChild(el('span', 'doux', '⏳ Fiche pas encore prête : le créateur de la salle doit la générer.'));
        }
        if (actF.childNodes.length) corps.appendChild(actF);
      }
      if (d.objectif === 'expose') {
        var act = el('div', 'tache-info');
        if (!t.auteur) {
          var prendre = el('button', 'btn-petit', '✍️ Je prends cette section'); prendre.type = 'button';
          prendre.addEventListener('click', function () { prendreSection(i); });
          act.appendChild(prendre);
        } else {
          var mienne = (t.auteur === d.moi);
          act.appendChild(document.createTextNode('✍️ ' + (mienne ? 'Ta section' : 'Section de ' + t.auteur) + ' · ' + t.nb_car + ' caractère' + (t.nb_car > 1 ? 's' : '') + ' '));
          if (mienne || t.nb_car > 0 || d.est_createur) {
            var ouvrir = el('button', 'btn-petit' + (mienne ? ' btn-ecrire' : ''), mienne ? 'Écrire / modifier' : 'Lire'); ouvrir.type = 'button';
            ouvrir.addEventListener('click', function () { ouvrirSection(i); });
            act.appendChild(ouvrir);
          }
        }
        corps.appendChild(act);
      }
      {
        var actD = el('div', 'tache-info');
        var bd = el('button', 'btn-petit btn-question', '💬 Poser une question sur cette section' + (t.nb_fil ? ' (' + t.nb_fil + ')' : '') + (t.nb_img ? ' · 📷 ' + t.nb_img : '')); bd.type = 'button';
        bd.addEventListener('click', function () { ouvrirFil(i, t.texte); });
        actD.appendChild(bd); corps.appendChild(actD);
      }
      var moiAide = t.aides.indexOf(d.moi) !== -1;
      var aide = el('button', 'btn-petit' + (moiAide ? ' actif' : ''), moiAide ? '🙋 Aide demandée' : '🙋 Besoin d’aide');
      aide.type = 'button';
      if (fait) aide.classList.add('cache');
      aide.addEventListener('click', function () { demanderAide(i, !moiAide); });
      li.appendChild(cb); li.appendChild(corps); li.appendChild(aide);
      plan.appendChild(li);
    });

    $('btn-fil-general').textContent = '💬 Discussion de la salle' + (d.nb_fil_general ? ' (' + d.nb_fil_general + ')' : '') + (d.nb_img_general ? ' · 📷 ' + d.nb_img_general : '');
    majOnglets(d);
    var liste = $('liste-membres'); liste.textContent = '';
    d.membres.forEach(function (m) {
      var li = el('li', 'membre' + (m.moi ? ' moi' : ''));
      li.appendChild(el('span', 'membre-nom', m.pseudo + (m.createur ? ' ⭐' : '') + (m.moi ? ' (moi)' : '')));
      if (m.aides_utiles) {   // ❖ 02/12/2026 : solutions jugées utiles par les camarades (affiché seulement si > 0)
        var au = el('span', 'membre-aides', '🤝 ' + m.aides_utiles);
        au.title = m.aides_utiles + (m.aides_utiles > 1 ? ' aides jugées utiles' : ' aide jugée utile') + ' par les camarades';
        au.setAttribute('aria-label', au.title);
        li.appendChild(au);
      }
      if (d.objectif !== 'exercices') li.appendChild(el('span', 'membre-score', m.nb_faits + ' / ' + d.plan.length));
      if (!m.moi) {
        var r = el('div', 'reactions');
        Object.keys(REACTIONS).forEach(function (cle) {
          var b = el('button', 'btn-petit', REACTIONS[cle]); b.type = 'button';
          b.addEventListener('click', function () { reagir(m.pseudo, cle); });
          r.appendChild(b);
        });
        li.appendChild(r);
        if (d.est_createur) {
          var ret = el('button', 'btn-petit', 'Retirer'); ret.type = 'button';
          ret.addEventListener('click', function () { if (confirm('Retirer ' + m.pseudo + ' de la salle ?')) action('retirer', { cible: m.pseudo }); });
          li.appendChild(ret);
        } else {
          var sig = el('button', 'btn-petit', '⚑'); sig.type = 'button'; sig.title = 'Signaler'; sig.setAttribute('aria-label', 'Signaler ' + m.pseudo);
          sig.addEventListener('click', function () { if (confirm('Signaler ' + m.pseudo + ' ? Deux signalements retirent la personne de la salle.')) action('signaler', { cible: m.pseudo }, 'Merci, signalement enregistré.'); });
          li.appendChild(sig);
        }
      }
      liste.appendChild(li);
    });

    var zone = $('liste-recu'); zone.textContent = '';
    $('zone-recu').classList.toggle('cache', !d.reactions.length);
    d.reactions.forEach(function (r) { zone.appendChild(el('span', 'recu', (REACTIONS[r.type] || r.type) + ' de ' + r.de)); });

    var ld = $('liste-defis'); ld.textContent = '';
    (d.defis || []).forEach(function (x) {
      var li2 = el('li', 'membre');
      var a2 = el('a', 'membre-nom', '⚔️ ' + x.titre + ' (par ' + x.pseudo + ')');
      a2.href = 'https://edukatchat.org/defi.html?c=' + encodeURIComponent(x.code); a2.target = '_blank'; a2.rel = 'noopener';
      li2.appendChild(a2); ld.appendChild(li2);
    });
    afficherFiches(d);
    $('carte-suivi').classList.toggle('cache', !d.est_createur || d.objectif === 'exercices');
    $('btn-expose').classList.toggle('cache', d.objectif !== 'expose');
    $('btn-jury').classList.toggle('cache', d.objectif !== 'expose');
    $('btn-recherche').classList.toggle('cache', d.objectif !== 'expose');   // 13/12/2026 : recherche guidée, ouverte dans un nouvel onglet
    if (d.objectif === 'exercices') {
      $('plan-titre').textContent = 'Les rubriques d\u2019exercices';
      $('plan-aide').textContent = 'Choisis une rubrique, prends ton exercice en photo (1 par jour) et laisse tes camarades proposer leurs solutions. Marque-le « Résolu » quand tu as ta réponse.';
      $('btn-fil-general').classList.add('exo');
      $('btn-fil-general').textContent = '📷 Exercices hors rubrique et discussion' + (d.nb_img_general ? ' · 📷 ' + d.nb_img_general : '');
    } else {
      $('btn-fil-general').classList.remove('exo');
      $('plan-titre').textContent = (d.objectif === 'expose') ? 'Les sections de l\u2019exposé' : 'Mon plan de révision';
      $('plan-aide').textContent = (d.objectif === 'expose')
        ? 'Prends une section, rédige-la et dépose-la ; coche-la quand elle est terminée. Tout le monde peut lire les sections des autres.'
        : 'Coche un chapitre quand tu l\u2019as révisé. Si tu bloques, demande de l\u2019aide : tes camarades le verront.';
    }
    $('btn-quitter').classList.toggle('cache', d.est_createur);
    $('btn-fermer').classList.toggle('cache', !d.est_createur);
    $('btn-prolonger').classList.toggle('cache', !d.est_createur);
    ecran('salle');
  }


  /* ---------- Exposé : sections ---------- */
  function prendreSection(i) {
    appel('/' + code + '/section/prendre', 'POST', { appareil: etat.appareil, index: i }).then(function (res) {
      if (!res.ok) message(messageErreur(res));
      actualiser(true).then(function () { if (res.ok) ouvrirSection(i); });
    });
  }
  /* ---------- Fil d'entraide (24/11/2026) : par élément du plan (chapitre, partie, thème…) ou pour toute la salle (index -1) ---------- */
  var filCourant = null, filMinuterie = null;
  function arreterFil() { if (filMinuterie) { clearInterval(filMinuterie); filMinuterie = null; } filCourant = null; }
  function afficherFil(messages) {
    var ul = $('pf-liste'); ul.textContent = '';
    if (!messages.length) { ul.appendChild(el('li', 'doux', 'Aucun message pour l\u2019instant. Pose ta question ou propose ton aide.')); return; }
    messages.forEach(function (m) {
      var li = el('li', 'membre' + (m.moi ? ' moi' : ''));
      var corps = el('div', ''); corps.style.cssText = 'flex:1;min-width:0;';
      var tete = el('div', 'doux', m.pseudo + (m.moi ? ' (moi)' : '') + ' · ' + m.date); tete.style.fontSize = '.8rem';
      var txt = el('div', '', m.texte); txt.style.cssText = 'white-space:pre-wrap;overflow-wrap:anywhere;';
      corps.appendChild(tete); corps.appendChild(txt); li.appendChild(corps);
      if (m.peut_supprimer) {
        var b = el('button', 'btn-petit', '🗑'); b.type = 'button'; b.title = 'Supprimer ce message'; b.setAttribute('aria-label', 'Supprimer ce message');
        b.addEventListener('click', function () {
          appel('/' + code + '/fil/supprimer', 'POST', { appareil: etat.appareil, id: m.id }).then(function () { chargerFil(true); actualiser(true); });
        });
        li.appendChild(b);
      }
      ul.appendChild(li);
    });
  }
  function chargerFil(silencieux) {
    if (!filCourant) return;
    var idx = filCourant.index;
    appel('/' + code + '/fil/lire', 'POST', { appareil: etat.appareil, index: idx }).then(function (res) {
      if (!filCourant || filCourant.index !== idx) return;
      if (!res.ok) { if (!silencieux) $('pf-msg').textContent = messageErreur(res); return; }
      var liste = $('pf-liste'), enBas = liste.scrollHeight - liste.scrollTop - liste.clientHeight < 60;
      afficherFil(res.donnees.messages || []);
      if (enBas) { try { liste.scrollTop = liste.scrollHeight; } catch (e) {} }
    });
  }
  /* ---------- Photos d'exercices (25/11/2026) : réduites par le téléphone, visibles des seuls membres ---------- */
  var photoCache = {};
  function reduirePhoto(fichier, fin) {
    var url = URL.createObjectURL(fichier), img = new Image();
    img.onload = function () {
      try {
        var max = 1200, k = Math.min(1, max / Math.max(img.width, img.height));
        var c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
        var q = 0.74, data = c.toDataURL('image/jpeg', q);
        while (data.length * 0.75 > 250 * 1024 && q > 0.35) { q -= 0.08; data = c.toDataURL('image/jpeg', q); }
        URL.revokeObjectURL(url); fin(data.length * 0.75 > 280 * 1024 ? null : data);
      } catch (e) { fin(null); }
    };
    img.onerror = function () { URL.revokeObjectURL(url); fin(null); };
    img.src = url;
  }
  function agrandirPhoto(src) {
    var fond = document.createElement('div');
    fond.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.88);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:12px;cursor:zoom-out;';
    var big = document.createElement('img'); big.src = src; big.alt = 'Photo agrandie';
    big.style.cssText = 'max-width:100%;max-height:88vh;object-fit:contain;border-radius:8px;background:#fff;';
    var info = document.createElement('div'); info.textContent = 'Touche l\u2019écran pour fermer'; info.style.cssText = 'color:#fff;margin-top:10px;font-size:.9rem;';
    fond.appendChild(big); fond.appendChild(info);
    function fermer() { if (fond.parentNode) fond.parentNode.removeChild(fond); document.removeEventListener('keydown', touche); }
    function touche(e) { if (e.key === 'Escape') fermer(); }
    fond.addEventListener('click', fermer); document.addEventListener('keydown', touche);
    document.body.appendChild(fond);
  }
  /* ---------- Solutions proposées sous une photo d'exercice (25/11/2026) ---------- */
  var solOuvertes = {};
  function chargerSolutions(p, zone) {
    appel('/' + code + '/solution/liste', 'POST', { appareil: etat.appareil, image_id: p.id }).then(function (res) {
      if (!solOuvertes[p.id]) return;
      zone.textContent = '';
      if (!res.ok) { zone.appendChild(el('p', 'erreur-msg', messageErreur(res))); return; }
      var x = res.donnees, sols = x.solutions || [];
      function recharger() { chargerSolutions(p, zone); chargerPhotos(); }
      var boite = el('div', ''); boite.style.cssText = 'padding:10px;border-radius:10px;background:var(--fond);border:1px dashed var(--bord);';
      boite.appendChild(el('strong', '', '✍️ Solutions et pistes'));
      boite.appendChild(el('p', 'doux', x.resolu ? '✅ Cet exercice est marqué comme résolu.' : 'Explique ta démarche : c\u2019est en expliquant qu\u2019on apprend. Ne donne pas seulement le résultat.'));
      if (x.peut_resoudre) {
        var br = el('button', 'btn-petit', x.resolu ? '↩ Rouvrir l\u2019exercice' : '✅ Marquer comme résolu'); br.type = 'button';
        br.addEventListener('click', function () { appel('/' + code + '/solution/resoudre', 'POST', { appareil: etat.appareil, image_id: p.id, solution_id: x.resolu ? 0 : -1 }).then(recharger); });
        boite.appendChild(br);
      }
      if (!sols.length) boite.appendChild(el('p', 'doux', 'Aucune réponse pour l\u2019instant. Sois le premier à proposer une piste.'));
      sols.forEach(function (s) {
        var c = el('div', ''); c.style.cssText = 'margin:8px 0;padding:8px 10px;border-radius:8px;background:var(--carte);border:1px solid ' + (s.retenue ? '#16A34A' : 'var(--bord)') + ';';
        var t = el('div', 'doux', (s.retenue ? '⭐ Réponse retenue · ' : '') + s.pseudo + (s.moi ? ' (moi)' : '') + ' · ' + s.date); t.style.fontSize = '.82rem';
        var corps = el('div', '', s.texte); corps.style.cssText = 'white-space:pre-wrap;overflow-wrap:anywhere;margin:4px 0;';
        c.appendChild(t); c.appendChild(corps);
        var act = el('div', ''); act.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;';
        if (!s.moi) {
          var bu = el('button', 'btn-petit' + (s.j_ai_vote ? ' actif' : ''), '👍 Utile' + (s.utiles ? ' (' + s.utiles + ')' : '')); bu.type = 'button';
          bu.addEventListener('click', function () { appel('/' + code + '/solution/utile', 'POST', { appareil: etat.appareil, id: s.id }).then(recharger); });
          act.appendChild(bu);
        } else if (s.utiles) { act.appendChild(el('span', 'doux', '👍 ' + s.utiles + ' utile' + (s.utiles > 1 ? 's' : ''))); }
        if (x.peut_resoudre && !s.retenue) {
          var bk = el('button', 'btn-petit', '⭐ Retenir cette réponse'); bk.type = 'button';
          bk.addEventListener('click', function () { appel('/' + code + '/solution/resoudre', 'POST', { appareil: etat.appareil, image_id: p.id, solution_id: s.id }).then(recharger); });
          act.appendChild(bk);
        }
        if (s.peut_supprimer) {
          var bd = el('button', 'btn-petit', '🗑'); bd.type = 'button'; bd.title = 'Supprimer cette réponse'; bd.setAttribute('aria-label', 'Supprimer cette réponse');
          bd.addEventListener('click', function () { if (!confirm('Supprimer cette réponse ?')) return; appel('/' + code + '/solution/supprimer', 'POST', { appareil: etat.appareil, id: s.id }).then(recharger); });
          act.appendChild(bd);
        }
        if (act.childNodes.length) c.appendChild(act);
        boite.appendChild(c);
      });
      var ta = document.createElement('textarea'); ta.maxLength = 2000; ta.style.minHeight = '110px';
      boite.appendChild(barreSymboles(ta));
      ta.placeholder = 'Écris ta solution ou ta piste (2000 caractères au maximum).';
      var cpt = el('div', 'doux', '0 / 2000'); ta.addEventListener('input', function () { cpt.textContent = ta.value.length + ' / 2000'; });
      var msg = el('p', 'erreur-msg', ''); msg.setAttribute('role', 'alert');
      var bs = el('button', 'btn', 'Envoyer ma réponse'); bs.type = 'button';
      bs.addEventListener('click', function () {
        var texte = ta.value.trim(); msg.classList.remove('ok-msg');
        if (texte.length < 3) { msg.textContent = 'Écris ta solution ou ta piste.'; return; }
        bs.disabled = true; msg.textContent = '';
        appel('/' + code + '/solution/ecrire', 'POST', { appareil: etat.appareil, image_id: p.id, texte: texte }).then(function (r2) {
          bs.disabled = false;
          if (!r2.ok) { msg.textContent = messageErreur(r2); return; }
          recharger();
        });
      });
      boite.appendChild(ta); boite.appendChild(cpt); boite.appendChild(msg); boite.appendChild(bs);
      zone.appendChild(boite);
    });
  }
  function afficherPhotos(images) {
    var zone = $('pf-photos-liste'); zone.textContent = '';
    if (!images.length) { zone.appendChild(el('p', 'doux', 'Aucune photo pour l\u2019instant. Propose celle d\u2019un exercice sur lequel tu veux de l\u2019aide ou que tu veux partager.')); return; }
    images.forEach(function (p) {
      var carte = el('div', ''); carte.style.cssText = 'margin:0 0 12px;padding:8px;border-radius:10px;border:1px solid var(--bord);';
      var tete = el('div', 'doux', '📷 ' + p.pseudo + (p.moi ? ' (moi)' : '') + ' · ' + p.date + (p.signale ? ' · 🚩 signalée' : '') + (p.resolu ? ' · ✅ résolu' : '')); tete.style.fontSize = '.85rem';
      carte.appendChild(tete);
      if (p.legende) { var lg = el('div', '', p.legende); lg.style.cssText = 'font-weight:600;margin:4px 0;overflow-wrap:anywhere;'; carte.appendChild(lg); }
      var img = document.createElement('img'); img.alt = 'Photo d\u2019exercice proposée par ' + p.pseudo; img.style.cssText = 'width:100%;height:auto;border-radius:8px;background:#f1f5f9;min-height:60px;';
      if (photoCache[p.id]) { img.src = photoCache[p.id]; }
      else { appel('/' + code + '/image/voir', 'POST', { appareil: etat.appareil, id: p.id }).then(function (r) { if (r.ok && r.donnees.image) { photoCache[p.id] = r.donnees.image; img.src = r.donnees.image; } }); }
      img.style.cursor = 'zoom-in'; img.title = 'Touche pour agrandir';
      img.addEventListener('click', function () { if (img.src) agrandirPhoto(img.src); });
      carte.appendChild(img);
      var bar = el('div', ''); bar.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;margin-top:6px;';
      var zoneSol = el('div', ''); zoneSol.style.cssText = 'margin-top:8px;';
      var bsol = el('button', 'btn-petit' + (solOuvertes[p.id] ? ' actif' : ''), '✍️ Solutions' + (p.nb_sol ? ' (' + p.nb_sol + ')' : '')); bsol.type = 'button';
      bsol.addEventListener('click', function () {
        if (solOuvertes[p.id]) { delete solOuvertes[p.id]; zoneSol.textContent = ''; bsol.classList.remove('actif'); }
        else { solOuvertes[p.id] = true; bsol.classList.add('actif'); chargerSolutions(p, zoneSol); }
      });
      bar.appendChild(bsol);
      if (!p.moi && !p.signale) {
        var bs = el('button', 'btn-petit', '🚩 Signaler'); bs.type = 'button';
        bs.addEventListener('click', function () { if (!confirm('Signaler cette photo ? Elle sera masquée pour les autres membres.')) return; appel('/' + code + '/image/signaler', 'POST', { appareil: etat.appareil, id: p.id, valeur: 1 }).then(function () { chargerPhotos(); actualiser(true); }); });
        bar.appendChild(bs);
      }
      if (p.signale && p.est_createur) {
        var br = el('button', 'btn-petit', '✅ Rétablir'); br.type = 'button';
        br.addEventListener('click', function () { appel('/' + code + '/image/signaler', 'POST', { appareil: etat.appareil, id: p.id, valeur: 0 }).then(function () { chargerPhotos(); actualiser(true); }); });
        bar.appendChild(br);
      }
      if (p.peut_supprimer) {
        var bx = el('button', 'btn-petit', '🗑 Supprimer'); bx.type = 'button';
        bx.addEventListener('click', function () { if (!confirm('Supprimer cette photo ?')) return; appel('/' + code + '/image/supprimer', 'POST', { appareil: etat.appareil, id: p.id }).then(function () { chargerPhotos(); actualiser(true); }); });
        bar.appendChild(bx);
      }
      if (bar.childNodes.length) carte.appendChild(bar);
      carte.appendChild(zoneSol); if (solOuvertes[p.id]) chargerSolutions(p, zoneSol);
      zone.appendChild(carte);
    });
  }
  function chargerPhotos() {
    if (!filCourant) return;
    var idx = filCourant.index;
    appel('/' + code + '/image/liste', 'POST', { appareil: etat.appareil, index: idx }).then(function (res) {
      if (!filCourant || filCourant.index !== idx || !res.ok) return;
      afficherPhotos(res.donnees.images || []);
    });
  }
  function envoyerPhoto(fichier) {
    if (!filCourant || !fichier) return;
    var msg = $('pf-photo-msg'), btn = $('pf-photo-btn'); msg.classList.remove('ok-msg'); msg.textContent = '';
    if (!/^image\/(jpeg|png)$/.test(fichier.type)) { msg.textContent = 'Choisis une photo au format JPG ou PNG.'; return; }
    btn.disabled = true; btn.textContent = '⏳ Envoi de la photo…';
    reduirePhoto(fichier, function (data) {
      if (!data) { btn.disabled = false; btn.textContent = '📷 Ajouter la photo d’un exercice'; msg.textContent = 'Photo illisible ou trop lourde. Réessaie avec une autre photo.'; return; }
      appel('/' + code + '/image/ajouter', 'POST', { appareil: etat.appareil, index: filCourant.index, legende: $('pf-photo-legende').value.trim(), image: data }).then(function (res) {
        btn.disabled = false; btn.textContent = '📷 Ajouter la photo d’un exercice';
        if (!res.ok) { msg.textContent = messageErreur(res); return; }
        $('pf-photo-legende').value = ''; msg.classList.add('ok-msg'); msg.textContent = 'Photo ajoutée ✓';
        chargerPhotos(); actualiser(true);
      });
    });
  }
  /* 12/12/2026 : onglets Mon plan / Discussion (la discussion était cachée en bas de page) */
  function totalEchanges(d) {
    var n = (d.nb_fil_general || 0) + (d.nb_img_general || 0);
    (d.plan || []).forEach(function (t) { n += (t.nb_fil || 0) + (t.nb_img || 0); });
    return n;
  }
  function majOnglets(d) {
    var cle = 'eduka_salle_vu_' + code, total = totalEchanges(d);
    var enDisc = $('ecran-salle').classList.contains('mode-disc');
    if (enDisc) { ecrire(cle, String(total)); }
    var nouveau = Math.max(0, total - (parseInt(lire(cle), 10) || 0));
    var b = $('badge-disc');
    b.textContent = nouveau > 99 ? '99+' : String(nouveau);
    b.classList.toggle('cache', !nouveau || enDisc);
    var s = $('pf-sujet'), courant = filCourant ? filCourant.index : -1;
    s.textContent = '';
    var o0 = el('option', '', 'Toute la salle'); o0.value = '-1'; s.appendChild(o0);
    (d.plan || []).forEach(function (t, i) {
      var txt = String(t.texte || ''); if (txt.length > 50) txt = txt.slice(0, 48) + '…';
      var o = el('option', '', 'Chapitre : ' + txt); o.value = String(i); s.appendChild(o);
    });
    s.value = String(courant);
  }
  function modeDisc(actif) {
    $('ecran-salle').classList.toggle('mode-disc', actif);
    $('onglet-plan').setAttribute('aria-selected', actif ? 'false' : 'true');
    $('onglet-disc').setAttribute('aria-selected', actif ? 'true' : 'false');
    if (actif && etat.donnees) { ecrire('eduka_salle_vu_' + code, String(totalEchanges(etat.donnees))); $('badge-disc').classList.add('cache'); }
  }
  function ouvrirFil(index, titre) {
    fermerPanneaux();
    modeDisc(true);
    if ($('pf-sujet')) $('pf-sujet').value = String(index);
    filCourant = { index: index };
    $('pf-titre').textContent = index < 0 ? '💬 Discussion de la salle' : '💬 ' + titre;
    $('pf-msg').textContent = ''; $('pf-saisie').value = ''; $('pf-compteur').textContent = '0 / 300';
    $('pf-liste').textContent = ''; $('pf-photos-liste').textContent = ''; $('pf-photo-msg').textContent = ''; $('pf-photo-legende').value = '';
    $('panneau-fil').classList.remove('cache');
    $('onglets-salle').scrollIntoView({ behavior: 'smooth', block: 'start' });
    chargerFil(false); chargerPhotos();
    filMinuterie = setInterval(function () { if (!document.hidden) chargerFil(true); }, 15000);
  }
  function envoyerFil() {
    if (!filCourant) return;
    var texte = $('pf-saisie').value.trim();
    if (!texte) { $('pf-msg').textContent = 'Écris un message.'; return; }
    $('pf-msg').textContent = ''; $('pf-envoyer').disabled = true;
    appel('/' + code + '/fil/ecrire', 'POST', { appareil: etat.appareil, index: filCourant.index, texte: texte }).then(function (res) {
      $('pf-envoyer').disabled = false;
      if (!res.ok) { $('pf-msg').textContent = messageErreur(res); return; }
      $('pf-saisie').value = ''; $('pf-compteur').textContent = '0 / 300';
      chargerFil(true); actualiser(true);
    });
  }
  function fermerPanneaux() { modeDisc(false); arreterFil(); $('panneau-fil').classList.add('cache'); $('panneau-section').classList.add('cache'); $('panneau-expose').classList.add('cache'); $('panneau-chapitre').classList.add('cache'); $('panneau-jury').classList.add('cache'); }

  /* ---------- Fiche de chapitre générée par l'assistant (créateur Premium ; lue par tous les membres) ---------- */
  function genererFiche(i, regenerer, bouton) {
    var msg = $('plan-msg'); msg.textContent = ''; msg.style.color = '';
    var avant = bouton ? bouton.textContent : '';
    if (bouton) { bouton.disabled = true; bouton.textContent = '⏳ L\u2019assistant prépare la fiche… (environ 30 secondes)'; }
    $('pc-msg').style.color = ''; if (regenerer) $('pc-msg').textContent = 'L\u2019assistant prépare une nouvelle fiche… (environ 30 secondes)';
    appel('/' + code + '/contenu/generer', 'POST', { appareil: etat.appareil, matricule: sceauSalle(), index: i, regenerer: !!regenerer }).then(function (res) {
      if (bouton) { bouton.disabled = false; bouton.textContent = avant; }
      if (!res.ok) { (regenerer ? $('pc-msg') : msg).textContent = messageErreur(res); return; }
      actualiser(true).then(function () { ouvrirChapitre(i); });
    });
  }
  /* 24/11/2026 : génère, l'une après l'autre, toutes les fiches manquantes (le serveur applique les mêmes règles que pour une fiche seule). */
  function genererToutesLesFiches() {
    if (etat.genTout || !etat.donnees) return;
    var manquants = [];
    etat.donnees.plan.forEach(function (t, i) { if (!t.fiche) manquants.push(i); });
    if (!manquants.length) return;
    var msg = $('plan-msg'); msg.textContent = ''; msg.style.color = '';
    etat.genTout = { fait: 0, total: manquants.length };
    afficherSalle(etat.donnees);
    function suite(k) {
      if (k >= manquants.length) { etat.genTout = null; actualiser(true); return; }
      appel('/' + code + '/contenu/generer', 'POST', { appareil: etat.appareil, matricule: sceauSalle(), index: manquants[k], regenerer: false }).then(function (res) {
        if (!res.ok) {
          msg.textContent = messageErreur(res) + (k > 0 ? ' (' + k + ' fiche' + (k > 1 ? 's' : '') + ' déjà générée' + (k > 1 ? 's' : '') + '.)' : '');
          etat.genTout = null; actualiser(true); return;
        }
        etat.genTout.fait = k + 1;
        actualiser(true).then(function () { suite(k + 1); });
      });
    }
    suite(0);
  }
  function habillerFiche(c) {
    var classes = { 'a retenir': 'sec-retenir', 'vocabulaire': 'sec-vocab', 'exemple': 'sec-exemple', 'erreurs a eviter': 'sec-erreurs',
      'astuce': 'sec-astuce', 'exercices': 'sec-exos', 'corriges': 'sec-corriges', 'mes reponses': 'sec-reponses',
      'idees cles': 'sec-retenir', 'plan conseille pour ta partie': 'sec-exemple', 'pieges a eviter': 'sec-erreurs',
      'pistes de recherche': 'sec-exos', "astuce pour l'oral": 'sec-astuce' };
    Array.prototype.forEach.call(c.querySelectorAll('h2, h3'), function (h) {
      var cle = h.textContent.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
      if (classes[cle]) h.classList.add('sec', classes[cle]);
    });
  }
  /* Les corrigés ne sont envoyés par le serveur qu'une fois ouverts (tous les membres ont coché le chapitre, ou le créateur les ouvre). */
  function afficherCorriges(c, x, i) {
    if (!x.a_corriges) return;
    var zone = el('div', 'zone-corriges'); c.appendChild(zone);
    if (x.corriges_ouverts) {
      var corps = el('div', 'corriges-corps');
      if (window.EdukaRendu) window.EdukaRendu.rendre(x.corriges, corps); else corps.textContent = x.corriges;
      var bm = el('button', 'btn-petit', '🙈 Masquer les corrigés'); bm.type = 'button';
      bm.addEventListener('click', function () {
        var cache = corps.classList.toggle('cache');
        bm.textContent = cache ? '👁 Afficher les corrigés' : '🙈 Masquer les corrigés';
      });
      zone.appendChild(bm); zone.appendChild(corps);
      return;
    }
    var h = el('h2', 'sec sec-corriges', 'Corrigés'); zone.appendChild(h);
    zone.appendChild(el('p', 'corriges-verrou', (x.nb_exercices ? '🔒 Les corrigés s\u2019ouvrent quand tous les membres ont répondu à tous les exercices.' : '🔒 Les corrigés s\u2019ouvrent quand tous les membres ont coché ce chapitre (' + x.nb_faits + ' sur ' + x.nb_membres + '). Fais les exercices seul, puis coche le chapitre.')));
    if (x.peut_ouvrir_corriges) {
      var b = el('button', 'btn-petit', 'Ouvrir les corrigés maintenant (créateur)'); b.type = 'button';
      b.addEventListener('click', function () {
        if (!confirm('Ouvrir les corrigés pour tout le groupe, même si certains n\u2019ont pas fini ?')) return;
        appel('/' + code + '/contenu/corriges', 'POST', { appareil: etat.appareil, index: i }).then(function (res) {
          if (!res.ok) { $('pc-msg').textContent = messageErreur(res); return; }
          ouvrirChapitre(i);
        });
      });
      zone.appendChild(b);
    }
  }
  function repondre(i, exo, choix) {
    $('pc-msg').style.color = ''; $('pc-msg').textContent = '';
    appel('/' + code + '/contenu/repondre', 'POST', { appareil: etat.appareil, index: i, exo: exo, choix: choix }).then(function (res) {
      if (!res.ok) { $('pc-msg').textContent = messageErreur(res); return; }
      ouvrirChapitre(i, true); actualiser(true);
    });
  }
  /* Mes réponses (résultat cliqué parmi 4 propositions, une seule tentative) + grille du groupe. */
  function afficherReponses(c, x, i) {
    var ex = x.exercices || [];
    if (!ex.length) return;
    var zone = el('div', 'zone-reponses'); c.appendChild(zone);
    zone.appendChild(el('h2', 'sec sec-reponses', 'Mes réponses'));
    zone.appendChild(el('p', 'tache-info', 'Fais d\u2019abord les exercices sur papier, puis clique sur le résultat que tu as trouvé. Une seule tentative par exercice.'));
    ex.forEach(function (e) {
      var bloc = el('div', 'rep-exo');
      bloc.appendChild(el('div', 'rep-titre', 'Exercice ' + e.n));
      var ligne = el('div', 'rep-choix');
      e.propositions.forEach(function (p) {
        var b = el('button', 'btn-petit rep-btn', p); b.type = 'button';
        if (e.ma_reponse) {
          b.disabled = true;
          if (p === e.ma_reponse.choix) b.classList.add(e.ma_reponse.juste ? 'rep-juste' : 'rep-faux');
        } else {
          b.addEventListener('click', function () { repondre(i, e.exo, p); });
        }
        ligne.appendChild(b);
      });
      bloc.appendChild(ligne);
      if (e.ma_reponse) bloc.appendChild(el('p', 'rep-verdict', e.ma_reponse.juste ? '✅ Bonne réponse !' : ('❌ Pas tout à fait.' + (e.ma_reponse.indice ? ' ' + e.ma_reponse.indice : ''))));
      zone.appendChild(bloc);
    });
    if (x.ma_validation) zone.appendChild(el('p', 'rep-valide', '🎯 Chapitre validé : bravo !'));
    else zone.appendChild(el('p', 'tache-info', 'Pour valider le chapitre : au moins ' + x.seuil + ' bonne(s) réponse(s) sur ' + x.nb_exercices + '.'));
    /* Grille du groupe : qui a réussi quoi (tous les membres de la salle la voient). */
    zone.appendChild(el('h3', 'rep-grille-titre', 'Le groupe'));
    var tab = el('table', 'tableau-suivi rep-grille'), tete = el('tr');
    tete.appendChild(el('th', '', 'Élève'));
    ex.forEach(function (e) { tete.appendChild(el('th', '', 'Ex. ' + e.n)); });
    tete.appendChild(el('th', '', 'Score'));
    tab.appendChild(tete);
    (x.grille || []).forEach(function (g) {
      var tr = el('tr');
      tr.appendChild(el('td', g.moi ? 'rep-moi' : '', g.pseudo + (g.moi ? ' (moi)' : '')));
      g.resultats.forEach(function (r) { tr.appendChild(el('td', 'rep-cell', r === null ? '⏳' : (r ? '✅' : '❌'))); });
      tr.appendChild(el('td', 'rep-cell', g.score + ' / ' + x.nb_exercices));
      tab.appendChild(tr);
    });
    var env = el('div', 'tableau-defil'); env.appendChild(tab); zone.appendChild(env);
    (x.aides || []).forEach(function (a) {
      zone.appendChild(el('p', 'rep-aide', '🤝 Exercice ' + a.n + ' : ' + a.ont_rate.join(', ') + ' a eu du mal ; ' + a.ont_reussi.join(', ') + ' l\u2019a réussi et peut expliquer.'));
    });
    var br = el('button', 'btn-petit', '🔄 Actualiser la grille'); br.type = 'button';
    br.addEventListener('click', function () { ouvrirChapitre(i, true); });
    zone.appendChild(br);
  }
  /* Paquets de chapitre : le créateur partage une fiche (et ses exercices) par code, un autre créateur l'importe. */
  function partagerPaquet() {
    var i = etat.chapitreLu; if (i === undefined || i === null) return;
    $('pc-msg').style.color = ''; $('pc-msg').textContent = '';
    appel('/' + code + '/contenu/exporter', 'POST', { appareil: etat.appareil, index: i }).then(function (res) {
      if (!res.ok) { $('pc-msg').textContent = messageErreur(res); return; }
      copier(res.donnees.paquet, $('pc-msg'), 'Code du paquet : ' + res.donnees.paquet + ' (copié). Valable jusqu\u2019au ' + res.donnees.expire_le.slice(8) + '/' + res.donnees.expire_le.slice(5, 7) + '. Donne-le au créateur d\u2019une autre salle.');
    });
  }
  function importerPaquet(i) {
    var saisie = window.prompt('Colle ici le code du paquet (8 caractères) donné par un autre créateur :');
    if (!saisie) return;
    message('');
    appel('/' + code + '/contenu/importer', 'POST', { appareil: etat.appareil, matricule: sceauSalle(), index: i, paquet: saisie }).then(function (res) {
      if (!res.ok) { $('plan-msg').textContent = messageErreur(res); return; }
      $('plan-msg').style.color = '#15803d'; $('plan-msg').textContent = 'Paquet importé ✓' + (res.donnees.matiere ? ' (' + res.donnees.matiere + (res.donnees.classe ? ', ' + res.donnees.classe : '') + ')' : '') + '. Vérifie que la fiche correspond bien à ce chapitre.';
      actualiser(true);
    });
  }
  function ouvrirChapitre(i, sansDefilement) {
    $('plan-msg').style.color = ''; $('plan-msg').textContent = '';
    appel('/' + code + '/contenu/lire', 'POST', { appareil: etat.appareil, index: i }).then(function (res) {
      if (!res.ok) { $('plan-msg').textContent = messageErreur(res); return; }
      var x = res.donnees;
      fermerPanneaux();
      etat.chapitreLu = i;
      $('pc-titre').textContent = x.titre;
      $('pc-meta').textContent = (etat.donnees && etat.donnees.objectif === 'expose') ? 'Fiche de départ préparée par l\u2019assistant : des idées et des pistes, pas un texte à recopier. Rédige ta partie avec tes propres mots.' : 'Fiche préparée par l\u2019assistant à la demande du créateur. Vérifie-la avec ton cours.';
      if (window.EdukaRendu) { window.EdukaRendu.rendre(x.texte, $('pc-corps')); afficherReponses($('pc-corps'), x, i); afficherCorriges($('pc-corps'), x, i); habillerFiche($('pc-corps')); window.EdukaRendu.formules($('pc-corps')); }
      else { $('pc-corps').textContent = x.texte; }
      $('pc-msg').style.color = ''; $('pc-msg').textContent = '';
      $('pc-regenerer').classList.toggle('cache', !x.peut_regenerer);
      $('pc-partager').classList.toggle('cache', !x.est_createur);
      $('panneau-chapitre').classList.remove('cache');
      if (!sansDefilement) $('panneau-chapitre').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }
  function compter() { $('ps-compteur').textContent = $('ps-texte').value.length + ' / 3000 caractères'; }
  /* Retours des camarades sur une section d'exposé : étoiles + puces ; l'auteur voit une synthèse anonyme. */
  var RETOUR_FORTS = [['clair', '💡 Clair'], ['structure', '🧱 Bien structuré'], ['rythme', '⏱️ Bon rythme'], ['exemples', '📌 Bons exemples'], ['interessant', '✨ Intéressant']];
  var RETOUR_PISTES = [['exemples', 'Ajouter des exemples'], ['court', 'Raccourcir'], ['structure', 'Mieux structurer'], ['simple', 'Simplifier le vocabulaire'], ['precis', 'Être plus précis']];
  function libelleRetour(liste, cle) { for (var k = 0; k < liste.length; k++) { if (liste[k][0] === cle) return liste[k][1]; } return cle; }
  function retoursSection(i, r, mienne) {
    var zone = $('ps-retours'); zone.textContent = '';
    var redige = r.auteur && (r.texte || '').trim();
    if (!redige) { zone.classList.add('cache'); return; }
    appel('/' + code + '/section/retours', 'POST', { appareil: etat.appareil, index: i }).then(function (res) {
      if (!res.ok) { return; }
      var x = res.donnees; zone.textContent = '';
      if (x.est_auteur) {
        zone.appendChild(el('h3', null, '⭐ Les retours de tes camarades'));
        var sy = x.synthese;
        if (!sy || !sy.assez) {
          var nbr = sy && sy.nb ? sy.nb : 0, mini = sy ? sy.min : 2, reste = Math.max(1, mini - nbr);
          zone.appendChild(el('p', 'doux', (nbr ? '✅ ' + nbr + ' retour reçu. ' : 'Aucun retour pour le moment. ') + 'Dès que ' + (nbr ? 'encore ' + reste + ' camarade' + (reste > 1 ? 's auront' : ' aura') + ' répondu' : mini + ' camarades auront répondu') + ', tu verras ici la synthèse (moyenne, ce qui a plu, pistes). Elle est anonyme : personne n’est nommé.'));
        } else {
          zone.appendChild(el('p', null, 'Moyenne : ' + String(sy.moyenne).replace('.', ',') + ' / 5 (' + sy.nb + ' retours)'));
          for (var n = 5; n >= 1; n--) {
            var lig = el('div', 'retour-ligne'); lig.appendChild(el('span', null, n + ' ⭐'));
            var barre = el('div', 'barre'); var sp = document.createElement('span'); sp.style.width = Math.round(100 * (sy.repartition[n] || 0) / sy.nb) + '%'; barre.appendChild(sp);
            lig.appendChild(barre); lig.appendChild(el('span', null, String(sy.repartition[n] || 0))); zone.appendChild(lig);
          }
          var blocs = [['👍 Ce qui a plu', sy.forts, RETOUR_FORTS], ['🔧 Pour t\u2019améliorer', sy.pistes, RETOUR_PISTES]];
          blocs.forEach(function (b) {
            var cles = Object.keys(b[1]).sort(function (p, q) { return b[1][q] - b[1][p]; });
            if (!cles.length) return;
            zone.appendChild(el('p', null, b[0]));
            cles.forEach(function (c) { zone.appendChild(el('div', 'retour-ligne', '• ' + libelleRetour(b[2], c) + ' — ' + b[1][c] + ' / ' + sy.nb)); });
          });
        }
        zone.classList.remove('cache'); return;
      }
      if (mienne) { zone.classList.add('cache'); return; }
      var mon = x.mon_retour || { note: 0, forts: [], pistes: [] };
      var note = mon.note, forts = mon.forts.slice(), pistes = mon.pistes.slice();
      zone.appendChild(el('h3', null, '⭐ Ton retour sur cette section'));
      zone.appendChild(el('p', 'doux', 'Anonyme : l\u2019auteur ne verra qu\u2019une synthèse du groupe.'));
      var rangE = el('div', 'rang'); zone.appendChild(rangE);
      var etoiles = [];
      function majEtoiles() { etoiles.forEach(function (b, k) { b.classList.toggle('actif', k < note); b.setAttribute('aria-pressed', k < note ? 'true' : 'false'); }); }
      for (var k = 1; k <= 5; k++) {
        (function (v) {
          var b = el('button', 'btn-petit etoile', '★'); b.type = 'button'; b.setAttribute('aria-label', v + ' étoile' + (v > 1 ? 's' : ''));
          b.addEventListener('click', function () { note = v; majEtoiles(); }); etoiles.push(b); rangE.appendChild(b);
        })(k);
      }
      majEtoiles();
      function puces(titre, liste, choisis) {
        zone.appendChild(el('p', null, titre)); var rang = el('div', 'rang'); zone.appendChild(rang);
        liste.forEach(function (c) {
          var b = el('button', 'btn-petit puce', c[1]); b.type = 'button';
          function maj() { var on = choisis.indexOf(c[0]) >= 0; b.classList.toggle('actif', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); }
          b.addEventListener('click', function () { var p = choisis.indexOf(c[0]); if (p >= 0) choisis.splice(p, 1); else choisis.push(c[0]); maj(); });
          maj(); rang.appendChild(b);
        });
      }
      puces('Ce qui t\u2019a plu (facultatif)', RETOUR_FORTS, forts);
      puces('Ce qui pourrait être amélioré (facultatif)', RETOUR_PISTES, pistes);
      var envoi = el('button', 'btn', mon.note ? 'Mettre à jour mon retour' : 'Envoyer mon retour'); envoi.type = 'button';
      var msg = el('p', 'erreur-msg'); msg.setAttribute('role', 'status');
      envoi.addEventListener('click', function () {
        msg.style.color = ''; msg.textContent = '';
        if (!note) { msg.textContent = 'Choisis d\u2019abord une note en cliquant sur les étoiles.'; return; }
        appel('/' + code + '/section/retour', 'POST', { appareil: etat.appareil, index: i, note: note, forts: forts, pistes: pistes }).then(function (r2) {
          if (!r2.ok) { msg.textContent = messageErreur(r2); return; }
          msg.style.color = '#15803d'; msg.textContent = 'Merci, ton retour est envoyé ✓'; envoi.textContent = 'Mettre à jour mon retour';
        });
      });
      zone.appendChild(msg); zone.appendChild(envoi);
      zone.classList.remove('cache');
    });
  }
  /* Quiz de l'auteur : l'auteur écrit (ou fait proposer) 1 à 3 questions ; ses camarades y répondent ; il voit ce qui a été mal compris. */
  function quizSection(i, r, mienne) {
    var zone = $('ps-quiz'); zone.textContent = '';
    var redige = r.auteur && (r.texte || '').trim();
    if (!redige) { zone.classList.add('cache'); return; }
    appel('/' + code + '/section/quiz/lire', 'POST', { appareil: etat.appareil, index: i }).then(function (res) {
      if (!res.ok) { zone.classList.add('cache'); return; }
      var x = res.donnees; zone.textContent = '';
      if (mienne) { quizAuteur(i, x, zone, r); }
      else if (x.existe) { quizMembre(i, x, zone); }
      else { zone.classList.add('cache'); return; }
      zone.classList.remove('cache');
    });
  }
  function quizMembre(i, x, zone) {
    zone.appendChild(el('h3', null, '🎯 Quiz de l’auteur'));
    zone.appendChild(el('p', 'doux', 'As-tu bien compris cette section ? Une seule tentative par question.'));
    var score = el('p', null); var nbRep = 0, nbJuste = 0;
    function majScore() { score.textContent = nbRep ? ('Ton score : ' + nbJuste + ' / ' + x.questions.length + (nbRep < x.questions.length ? ' (questions répondues : ' + nbRep + ')' : '')) : ''; }
    x.questions.forEach(function (q, qi) {
      zone.appendChild(el('div', 'quiz-q', (qi + 1) + '. ' + q.q));
      var boutons = [], info = el('p', 'erreur-msg'); info.setAttribute('role', 'status');
      function figer(choix, juste, bonne) {
        boutons.forEach(function (b) {
          b.disabled = true;
          if (b.textContent === bonne) b.classList.add('bon');
          else if (b.textContent === choix && !juste) b.classList.add('mauvais');
        });
        info.style.color = juste ? '#15803d' : '#b91c1c'; info.textContent = juste ? 'Bravo, c’est la bonne réponse ✓' : 'Raté. La bonne réponse : ' + bonne;
      }
      q.options.forEach(function (o) {
        var b = el('button', 'btn-petit quiz-opt', o); b.type = 'button'; boutons.push(b);
        b.addEventListener('click', function () {
          boutons.forEach(function (z) { z.disabled = true; });
          appel('/' + code + '/section/quiz/repondre', 'POST', { appareil: etat.appareil, index: i, question: qi, choix: o }).then(function (r2) {
            if (!r2.ok) { boutons.forEach(function (z) { z.disabled = false; }); info.style.color = ''; info.textContent = messageErreur(r2); return; }
            nbRep++; if (r2.donnees.juste) nbJuste++; figer(o, r2.donnees.juste, r2.donnees.bonne); majScore();
          });
        });
        zone.appendChild(b);
      });
      zone.appendChild(info);
      if (q.ma_reponse) { nbRep++; if (q.ma_reponse.juste) nbJuste++; figer(q.ma_reponse.choix, q.ma_reponse.juste, q.ma_reponse.bonne); }
    });
    zone.appendChild(score); majScore();
  }
  function quizAuteur(i, x, zone, r) {
    zone.appendChild(el('h3', null, '🎯 Ton quiz pour le groupe'));
    zone.appendChild(el('p', 'doux', 'Écris 1 à 3 questions à 4 propositions pour vérifier que tes camarades ont compris ta section. Les questions portent sur ton texte enregistré.'));
    var qs = (x.existe ? x.questions : []).map(function (q) { return { q: q.q, options: q.options.slice(), bonne: q.bonne }; });
    if (x.existe) {
      var bilan = el('div', 'quiz-edit');
      bilan.appendChild(el('strong', null, '📊 Résultats du groupe'));
      x.stats.forEach(function (st, qi) {
        var t = (qi + 1) + '. ' + x.questions[qi].q + ' — ';
        if (!st.repondants) t += 'pas encore de réponse.';
        else if (!st.detail) t += st.repondants + ' réponse reçue ; le détail s’affiche à partir de ' + x.min + ' réponses (anonymat).';
        else t += st.justes + ' / ' + st.repondants + ' ont juste.';
        bilan.appendChild(el('p', null, t));
        if (st.detail && st.erreurs && st.erreurs.length) bilan.appendChild(el('p', 'doux', 'Erreur la plus fréquente : « ' + st.erreurs[0].texte + ' » (' + st.erreurs[0].nb + ' fois). Cette partie mérite d’être réexpliquée.'));
      });
      zone.appendChild(bilan);
    }
    var conteneur = el('div'); zone.appendChild(conteneur);
    var msg = el('p', 'erreur-msg'); msg.setAttribute('role', 'status');
    function lireSaisie() {
      var blocs = conteneur.querySelectorAll('.quiz-edit'), out = [];
      blocs.forEach(function (bl) {
        var champs = bl.querySelectorAll('input[type="text"]'), radios = bl.querySelectorAll('input[type="radio"]'), bonne = -1;
        radios.forEach(function (rd, k) { if (rd.checked) bonne = k; });
        out.push({ q: champs[0].value, options: [champs[1].value, champs[2].value, champs[3].value, champs[4].value], bonne: bonne });
      });
      return out;
    }
    function rendre() {
      conteneur.textContent = '';
      qs.forEach(function (q, qi) {
        var bl = el('div', 'quiz-edit');
        bl.appendChild(el('strong', null, 'Question ' + (qi + 1)));
        var cq = el('input'); cq.type = 'text'; cq.maxLength = 160; cq.placeholder = 'Ta question'; cq.value = q.q; cq.setAttribute('aria-label', 'Question ' + (qi + 1)); bl.appendChild(cq);
        bl.appendChild(el('div', 'doux', 'Coche le rond devant la bonne réponse.'));
        for (var k = 0; k < 4; k++) {
          var lig = el('div', 'quiz-prop'); var rd = el('input'); rd.type = 'radio'; rd.name = 'bq' + qi; rd.checked = (q.bonne === k);
          rd.setAttribute('aria-label', 'Bonne réponse : proposition ' + (k + 1)); lig.appendChild(rd);
          var ci = el('input'); ci.type = 'text'; ci.maxLength = 80; ci.placeholder = 'Proposition ' + (k + 1); ci.value = q.options[k] || ''; lig.appendChild(ci);
          bl.appendChild(lig);
        }
        var ret = el('button', 'btn-petit', '🗑️ Retirer cette question'); ret.type = 'button';
        ret.addEventListener('click', function () { qs = lireSaisie(); qs.splice(qi, 1); rendre(); });
        bl.appendChild(ret); conteneur.appendChild(bl);
      });
    }
    rendre();
    var actions = el('div', 'quiz-actions'); zone.appendChild(actions);
    var ajout = el('button', 'btn-petit', '➕ Ajouter une question'); ajout.type = 'button';
    ajout.addEventListener('click', function () { qs = lireSaisie(); if (qs.length >= 3) { msg.style.color = ''; msg.textContent = '3 questions au maximum.'; return; } qs.push({ q: '', options: ['', '', '', ''], bonne: -1 }); rendre(); });
    actions.appendChild(ajout);
    if (estEleve()) {
      var ia = el('button', 'btn-petit', '💡 Proposer des questions (IA)'); ia.type = 'button';
      ia.addEventListener('click', function () {
        if (qs.length && lireSaisie().some(function (q) { return q.q.trim(); }) && !confirm('Remplacer tes questions actuelles par la proposition de l’IA ?')) return;
        ia.disabled = true; msg.style.color = ''; msg.textContent = 'L’assistant lit ta section… (environ 30 secondes)';
        appel('/' + code + '/section/quiz/suggerer', 'POST', { appareil: etat.appareil, matricule: sceauSalle(), index: i }).then(function (r2) {
          ia.disabled = false;
          if (!r2.ok) { msg.textContent = messageErreur(r2); return; }
          qs = r2.donnees.questions.map(function (q) { return { q: q.q, options: q.options.slice(), bonne: q.bonne }; });
          rendre(); msg.style.color = '#15803d'; msg.textContent = 'Proposition de l’IA : relis, corrige si besoin, puis enregistre le quiz.';
        });
      });
      actions.appendChild(ia);
    }
    var sauv = el('button', 'btn', x.existe ? 'Mettre à jour le quiz' : 'Enregistrer le quiz'); sauv.type = 'button';
    sauv.addEventListener('click', function () {
      msg.style.color = ''; msg.textContent = '';
      var saisie = lireSaisie();
      if (!saisie.length) { msg.textContent = 'Ajoute au moins une question.'; return; }
      appel('/' + code + '/section/quiz/enregistrer', 'POST', { appareil: etat.appareil, index: i, questions: saisie }).then(function (r2) {
        if (!r2.ok) { msg.textContent = messageErreur(r2); return; }
        quizSection(i, r, true);
      });
    });
    zone.appendChild(msg); zone.appendChild(sauv);
    if (x.existe) {
      var sup = el('button', 'btn-petit', '🗑️ Supprimer le quiz'); sup.type = 'button';
      sup.addEventListener('click', function () {
        if (!confirm('Supprimer ton quiz et les réponses reçues ?')) return;
        appel('/' + code + '/section/quiz/enregistrer', 'POST', { appareil: etat.appareil, index: i, questions: [] }).then(function (r2) {
          if (!r2.ok) { msg.textContent = messageErreur(r2); return; }
          quizSection(i, r, true);
        });
      });
      zone.appendChild(sup);
    }
  }
  function ouvrirSection(i) {
    fermerPanneaux(); $('ps-msg').style.color = ''; $('ps-msg').textContent = '';
    appel('/' + code + '/section/lire', 'POST', { appareil: etat.appareil, index: i }).then(function (res) {
      if (!res.ok) { message(messageErreur(res)); return; }
      var d = etat.donnees, r = res.donnees, mienne = (r.auteur === d.moi);
      $('ps-titre').textContent = r.titre_section;
      $('ps-auteur').textContent = r.auteur ? ('Section rédigée par ' + (mienne ? 'toi' : r.auteur)) : 'Section libre';
      $('ps-texte').value = r.texte || '';
      $('ps-texte').readOnly = !mienne;
      $('ps-enregistrer').classList.toggle('cache', !mienne);
      $('ps-liberer').classList.toggle('cache', !(mienne || d.est_createur));
      $('ps-relire').classList.toggle('cache', !mienne); $('ps-relire-note').classList.toggle('cache', !mienne); $('ps-relecture').classList.add('cache'); $('ps-relecture').textContent = '';
      $('ps-relire').onclick = function () { relire(i); };
      $('ps-enregistrer').onclick = function () {
        $('ps-msg').textContent = '';
        appel('/' + code + '/section/deposer', 'POST', { appareil: etat.appareil, index: i, texte: $('ps-texte').value }).then(function (r2) {
          $('ps-msg').style.color = r2.ok ? '#15803d' : ''; $('ps-msg').textContent = r2.ok ? 'Section enregistrée ✓' : messageErreur(r2);
          if (r2.ok) actualiser(true);
        });
      };
      $('ps-liberer').onclick = function () {
        if (!confirm('Libérer cette section ? Le texte déposé sera effacé.')) return;
        appel('/' + code + '/section/liberer', 'POST', { appareil: etat.appareil, index: i }).then(function (r3) {
          if (!r3.ok) { $('ps-msg').textContent = messageErreur(r3); return; }
          fermerPanneaux(); actualiser(true);
        });
      };
      $('ps-comm-lecture').classList.toggle('cache', !r.commentaire || (d.est_createur && !mienne));
      $('ps-comm-texte-lu').textContent = r.commentaire || '';
      var peutCommenter = d.est_createur && r.auteur && !mienne;
      $('ps-comm-edition').classList.toggle('cache', !peutCommenter);
      $('ps-comm-saisie').value = r.commentaire || ''; $('ps-comm-msg').textContent = '';
      $('ps-comm-enregistrer').onclick = function () {
        $('ps-comm-msg').textContent = '';
        appel('/' + code + '/section/commenter', 'POST', { appareil: etat.appareil, index: i, texte: $('ps-comm-saisie').value }).then(function (r4) {
          $('ps-comm-msg').textContent = r4.ok ? 'Commentaire enregistré ✓' : messageErreur(r4); $('ps-comm-msg').classList.toggle('ok-msg', !!r4.ok);
          if (r4.ok) { actualiser(true); }
        });
      };
      compter();
      retoursSection(i, r, mienne);
      quizSection(i, r, mienne);
      $('panneau-section').classList.remove('cache');
      $('panneau-section').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }
  function enregistrerConsigne() {
    var msg = $('consigne-msg'); msg.textContent = '';
    appel('/' + code + '/consigne', 'POST', { appareil: etat.appareil, texte: $('consigne-saisie').value }).then(function (res) {
      if (!res.ok) { msg.textContent = messageErreur(res); return; }
      $('consigne-form').classList.add('cache'); actualiser(true);
    });
  }
  function relire(i) {
    var b = $('ps-relire'), zone = $('ps-relecture'); $('ps-msg').textContent = '';
    b.disabled = true; b.textContent = 'Relecture en cours…';
    appel('/' + code + '/section/relire', 'POST', { appareil: etat.appareil, index: i, matricule: sceauSalle() }).then(function (res) {
      b.disabled = false; b.textContent = '🔍 Demander une relecture (IA)';
      if (!res.ok) { $('ps-msg').textContent = messageErreur(res); return; }
      var r = res.donnees; zone.textContent = '';
      function bloc(titre, liste) {
        if (!liste || !liste.length) return;
        zone.appendChild(el('h3', '', titre));
        var ul = el('ul', 'liste');
        liste.forEach(function (t) { ul.appendChild(el('li', '', t)); });
        zone.appendChild(ul);
      }
      bloc('👍 Ce qui est réussi', r.points_forts);
      bloc('💡 À améliorer', r.a_ameliorer);
      bloc('✏️ Fautes repérées', (r.fautes || []).map(function (f) { return f.avant + ' → ' + f.apres; }));
      zone.appendChild(el('p', 'doux', 'L\u2019IA te guide, mais c\u2019est toi qui corriges. Vérifie toujours les faits dans ton cours.'));
      zone.classList.remove('cache');
    });
  }
  function suggerer() {
    var msg = $('creation-msg'); msg.textContent = ''; msg.style.color = '';
    if (!$('c-titre').value.trim()) { msg.textContent = 'Écris d\u2019abord le titre ou le thème.'; return; }
    if (themeTropCourt()) { msg.textContent = MSG_THEME; return; }
    var b = $('btn-suggerer'); b.disabled = true; b.textContent = 'Réflexion…';
    appel('/suggerer', 'POST', { matricule: sceauSalle(), objectif: $('c-objectif').value, titre: $('c-titre').value.trim(),
      matiere: $('c-matiere').value.trim(), classe: $('c-classe').value.trim() }).then(function (res) {
      b.disabled = false; b.textContent = '💡 Suggérer des parties (IA, facultatif)';
      if (!res.ok) { msg.textContent = messageErreur(res); return; }
      $('c-chapitres').value = res.donnees.parties.join('\n');
      msg.style.color = '#15803d';
      msg.textContent = 'Proposition de l\u2019IA : modifie-la comme tu veux avant de créer la salle.';
    });
  }
  /* ---------- Fiches partagées (casier) ---------- */
  var mesFichesChargees = false;
  function estEleve() { return estPremium(); }   // ELV- ou code Créateur ; le serveur tranche
  function afficherFiches(d) {
    var ul = $('liste-fiches-salle'); ul.textContent = '';
    var fl = d.fiches || [];
    $('fiches-vide').classList.toggle('cache', fl.length > 0);
    fl.forEach(function (f) {
      var li = el('li', 'membre');
      var b = el('button', 'lien-discret', '📄 ' + f.titre + ' (par ' + f.pseudo + ')'); b.type = 'button';
      b.addEventListener('click', function () { ouvrirFicheSalle(f); });
      li.appendChild(b);
      if (f.moi || d.est_createur) {
        var r = el('button', 'lien-discret', 'Retirer'); r.type = 'button';
        r.addEventListener('click', function () {
          if (!confirm('Retirer cette fiche de la salle ?')) return;
          appel('/' + code + '/fiche/retirer', 'POST', { appareil: etat.appareil, id: f.id }).then(function () { fermerFicheSalle(); actualiser(true); });
        });
        li.appendChild(r);
      }
      ul.appendChild(li);
    });
    chargerMesFiches(false);
  }
  function chargerMesFiches(force) {
    if (!estEleve() || (mesFichesChargees && !force)) return;
    mesFichesChargees = true;
    fetch('https://api.edukatchat.org/api/casier/liste', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ matricule: sceauSalle() }) }).then(function (r) { return r.json(); }).then(function (d) {
      var sel = $('sf-choix'); sel.textContent = ''; var n = 0;
      (d.fiches || []).forEach(function (f) {
        if (f.source !== 'fiche') return;
        var o = el('option', '', f.titre); o.value = f.id; sel.appendChild(o); n++;
      });
      $('zone-partage-fiche').classList.toggle('cache', n === 0);
      $('sf-aide').classList.toggle('cache', n > 0);
    }).catch(function () { mesFichesChargees = false; });
  }
  function partagerFiche() {
    var msg = $('sf-msg'); msg.textContent = '';
    var id = $('sf-choix').value; if (!id) return;
    appel('/' + code + '/fiche/partager', 'POST', { appareil: etat.appareil, matricule: sceauSalle(), id: id }).then(function (res) {
      if (!res.ok) { msg.textContent = messageErreur(res); return; }
      msg.textContent = 'Fiche partagée ✓'; actualiser(true);
    });
  }
  function fermerFicheSalle() { $('fiche-lue').classList.add('cache'); etat.ficheLue = null; }
  function ouvrirFicheSalle(f) {
    $('sf-msg').textContent = '';
    appel('/' + code + '/fiche/lire', 'POST', { appareil: etat.appareil, id: f.id }).then(function (res) {
      if (!res.ok) { $('sf-msg').textContent = messageErreur(res); return; }
      var x = res.donnees; etat.ficheLue = { id: f.id, pseudo: x.pseudo, moi: !!f.moi };
      $('fl-titre').textContent = x.titre;
      $('fl-meta').textContent = ['Partagée par ' + x.pseudo, x.matiere].filter(Boolean).join(' · ');
      if (window.EdukaRendu) { window.EdukaRendu.rendre(x.contenu, $('fl-corps')); window.EdukaRendu.formules($('fl-corps')); }
      else { $('fl-corps').textContent = x.contenu; }
      $('fl-prendre').classList.toggle('cache', !estEleve() || f.moi);
      $('fl-merci').classList.toggle('cache', f.moi);
      $('fiche-lue').classList.remove('cache');
      $('fiche-lue').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }
  function prendreFiche() {
    var fl = etat.ficheLue; if (!fl) return;
    appel('/' + code + '/fiche/prendre', 'POST', { appareil: etat.appareil, matricule: sceauSalle(), id: fl.id }).then(function (res) {
      $('sf-msg').textContent = res.ok ? (res.donnees.message || 'Ajoutée à ton casier ✓') : messageErreur(res);
    });
  }

  function posterDefi() {
    var msg = $('sd-msg'); msg.textContent = '';
    var m = $('sd-lien').value.toUpperCase().match(/[A-Z0-9]{8}(?![A-Z0-9])/);
    if (!m) { msg.textContent = 'Colle le lien du défi ou son code (8 caractères).'; return; }
    appel('/' + code + '/defi', 'POST', { appareil: etat.appareil, defi_code: m[0] }).then(function (res) {
      if (!res.ok) { msg.textContent = messageErreur(res); return; }
      $('sd-lien').value = ''; actualiser(true);
    });
  }
  function voirSuivi() {
    var zone = $('suivi-contenu'); zone.textContent = 'Chargement…';
    appel('/' + code + '/suivi', 'POST', { appareil: etat.appareil }).then(function (res) {
      zone.textContent = '';
      if (!res.ok) { zone.textContent = messageErreur(res); return; }
      var d = res.donnees, t = el('table', 'tableau-suivi');
      var tr = el('tr'); tr.appendChild(el('th', '', 'Élève'));
      d.plan.forEach(function (p, i) { var th = el('th', '', String(i + 1)); th.title = p; tr.appendChild(th); });
      tr.appendChild(el('th', '', 'Vu le')); t.appendChild(tr);
      d.membres.forEach(function (m) {
        var r = el('tr'); r.appendChild(el('td', '', m.pseudo + (m.createur ? ' ⭐' : '')));
        m.faits.forEach(function (f) { r.appendChild(el('td', '', f ? '✅' : '·')); });
        r.appendChild(el('td', '', (m.derniere_visite || '').slice(5, 16).replace('-', '/')));
        t.appendChild(r);
      });
      zone.appendChild(t);
      var lg = el('ol', 'doux'); d.plan.forEach(function (p) { lg.appendChild(el('li', '', p)); }); zone.appendChild(lg);
      (d.chapitres || []).forEach(function (ch, k) {
        if (k === 0) zone.appendChild(el('h3', 'rep-grille-titre', 'Par chapitre (exercices à cliquer)'));
        var carte = el('div', 'suivi-chap');
        carte.appendChild(el('div', 'rep-titre', ch.titre));
        carte.appendChild(el('p', 'tache-info', 'Validé : ' + ch.valides.length + ' sur ' + (ch.valides.length + ch.a_aider.length + ch.en_cours.length + ch.pas_commence.length) +
          (ch.score_moyen !== null ? ' · Score moyen : ' + String(ch.score_moyen).replace('.', ',') + ' / ' + ch.nb_exercices : '') + ' · Seuil : ' + ch.seuil + ' / ' + ch.nb_exercices));
        carte.appendChild(el('p', 'tache-info', ch.exercices.map(function (e) { return 'Ex. ' + e.n + ' : ' + e.reussis + '/' + e.repondus; }).join('  ·  ')));
        if (ch.exercice_le_plus_rate) carte.appendChild(el('p', 'suivi-alerte', '⚠️ Exercice le plus raté : n°' + ch.exercice_le_plus_rate + ' — à reprendre ensemble.'));
        if (ch.a_aider.length) carte.appendChild(el('p', 'suivi-alerte', '🤝 À aider : ' + ch.a_aider.join(', ')));
        if (ch.en_cours.length) carte.appendChild(el('p', 'tache-info', '⏳ En cours : ' + ch.en_cours.join(', ')));
        if (ch.pas_commence.length) carte.appendChild(el('p', 'tache-info', '💤 Pas encore commencé : ' + ch.pas_commence.join(', ')));
        zone.appendChild(carte);
      });
      var rediges = [];
      d.membres.forEach(function (m) { m.sections.forEach(function (s) { rediges.push(m.pseudo + ' : partie ' + (s.index + 1) + ', ' + s.nb_car + ' caractères'); }); });
      if (rediges.length) zone.appendChild(el('p', 'doux', 'Sections déposées — ' + rediges.join(' ; ')));
    });
  }
  function echapperHtml(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  /* Questions du jury : l'IA prépare les questions probables de l'enseignant sur l'exposé ; chacun s'entraîne puis regarde la réponse conseillée. */
  function ouvrirJury() {
    fermerPanneaux();
    var msg = $('pj-msg'); msg.style.color = ''; msg.textContent = '';
    appel('/' + code + '/jury/lire', 'POST', { appareil: etat.appareil }).then(function (res) {
      if (!res.ok) { message(messageErreur(res)); return; }
      var x = res.donnees, zone = $('pj-contenu'); zone.textContent = '';
      if (!x.existe) {
        zone.appendChild(el('p', 'doux', x.est_createur
          ? (x.nb_sections_redigees ? 'Les questions n’ont pas encore été préparées. L’assistant va lire l’exposé tel qu’il est rédigé : mieux vaut attendre que la plupart des sections soient écrites.' : 'Rédigez d’abord au moins une section de l’exposé : l’assistant s’appuie sur ce qui est écrit.')
          : 'Le créateur de la salle n’a pas encore préparé les questions du jury.'));
      }
      x.questions.forEach(function (q, k) {
        var carte = el('div', 'jury-q');
        carte.appendChild(el('strong', null, (k + 1) + '. ' + q.question));
        var rep = el('div', 'jury-rep cache');
        rep.appendChild(el('div', null, '✅ ' + q.reponse));
        if (q.conseil) rep.appendChild(el('div', 'doux', '💡 ' + q.conseil));
        var voir = el('button', 'btn-petit', '👀 Voir la réponse conseillée'); voir.type = 'button';
        voir.addEventListener('click', function () { var ouvert = rep.classList.toggle('cache'); voir.textContent = ouvert ? '👀 Voir la réponse conseillée' : '🙈 Masquer la réponse'; });
        carte.appendChild(el('div')); carte.lastChild.style.marginTop = '8px'; carte.lastChild.appendChild(voir);
        carte.appendChild(rep); zone.appendChild(carte);
      });
      var gen = $('pj-generer'), reg = $('pj-regenerer');
      gen.classList.toggle('cache', !(x.est_createur && !x.existe && estEleve() && x.nb_sections_redigees > 0));
      reg.classList.toggle('cache', !(x.est_createur && x.peut_regenerer && estEleve()));
      reg.textContent = '🔄 Mettre à jour les questions (' + (x.nouvelles_sections || 0) + ' nouvelle' + ((x.nouvelles_sections || 0) > 1 ? 's' : '') + ' section' + ((x.nouvelles_sections || 0) > 1 ? 's' : '') + ' rédigée' + ((x.nouvelles_sections || 0) > 1 ? 's' : '') + ')';
      function lancer(regenerer) {
        gen.disabled = reg.disabled = true; msg.style.color = ''; msg.textContent = 'L’assistant lit votre exposé… (environ 30 secondes)';
        appel('/' + code + '/jury/generer', 'POST', { appareil: etat.appareil, matricule: sceauSalle(), regenerer: regenerer }).then(function (r2) {
          gen.disabled = reg.disabled = false;
          if (!r2.ok) { msg.textContent = messageErreur(r2); return; }
          ouvrirJury();
        });
      }
      gen.onclick = function () { lancer(false); };
      reg.onclick = function () { if (confirm('Mettre à jour les questions du jury à partir des sections rédigées depuis ? Les questions actuelles seront remplacées.')) lancer(true); };
      $('panneau-jury').classList.remove('cache');
      $('panneau-jury').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }
  /* ---------- Relecture globale de l'exposé (25/11/2026) : lancée par le créateur, lisible par tous ---------- */
  function afficherRelectureGlobale(x) {
    var zone = $('pe-rel-resultat'); zone.textContent = '';
    var btn = $('pe-rel-lancer'), msg = $('pe-rel-msg'); msg.textContent = '';
    var r = x.resultat;
    function liste(titre, tab) {
      if (!tab || !tab.length) return;
      var bloc = el('div', ''); bloc.style.marginTop = '8px';
      bloc.appendChild(el('strong', '', titre));
      var ul = el('ul', ''); ul.style.cssText = 'margin:4px 0 0;padding-left:20px;';
      tab.forEach(function (t) { ul.appendChild(el('li', '', t)); });
      bloc.appendChild(ul); zone.appendChild(bloc);
    }
    if (r) {
      if (r.bilan) zone.appendChild(el('p', '', r.bilan));
      liste('✅ Ce qui fonctionne', r.points_forts);
      liste('🔁 Répétitions', r.repetitions);
      liste('↪️ Transitions à soigner', r.transitions);
      liste('⚠️ À vérifier ou à compléter', r.incoherences);
      if (r.par_partie && r.par_partie.length) {
        var bloc = el('div', ''); bloc.style.marginTop = '8px'; bloc.appendChild(el('strong', '', '📝 Un conseil par partie'));
        var ul = el('ul', ''); ul.style.cssText = 'margin:4px 0 0;padding-left:20px;';
        r.par_partie.forEach(function (pp) { var li = el('li', ''); li.appendChild(el('strong', '', pp.partie + ' : ')); li.appendChild(document.createTextNode(pp.conseil)); ul.appendChild(li); });
        bloc.appendChild(ul); zone.appendChild(bloc);
      }
      var d = el('p', 'doux', 'Relecture du ' + (x.date ? x.date.slice(8, 10) + '/' + x.date.slice(5, 7) : '') + (x.a_jour ? '' : ' — des sections ont changé depuis : elle n’est plus à jour.'));
      d.style.marginTop = '8px'; zone.appendChild(d);
    } else {
      var vide = el('p', 'rel-attention', x.est_createur
        ? (x.nb_redigees >= 2 ? '👉 Tu n’as pas encore lancé la relecture globale. Lance-la quand toutes les parties sont rédigées : l’assistant vérifiera que l’exposé se tient d’un bout à l’autre, et tous les membres verront ses conseils.' : 'Il faut au moins deux sections rédigées pour pouvoir relire l’ensemble. Rédigez-en d’abord quelques-unes !')
        : '⏳ Le créateur de la salle n’a pas encore lancé la relecture globale. Elle sera visible ici dès qu’il l’aura lancée.');
      zone.appendChild(vide);
    }
    var peutLancer = x.est_createur && estEleve() && x.nb_redigees >= 2 && !(r && x.a_jour);
    btn.classList.toggle('cache', !peutLancer);
    btn.textContent = r ? '🔄 Relancer la relecture globale' : '🔎 Lancer la relecture globale';
    btn.onclick = function () {
      btn.disabled = true; msg.style.color = ''; msg.textContent = 'L’assistant relit votre exposé… (environ 30 secondes)';
      appel('/' + code + '/expose/relecture/lancer', 'POST', { appareil: etat.appareil, matricule: sceauSalle() }).then(function (r2) {
        btn.disabled = false;
        if (!r2.ok) { msg.textContent = messageErreur(r2); return; }
        chargerRelectureGlobale();
      });
    };
  }
  function chargerRelectureGlobale() {
    appel('/' + code + '/expose/relecture/lire', 'POST', { appareil: etat.appareil }).then(function (res) {
      if (res.ok) afficherRelectureGlobale(res.donnees);
    });
  }
  function ouvrirExpose() {
    fermerPanneaux();
    appel('/' + code + '/expose', 'POST', { appareil: etat.appareil }).then(function (res) {
      if (!res.ok) { message(messageErreur(res)); return; }
      var donnees = res.donnees, zone = $('pe-contenu'); zone.textContent = '';
      var brut = donnees.titre + '\n\n', html = '<h1>' + echapperHtml(donnees.titre) + '</h1>';
      donnees.sections.forEach(function (sec, k) {
        var titre = (k + 1) + '. ' + String(sec.titre || '').replace(/^\s*\d{1,2}\s*[.)]\s+/, '');   // évite « 1. 1. Titre » quand le titre commence déjà par son numéro
        zone.appendChild(el('h2', '', titre));
        zone.appendChild(el('p', sec.texte ? '' : 'doux', sec.texte || '(section pas encore rédigée' + (sec.auteur ? ' — ' + sec.auteur : '') + ')'));
        zone.lastChild.style.whiteSpace = 'pre-wrap';
        brut += titre + '\n' + (sec.texte || '(à rédiger)') + '\n\n';
        html += '<h2>' + echapperHtml(titre) + '</h2><p>' + echapperHtml(sec.texte || '(à rédiger)').replace(/\n/g, '<br>') + '</p>';
      });
      $('pe-copier').onclick = function () { copier(brut, $('pe-msg'), 'Texte copié ✓'); };
      $('pe-telecharger').onclick = function () {
        try {
          var blob = new Blob(['<html><head><meta charset="utf-8"></head><body>' + html + '</body></html>'], { type: 'application/msword' });
          var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'expose.doc';
          document.body.appendChild(a); a.click(); a.remove();
        } catch (e) { $('pe-msg').textContent = 'Téléchargement impossible : utilise « Copier le texte ».'; }
      };
      $('pe-msg').textContent = '';
      chargerRelectureGlobale();
      $('panneau-expose').classList.remove('cache');
      $('panneau-expose').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  function actualiser(silencieux) {
    return appel('/' + code + '/etat', 'POST', { appareil: etat.appareil }).then(function (res) {
      if (res.ok) { afficherSalle(res.donnees); return true; }
      if (res.statut === 403) { return false; }
      if (res.statut === 410 || res.statut === 404) { oublierSalle(code); erreur('Salle terminée', messageErreur(res)); return true; }
      if (!silencieux) $('salle-msg').textContent = messageErreur(res);
      return true;
    });
  }
  function message(texte) { $('salle-msg').style.color = ''; $('salle-msg').textContent = texte || ''; }
  function cocher(i, fait) {
    appel('/' + code + '/cocher', 'POST', { appareil: etat.appareil, index: i, fait: fait }).then(function (res) {
      if (!res.ok) message(messageErreur(res)); actualiser(true);
    });
  }
  function demanderAide(i, active) {
    appel('/' + code + '/aide', 'POST', { appareil: etat.appareil, index: i, active: active }).then(function (res) {
      if (!res.ok) message(messageErreur(res)); actualiser(true);
    });
  }
  function reagir(vers, type) {
    message('');
    appel('/' + code + '/reagir', 'POST', { appareil: etat.appareil, vers: vers, type: type }).then(function (res) {
      message(res.ok ? 'Message envoyé à ' + vers + ' ✓' : messageErreur(res));
    });
  }
  function action(nom, corps, ok) {
    corps = corps || {}; corps.appareil = etat.appareil;
    appel('/' + code + '/' + nom, 'POST', corps).then(function (res) {
      if (!res.ok) { message(messageErreur(res)); return; }
      if (nom === 'quitter' || nom === 'fermer') { oublierSalle(code); erreur(nom === 'quitter' ? 'Tu as quitté la salle' : 'Salle fermée', 'À bientôt sur EdukaTchat !'); return; }
      message(ok || ''); actualiser(true);
    });
  }

  function charger() {
    ecran('chargement');
    if (!code) { var l = salleMemorisees(); afficherListe(l); return; }
    appel('/' + code + '/etat', 'POST', { appareil: etat.appareil }).then(function (res) {
      if (res.ok) { afficherSalle(res.donnees); demarrerSuivi(); return; }
      if (res.statut === 403) {   // pas encore membre : page d'accueil
        appel('/' + code, 'GET').then(function (r2) {
          if (r2.ok) { afficherAccueil(r2.donnees); return; }
          erreur(r2.statut === 410 ? 'Salle terminée' : 'Salle introuvable', messageErreur(r2));
        });
        return;
      }
      if (res.statut === 410 || res.statut === 404) oublierSalle(code);
      erreur(res.statut === 410 ? 'Salle terminée' : 'Salle introuvable', messageErreur(res));
    });
  }
  function demarrerSuivi() {
    if (minuterie) return;
    minuterie = setInterval(function () { if (!document.hidden && etat.donnees) actualiser(true); }, 20000);
  }

  function init() {
    etat.appareil = identifiantAppareil();
    $('btn-creer').addEventListener('click', creer);
    $('c-objectif').addEventListener('change', adapterFormulaire);
    $('btn-nouvelle').addEventListener('click', function () { afficherCreation(false); });
    $('btn-binome').addEventListener('click', function () { afficherCreation(true); });
    $('btn-rejoindre').addEventListener('click', function () { rejoindre(); demarrerSuivi(); });
    $('pseudo').addEventListener('keydown', function (e) { if (e.key === 'Enter') { rejoindre(); demarrerSuivi(); } });
    $('btn-expose').addEventListener('click', ouvrirExpose);
    $('btn-jury').addEventListener('click', ouvrirJury);
    $('btn-suggerer').addEventListener('click', suggerer);
    // Retour à l'application : on revient à la page d'où l'on vient (l'espace de départ),
    // sinon on ouvre simplement EdukaTchat.
    $('btn-retour-app').addEventListener('click', function (e) {
      if (etat.ecranCourant && etat.ecranCourant !== 'liste' && etat.ecranCourant !== 'chargement') {
        e.preventDefault();
        if (code) { window.location.href = 'salle.html'; return; }   // dans une salle : retour au seuil
        afficherListe(salleMemorisees()); return;                       // création : retour au seuil sans recharger
      }
      try {
        if (localStorage.getItem('eduka_retour')) { e.preventDefault(); window.location.href = 'index.html?retour=1'; return; }
        if (document.referrer && new URL(document.referrer).origin === location.origin && history.length > 1) {
          e.preventDefault(); history.back();
        }
      } catch (err) { /* lien normal */ }
    });
    $('btn-consigne').addEventListener('click', function () {
      var f = $('consigne-form'); f.classList.toggle('cache');
      if (!f.classList.contains('cache')) { $('consigne-saisie').value = (etat.donnees && etat.donnees.consigne) || ''; $('consigne-saisie').focus(); }
    });
    $('consigne-enregistrer').addEventListener('click', enregistrerConsigne);
    $('sd-poster').addEventListener('click', posterDefi);
    $('sf-partager').addEventListener('click', partagerFiche);
    $('fl-fermer').addEventListener('click', fermerFicheSalle);
    $('fl-prendre').addEventListener('click', prendreFiche);
    $('fl-merci').addEventListener('click', function () { if (etat.ficheLue) { reagir(etat.ficheLue.pseudo, 'merci'); $('sf-msg').textContent = 'Merci envoyé à ' + etat.ficheLue.pseudo + ' ✓'; } });
    $('btn-suivi').addEventListener('click', voirSuivi);
    $('ps-fermer').addEventListener('click', fermerPanneaux);
    $('pe-fermer').addEventListener('click', fermerPanneaux);
    $('pj-fermer').addEventListener('click', fermerPanneaux);
    $('pc-fermer').addEventListener('click', fermerPanneaux);
    $('pf-fermer').addEventListener('click', function () { fermerPanneaux(); $('onglets-salle').scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    $('onglet-plan').addEventListener('click', function () { fermerPanneaux(); $('onglets-salle').scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    $('onglet-disc').addEventListener('click', function () { ouvrirFil(-1, ''); });
    $('pf-sujet').addEventListener('change', function () {
      var i = parseInt(this.value, 10), p = etat.donnees && etat.donnees.plan;
      ouvrirFil(i, i >= 0 && p && p[i] ? p[i].texte : '');
    });
    $('pf-envoyer').addEventListener('click', envoyerFil);
    $('btn-fil-general').addEventListener('click', function () { ouvrirFil(-1, ''); });
    $('pf-photo-btn').addEventListener('click', function () { $('pf-photo-fichier').click(); });
    $('pf-photo-fichier').addEventListener('change', function () { var f = this.files && this.files[0]; this.value = ''; envoyerPhoto(f); });
    $('pf-saisie').addEventListener('input', function () { $('pf-compteur').textContent = $('pf-saisie').value.length + ' / 300'; });
    $('pf-saisie').parentNode.insertBefore(barreSymboles($('pf-saisie')), $('pf-saisie'));
    $('pc-partager').addEventListener('click', partagerPaquet);
    $('pc-regenerer').addEventListener('click', function () {
      if (etat.chapitreLu === undefined || etat.chapitreLu === null) return;
      if (!confirm('Régénérer la fiche de ce chapitre ? La fiche et les réponses déjà données seront remplacées, et tu ne pourras plus la régénérer.')) return;
      genererFiche(etat.chapitreLu, true, null);
    });
    $('ps-texte').addEventListener('input', compter);
    $('btn-actualiser').addEventListener('click', function () { message(''); actualiser(); });
    $('btn-partager').addEventListener('click', function () { copier(lienSalle(code), $('salle-msg'), 'Lien copié : envoie-le à ton camarade.'); });
    $('btn-quitter').addEventListener('click', function () { if (confirm('Quitter la salle ?')) action('quitter'); });
    $('btn-prolonger').addEventListener('click', function () { action('prolonger', {}, 'Salle prolongée de 30 jours.'); });
    $('btn-fermer').addEventListener('click', function () { if (confirm('Fermer la salle pour tout le monde ?')) action('fermer'); });
    charger();
  }
  init();
})();
