/* Page publique « Fiches et schémas par chapitre » — lecture seule, aucune donnée d'élève. */
(function () {
  'use strict';
  var API = 'https://api.edukatchat.org/api';

  /* Retour à l'espace de travail : si l'élève est venu de sa matière (point de départ retenu par le site, comme pour le casier
     et la bibliothèque), les liens vers EdukaTchat le ramènent là-bas ; sinon, comportement habituel (page d'accueil). */
  (function () {
    var liens = document.querySelectorAll('a[href="https://edukatchat.org/"]');
    for (var i = 0; i < liens.length; i++) {
      liens[i].addEventListener('click', function (e) {
        try {
          if (localStorage.getItem('eduka_retour')) { e.preventDefault(); window.location.href = 'index.html?retour=1'; }
        } catch (x) { /* jamais bloquant */ }
      });
    }
  })();

  document.addEventListener('click', function (ev) {
    var t = ev.target && ev.target.closest ? ev.target.closest('a[href="https://edukatchat.org/"]') : null;
    if (t && history.state && history.state.f && history.state.n > 0) { ev.preventDefault(); ev.stopImmediatePropagation(); history.back(); }
  }, true);

  var MATIERES = [
    { cle: 'maths', nom: 'Mathématiques', icone: '📐', sets: ['maths'] },
    { cle: 'physique', nom: 'Physique-Chimie', icone: '⚗️', sets: ['physique', 'chimie', 'physique-chimie'] },
    { cle: 'svt', nom: 'SVT', icone: '🌿', sets: ['svt'] },
    { cle: 'histoire', nom: 'Histoire', icone: '🏛️', sets: ['histoire'] },
    { cle: 'geographie', nom: 'Géographie', icone: '🌍', sets: ['geographie'] },
    { cle: 'francais', nom: 'Français', icone: '📖', sets: ['francais'] },
    { cle: 'philosophie', nom: 'Philosophie', icone: '💭', sets: ['philosophie'] },
    { cle: 'anglais', nom: 'Anglais', icone: '🇬🇧', sets: ['anglais'] },
    { cle: 'espagnol', nom: 'Espagnol', icone: '🇪🇸', sets: ['espagnol'] },
    { cle: 'allemand', nom: 'Allemand', icone: '🇩🇪', sets: ['allemand'] },
    { cle: 'edhc', nom: 'EDHC', icone: '⚖️', sets: ['edhc'] },
    { cle: 'tice', nom: 'TICE', icone: '💻', sets: ['tice'] },
    { cle: 'arts', nom: 'Arts plastiques', icone: '🎨', sets: ['arts_plastiques'] },
    { cle: 'musique', nom: 'Musique', icone: '🎵', sets: ['musique'] }
  ];

  // ❖ 13/12/2026 : accueil plus soigné — matières regroupées, icônes en traits (sobres), pastille de couleur par groupe.
  var GROUPES = [
    { cle: 'sciences', nom: 'Sciences', matieres: ['maths', 'physique', 'svt'] },
    { cle: 'humanites', nom: 'Lettres et humanités', matieres: ['francais', 'histoire', 'geographie', 'philosophie', 'edhc'] },
    { cle: 'langues', nom: 'Langues vivantes', matieres: ['anglais', 'espagnol', 'allemand'] },
    { cle: 'arts', nom: 'Arts et numérique', matieres: ['arts', 'musique', 'tice'] }
  ];
  var TRAITS = {
    maths: 'M4 20V4l16 16H4zM4 9h3M4 13h4M9 20v-3M13 20v-2',
    physique: 'M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3M8 15h8',
    svt: 'M5 19C5 10 10 5 20 4c0 10-5 15-14 15M5 19c2-4 5-7 9-9',
    histoire: 'M3 9l9-5 9 5M5 9v9M9 9v9M15 9v9M19 9v9M3 20h18',
    geographie: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
    francais: 'M4 5a2 2 0 0 1 2-2h6v16H6a2 2 0 0 0-2 2V5zM20 5a2 2 0 0 0-2-2h-6v16h6a2 2 0 0 1 2 2V5z',
    philosophie: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z',
    edhc: 'M12 4v16M6 20h12M5 7h14M5 7l-3 7a3 3 0 0 0 6 0L5 7zM19 7l-3 7a3 3 0 0 0 6 0l-3-7z',
    tice: 'M5 6h14v10H5zM2 19h20',
    arts: 'M12 3a9 9 0 1 0 0 18c1.5 0 2-1 1.5-2.2-.5-1.3.3-2.3 1.6-2.3H17a4 4 0 0 0 4-4c0-5-4-9.5-9-9.5zM7.5 11h.01M10 7.5h.01M14.5 7.5h.01',
    musique: 'M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z'
  };
  var MONOGRAMMES = { anglais: 'EN', espagnol: 'ES', allemand: 'DE' };
  function groupeDe(cle) { for (var i = 0; i < GROUPES.length; i++) if (GROUPES[i].matieres.indexOf(cle) >= 0) return GROUPES[i].cle; return 'sciences'; }
  function badge(cle) {
    var g = groupeDe(cle), contenu = MONOGRAMMES[cle]
      ? '<span class="f-mono">' + MONOGRAMMES[cle] + '</span>'
      : '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + TRAITS[cle] + '"/></svg>';
    return '<span class="f-badge g-' + g + '" aria-hidden="true">' + contenu + '</span>';
  }

  var NIVEAUX = [
    ['6e', '6ème'], ['5e', '5ème'], ['4e', '4ème'], ['3e', '3ème'],
    ['2nde', 'Seconde'], ['1ere', 'Première'], ['terminale', 'Terminale']
  ];
  // Matières du collège dont les schémas attendent encore la relecture d'un enseignant.
  var A_RELIRE = { maths: ['6e', '5e', '4e', '3e'], histoire: ['6e', '5e', '4e', '3e', '2nde', '1ere', 'terminale'], geographie: ['6e', '5e', '4e', '3e', '2nde', '1ere', 'terminale'] };

  var images = [], formules = [];
  var etat = { matiere: '', niveau: '', chapitre: '' };
  var zone = document.getElementById('f-contenu');
  var chemin = document.getElementById('f-chemin');

  function esc(t) {
    return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function cleTexte(t) { return String(t || '').replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim().toLowerCase(); }
  function nomMatiere(cle) { for (var i = 0; i < MATIERES.length; i++) if (MATIERES[i].cle === cle) return MATIERES[i]; return null; }
  function nomNiveau(cle) { for (var i = 0; i < NIVEAUX.length; i++) if (NIVEAUX[i][0] === cle) return NIVEAUX[i][1]; return cle; }

  function imagesDe(m, niveau) {
    var def = nomMatiere(m);
    if (!def) return [];
    var vus = {}, res = [];
    images.forEach(function (im) {
      if (def.sets.indexOf(im.matiere) < 0) return;
      if (niveau && im.niveau !== niveau) return;
      if (vus[im.fichier]) return;
      vus[im.fichier] = 1;
      res.push(im);
    });
    return res;
  }
  function formulesDe(m, niveau) {
    var def = nomMatiere(m);
    return formules.filter(function (f) { return def && def.sets.indexOf(f.matiere) >= 0 && f.niveau === niveau; });
  }
  function aRelire(m, niveau) { return (A_RELIRE[m] || []).indexOf(niveau) >= 0; }

  function ecrireHash() {
    var h = [etat.matiere, etat.niveau, etat.chapitre ? encodeURIComponent(etat.chapitre) : ''].filter(Boolean).join('/');
    var cible = h ? '#' + h : location.pathname;
    // ❖ 11/12/2026 : une étape d'historique par choix (matière, niveau, chapitre) pour que « Retour » remonte d'un cran.
    try { if (cible !== location.hash && !(cible === location.pathname && !location.hash)) history.pushState({ f: 1, n: ((history.state && history.state.n) || 0) + 1 }, '', cible); } catch (e) {}
  }
  function lireHash() {
    var p = (location.hash || '').replace(/^#/, '').split('/');
    etat.matiere = nomMatiere(p[0]) ? p[0] : '';
    etat.niveau = etat.matiere && NIVEAUX.some(function (n) { return n[0] === p[1]; }) ? p[1] : '';
    etat.chapitre = etat.niveau && p[2] ? decodeURIComponent(p[2]) : '';
  }
  function aller(m, n, c) { etat.matiere = m || ''; etat.niveau = n || ''; etat.chapitre = c || ''; ecrireHash(); afficher(); window.scrollTo(0, 0); }

  // ❖ 13/12/2026 : « CHAMP MAGNETIQUE », « Champ magnétique » et « Champs magnétiques » ne forment plus que trois lignes en une.
  function cleChapitre(t) {
    var s = String(t || '').replace(/[’‘]/g, "'").toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    s = s.replace(/[.,;:!?\s]+$/g, '').replace(/\s+/g, ' ').trim();
    return s.split(' ').map(function (w) { return w.length > 3 ? w.replace(/s$/, '') : w; }).join(' ');
  }
  function toutMajuscules(t) { return t === t.toUpperCase() && /[A-ZÀ-Ý]/.test(t); }
  // Mots dont les accents ou la majuscule se perdent quand un titre a été saisi tout en capitales.
  var MOTS = { etude: 'étude', experimentale: 'expérimentale', experimental: 'expérimental', resonance: 'résonance', theoreme: 'théorème', energie: 'énergie',
    electrique: 'électrique', electricite: 'électricité', electromagnetique: 'électromagnétique', electromagnetisme: 'électromagnétisme', electronique: 'électronique',
    magnetique: 'magnétique', generale: 'générale', cinematique: 'cinématique', cinetique: 'cinétique', reaction: 'réaction', reactions: 'réactions', equilibre: 'équilibre',
    oxydoreduction: 'oxydoréduction', element: 'élément', elements: 'éléments', systeme: 'système', systemes: 'systèmes', derive: 'dérivé', mecanique: 'mécanique',
    lumiere: 'lumière', matiere: 'matière', nucleaire: 'nucléaire', radioactivite: 'radioactivité', ondulatoire: 'ondulatoire', oeil: 'œil', schema: 'schéma', schemas: 'schémas',
    laplace: 'Laplace', newton: 'Newton', coulomb: 'Coulomb', ohm: 'Ohm', joule: 'Joule', lorentz: 'Lorentz', faraday: 'Faraday', ampere: 'Ampère', kepler: 'Kepler',
    huygens: 'Huygens', bernoulli: 'Bernoulli', archimede: 'Archimède', pascal: 'Pascal', gauss: 'Gauss', maxwell: 'Maxwell', doppler: 'Doppler', young: 'Young',
    fresnel: 'Fresnel', snell: 'Snell', descartes: 'Descartes', planck: 'Planck', bohr: 'Bohr', rutherford: 'Rutherford', avogadro: 'Avogadro', mendeleiev: 'Mendeleïev',
    lavoisier: 'Lavoisier', bronsted: 'Brønsted', lewis: 'Lewis', einstein: 'Einstein', galilee: 'Galilée', thales: 'Thalès', pythagore: 'Pythagore' };
  function corrigerMots(t) {
    return t.replace(/[A-Za-zÀ-ÿ]+/g, function (w, i) {
      var m = MOTS[w.toLowerCase()];
      if (!m) return w;
      return i === 0 ? m.charAt(0).toUpperCase() + m.slice(1) : m;
    });
  }
  function nomPropre(variantes) {
    var jolies = variantes.filter(function (v) { return !toutMajuscules(v); });
    var choix = (jolies.length ? jolies : variantes).slice().sort(function (x, y) { return (y.match(/[À-ÿ]/g) || []).length - (x.match(/[À-ÿ]/g) || []).length; })[0];
    choix = choix.replace(/[.\s]+$/g, '');
    if (toutMajuscules(choix)) { choix = choix.charAt(0) + choix.slice(1).toLowerCase(); choix = corrigerMots(choix); }
    return choix;
  }
  function chapitresDe(m, niveau) {
    var groupes = {}, ordre = [];
    imagesDe(m, niveau).forEach(function (im) {
      var nom = (im.theme || '').replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim() || 'Autres schémas';
      var k = cleChapitre(nom);
      if (!groupes[k]) { groupes[k] = { nom: nom, variantes: [], images: [] }; ordre.push(k); }
      if (groupes[k].variantes.indexOf(nom) < 0) groupes[k].variantes.push(nom);
      groupes[k].images.push(im);
    });
    var liste = ordre.map(function (k) { var g = groupes[k]; g.nom = nomPropre(g.variantes); return g; });
    return liste.sort(function (x, y) {
      var ax = cleChapitre(x.nom) === 'autre schema', ay = cleChapitre(y.nom) === 'autre schema';
      if (ax !== ay) return ax ? 1 : -1;
      return x.nom.localeCompare(y.nom, 'fr');
    });
  }

  function afficherChemin() {
    chemin.style.display = etat.matiere ? '' : 'none';
    var etapes = [{ t: 'Matières', v: '' }];
    if (etat.matiere) etapes.push({ t: nomMatiere(etat.matiere).nom, v: etat.matiere });
    if (etat.niveau) etapes.push({ t: nomNiveau(etat.niveau), v: etat.matiere + '/' + etat.niveau });
    if (etat.chapitre) etapes.push({ t: etat.chapitre, v: null });
    chemin.innerHTML = etapes.map(function (e, i) {
      var dernier = i === etapes.length - 1;
      var el = (dernier || e.v === null) ? '<span class="f-ici" aria-current="page">' + esc(e.t) + '</span>' : '<a href="#" class="f-miette" data-aller="' + e.v + '">' + esc(e.t) + '</a>';
      return (i ? '<span class="f-sep" aria-hidden="true">›</span>' : '') + el;
    }).join('');
  }

  function afficher() {
    afficherChemin();
    if (!etat.matiere) {
      zone.innerHTML = GROUPES.map(function (g) {
        return '<h2 class="f-groupe g-' + g.cle + '">' + g.nom + '</h2><div class="f-grille f-grille-mat">' + g.matieres.map(function (cle) {
          var m = nomMatiere(cle); if (!m) return '';
          var n = imagesDe(m.cle, '').length;
          return '<button type="button" class="f-matiere" data-matiere="' + m.cle + '"' + (n ? '' : ' disabled') + '>' + badge(m.cle) +
            '<span class="f-matiere-txt"><span class="f-matiere-nom">' + esc(m.nom) + '</span><small>' + (n ? n + ' schéma' + (n > 1 ? 's' : '') : 'bientôt') + '</small></span><span class="f-fleche" aria-hidden="true">›</span></button>';
        }).join('') + '</div>';
      }).join('');
      return;
    }
    if (!etat.niveau) {
      zone.innerHTML = '<h2 class="f-titre-mat">' + badge(etat.matiere) + '<span>' + esc(nomMatiere(etat.matiere).nom) + ' — quel niveau ?</span></h2><div class="f-grille">' + NIVEAUX.map(function (n) {
        var k = imagesDe(etat.matiere, n[0]).length;
        return '<button type="button" class="f-choix" data-niveau="' + n[0] + '"' + (k ? '' : ' disabled') + '>' + n[1] +
          '<small>' + (k ? k + ' schéma' + (k > 1 ? 's' : '') : 'bientôt disponible') + '</small></button>';
      }).join('') + '</div>';
      return;
    }
    var chapitres = chapitresDe(etat.matiere, etat.niveau);
    if (!etat.chapitre) {
      var nbSch = chapitres.reduce(function (s, c) { return s + c.images.length; }, 0);
      var h = '<h2 class="f-titre-mat">' + badge(etat.matiere) + '<span>' + esc(nomMatiere(etat.matiere).nom) + ' — ' + esc(nomNiveau(etat.niveau)) + '<small class="f-sous">' + chapitres.length + ' chapitre' + (chapitres.length > 1 ? 's' : '') + ' · ' + nbSch + ' schéma' + (nbSch > 1 ? 's' : '') + '</small></span></h2>';
      if (aRelire(etat.matiere, etat.niveau)) h += '<span class="f-relecture">En cours de relecture par un enseignant</span>';
      var fs = formulesDe(etat.matiere, etat.niveau);
      if (fs.length) {
        h += '<h3 class="f-section g-' + groupeDe(etat.matiere) + '">Fiches-formules</h3>' + fs.map(function (f, i) {
          return '<details class="f-formule"><summary><span class="f-doc g-' + groupeDe(etat.matiere) + '" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3h7l4 4v14H7zM14 3v4h4M10 12h5M10 16h5"/></svg></span>' + esc(f.titre || f.chapitre) + '</summary><pre>' + esc(f.contenu) + '</pre>' +
            '<button type="button" class="btn btn-sec" data-copier="' + i + '" style="margin-top:0;margin-bottom:10px;">Copier le texte</button></details>';
        }).join('');
      }
      h += '<h3 class="f-section g-' + groupeDe(etat.matiere) + '">Chapitres</h3>';
      if (chapitres.length > 10) h += '<input type="search" id="f-recherche" class="f-recherche" placeholder="Rechercher un chapitre…" aria-label="Rechercher un chapitre" autocomplete="off">';
      if (!chapitres.length) h += '<p class="doux">Pas encore de schémas pour ce niveau : bientôt disponible.</p>';
      else h += '<ul class="f-chapitres" id="f-chapitres">' + chapitres.map(function (c, i) {
        return '<li data-nom="' + esc(cleChapitre(c.nom)) + '"><button type="button" class="f-chapitre" data-chapitre="' + i + '"><span class="f-chap-nom">' + esc(c.nom) + '</span><span class="f-nb g-' + groupeDe(etat.matiere) + '">' + c.images.length + ' schéma' + (c.images.length > 1 ? 's' : '') + '</span></button></li>';
      }).join('') + '</ul><p id="f-aucun" class="doux" style="display:none">Aucun chapitre ne correspond.</p>';
      zone.innerHTML = h;
      zone._formules = fs; zone._chapitres = chapitres;
      var champ = document.getElementById('f-recherche');
      if (champ) champ.addEventListener('input', function () {
        var q = cleChapitre(champ.value), vus = 0;
        Array.prototype.forEach.call(document.querySelectorAll('#f-chapitres li'), function (li) {
          var ok = !q || li.getAttribute('data-nom').indexOf(q) >= 0 || li.textContent.toLowerCase().indexOf(champ.value.toLowerCase()) >= 0;
          li.style.display = ok ? '' : 'none'; if (ok) vus++;
        });
        document.getElementById('f-aucun').style.display = vus ? 'none' : '';
      });
      return;
    }
    var cle = cleChapitre(etat.chapitre);
    var ch = chapitres.filter(function (c) { return cleChapitre(c.nom) === cle; })[0];
    if (!ch) { aller(etat.matiere, etat.niveau, ''); return; }
    zone.innerHTML = '<h2>' + esc(ch.nom) + '</h2>' +
      (aRelire(etat.matiere, etat.niveau) ? '<span class="f-relecture">En cours de relecture par un enseignant</span>' : '') +
      '<div class="f-grille f-grille-img">' + ch.images.map(function (im, i) {
        var leg = im.legende || im.fiche || im.theme || 'Schéma';
        return '<figure class="f-vignette" tabindex="0" role="button" data-image="' + i + '" aria-label="Agrandir : ' + esc(leg) + '">' +
          '<img loading="lazy" src="' + esc(im.url) + '" alt="' + esc(leg) + '"><figcaption>' + esc(leg) + '</figcaption></figure>';
      }).join('') + '</div>';
    zone._images = ch.images;
  }

  /* Agrandissement */
  var boite = document.getElementById('f-boite');
  var courante = null;
  function ouvrir(im) {
    courante = im;
    document.getElementById('f-boite-msg').style.display = 'none';
    document.getElementById('f-boite-img').src = im.url;
    document.getElementById('f-boite-img').alt = im.legende || '';
    document.getElementById('f-boite-legende').textContent = im.legende || im.fiche || '';
    boite.classList.add('ouverte');
    document.getElementById('f-fermer').focus();
  }
  function fermer() { boite.classList.remove('ouverte'); }
  /* « Demander à l'assistant » : réservé aux abonnés Premium élèves (code ELV-). Le serveur revérifie le code à l'envoi. */
  var AVATAR = { physique: 'physique', chimie: 'physique', 'physique-chimie': 'physique', histoire: 'histoire_geo', geographie: 'histoire_geo', arts_plastiques: 'arts_plastiques' };
  /* 22/11/2026 : pour un enseignant, le bouton est grisé (il reste cliquable pour afficher l'explication). */
  try {
    var ens = JSON.parse(localStorage.getItem('eduka_retour') || 'null');
    if (ens && ens.espace === 'enseignant' && ens.t && (Date.now() - ens.t) < 21600000) {
      var bt = document.getElementById('f-assistant');
      bt.style.opacity = '.5';
      bt.style.cursor = 'not-allowed';
      bt.setAttribute('aria-disabled', 'true');
      bt.title = 'Réservé aux élèves abonnés';
    }
  } catch (e) {}
  document.getElementById('f-assistant').addEventListener('click', function () {
    var msg = document.getElementById('f-boite-msg');
    var sceau = '';
    try { sceau = localStorage.getItem('eduka_sceau') || ''; } catch (e) {}
    if (!courante) return;
    /* 22/11/2026 : un enseignant (arrivé depuis son Espace) ne doit pas être renvoyé vers l'espace élève. */
    try {
      var r = JSON.parse(localStorage.getItem('eduka_retour') || 'null');
      if (r && r.espace === 'enseignant' && r.t && (Date.now() - r.t) < 21600000) {
        msg.textContent = 'Cette fonction est réservée aux élèves abonnés. Depuis votre Espace Enseignant, utilisez La Forge des Leçons ou le Cabinet des Évaluations pour obtenir vos fiches.';
        msg.style.display = 'block';
        return;
      }
    } catch (e) {}
    // Sans code mémorisé dans ce navigateur, l'application demandera le code d'abonné élève avant d'envoyer la question.
    try {
      var titre = courante.fiche || courante.legende || courante.theme || 'ce schéma';
      if (titre === titre.toUpperCase()) titre = titre.charAt(0) + titre.slice(1).toLowerCase();   // fiches enregistrées en capitales
      localStorage.setItem('eduka_schema', JSON.stringify({
        matiere: AVATAR[courante.matiere] || courante.matiere,
        niveau: nomNiveau(courante.niveau),
        titre: String(titre).slice(0, 120),
        t: Date.now()
      }));
      window.location.href = 'index.html?schema=1';
    } catch (e) {
      msg.textContent = 'Impossible d\'ouvrir l\'assistant sur cet appareil.';
      msg.style.display = 'block';
    }
  });
  document.getElementById('f-fermer').addEventListener('click', fermer);
  boite.addEventListener('click', function (e) { if (e.target === boite) fermer(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') fermer(); });
  document.getElementById('f-imprimer').addEventListener('click', function () {
    document.body.classList.add('f-impression');
    window.print();
    setTimeout(function () { document.body.classList.remove('f-impression'); }, 500);
  });

  /* Clics */
  chemin.addEventListener('click', function (e) {
    var a = e.target.closest('a[data-aller]');
    if (!a) return;
    e.preventDefault();
    var p = a.getAttribute('data-aller').split('/');
    aller(p[0], p[1], '');
  });
  zone.addEventListener('click', function (e) {
    var b;
    if ((b = e.target.closest('[data-matiere]'))) return aller(b.getAttribute('data-matiere'), '', '');
    if ((b = e.target.closest('[data-niveau]'))) return aller(etat.matiere, b.getAttribute('data-niveau'), '');
    if ((b = e.target.closest('[data-chapitre]'))) return aller(etat.matiere, etat.niveau, zone._chapitres[+b.getAttribute('data-chapitre')].nom);
    if ((b = e.target.closest('[data-image]'))) return ouvrir(zone._images[+b.getAttribute('data-image')]);
    if ((b = e.target.closest('[data-copier]'))) {
      var f = zone._formules[+b.getAttribute('data-copier')];
      try { navigator.clipboard.writeText(f.contenu); b.textContent = 'Copié ✓'; } catch (err) { b.textContent = 'Copie impossible'; }
    }
  });
  zone.addEventListener('keydown', function (e) {
    var b = e.target.closest && e.target.closest('[data-image]');
    if (b && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); ouvrir(zone._images[+b.getAttribute('data-image')]); }
  });
  window.addEventListener('hashchange', function () { lireHash(); afficher(); });

  /* Chargement */
  function charger(url) {
    return fetch(url).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
  }
  Promise.all([charger(API + '/illustrations'), charger(API + '/formules')]).then(function (res) {
    images = (res[0].illustrations || []).filter(function (im) { return im.usage !== 'sans_legendes' && im.usage !== 'a_completer'; });
    formules = res[1].formules || [];
    lireHash();
    afficher();
  }).catch(function () {
    zone.innerHTML = '<p class="erreur-msg">Impossible de charger les schémas pour le moment. Réessaie dans un instant.</p>';
  });
})();
