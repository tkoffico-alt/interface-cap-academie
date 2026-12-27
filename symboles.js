/* EdukaTchat — barre de symboles (maths / physique-chimie) pour les champs de saisie.
   Utilisation : var barre = window.barreSymboles(champ, { replie: true }); puis insérer `barre` dans la page.
   Un seul bouton « √ Symboles » s'affiche ; il déplie les symboles, en deux onglets (Maths, Physique-Chimie). */
(function () {
  'use strict';
  var SYMBOLES = {
    'Maths': ['√', '²', '³', '^', '÷', '×', '±', '≤', '≥', '≠', '≈', 'π', '∞', '½', '∈', '∩', '∪', 'Δ', '→', '(', ')'],
    'Exposants': ['⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹', '⁺', '⁻', 'ⁿ', 'ˣ', '₀', '₁', '₂', '₃', '₄', '₅', '₆', '₇', '₈', '₉', 'ₙ', 'ₓ'],
    'Physique-Chimie': ['°', 'µ', 'Ω', 'Δ', 'λ', 'α', 'β', 'ρ', 'θ', 'ν', '⁺', '⁻', '₀', '₁', '₂', '₃', '₄', '→', '⇌', '×', '÷', '√', '²', '³'],
    // ❖ 27/12/2026 : claviers des langues (accents et signes propres à la langue)
    'Espagnol': ['á', 'é', 'í', 'ó', 'ú', 'ñ', 'ü', '¿', '¡', 'Á', 'É', 'Í', 'Ó', 'Ú', 'Ñ'],
    'Allemand': ['ä', 'ö', 'ü', 'ß', 'Ä', 'Ö', 'Ü']
  };
  // Contexte : 'espagnol' | 'allemand' | 'tout' (espaces enseignant) | autre = sciences (par défaut).
  function groupesPour(ctx) {
    if (ctx === 'espagnol') return ['Espagnol'];
    if (ctx === 'allemand') return ['Allemand'];
    if (ctx === 'tout') return ['Maths', 'Exposants', 'Physique-Chimie', 'Espagnol', 'Allemand'];
    return ['Maths', 'Exposants', 'Physique-Chimie'];
  }
  function libelleBouton(ctx) {
    if (ctx === 'espagnol') return { rond: 'ñ', replie: 'ñ é ¿  Accents', aria: 'Accents et signes de l\'espagnol : á é ñ ¿ ¡…', titre: 'Accents (á, é, ñ, ¿, ¡…)' };
    if (ctx === 'allemand') return { rond: 'ä', replie: 'ä ö ß  Accents', aria: 'Lettres de l\'allemand : ä ö ü ß…', titre: 'Lettres (ä, ö, ü, ß…)' };
    return { rond: '√', replie: '√ π  Symboles', aria: 'Symboles : racine, puissance, π, H₂O…', titre: 'Symboles (√, ², π, ÷, H₂O…)' };
  }
  function lireContexte(opts) { try { return opts && typeof opts.contexte === 'function' ? opts.contexte() : (opts && opts.contexte) || ''; } catch (e) { return ''; } }
  var css = '.eks-barre{margin:6px 0;width:100%;max-width:1000px}' +
    '.eks-barre button{font:inherit;color:inherit;cursor:pointer;background:transparent;border:1px solid rgba(100,116,139,.55);border-radius:10px}' +
    '.eks-barre button:focus-visible{outline:3px solid #2563EB;outline-offset:2px}' +
    '.eks-ouvrir{min-height:40px;padding:4px 14px;font-size:.9rem;font-weight:600;border-radius:999px!important}' +
    '.eks-ouvrir[aria-expanded="true"]{background:#2563EB!important;border-color:#2563EB!important;color:#fff!important}' +
    '.eks-corps{margin-top:8px}.eks-corps[hidden]{display:none}' +
    '.eks-onglets{display:flex;gap:6px;margin-bottom:6px;flex-wrap:wrap}.eks-onglets[hidden]{display:none}' +
    '.eks-onglet{min-height:36px;padding:4px 12px;font-size:.85rem;border-radius:999px!important}' +
    '.eks-onglet[aria-pressed="true"]{background:#2563EB!important;border-color:#2563EB!important;color:#fff!important}' +
    '.eks-liste{display:flex;flex-wrap:wrap;gap:6px}' +
    '.eks-sym{min-width:44px;min-height:44px;padding:0 8px;font-size:1.15rem}' +
    '.eks-rond{flex:0 0 auto;width:40px;height:40px;padding:0;border-radius:50%!important;font-size:1.15rem;font-weight:700;line-height:1;background:transparent;color:#64748B;border:1px solid #CBD5E1!important}' +
    'body.dark-theme .eks-rond{color:#94A3B8;border-color:#334155!important}' +
    '.eks-rond[aria-expanded="true"]{background:#2563EB!important;border-color:#2563EB!important;color:#fff!important}' +
    '.eks-pop{position:absolute;left:8px;right:8px;bottom:calc(100% + 6px);z-index:60;max-height:46vh;overflow-y:auto;margin:0 auto;max-width:640px;padding:10px;border-radius:14px;background:#fff;color:#0F172A;border:1px solid #CBD5E1;box-shadow:0 8px 28px rgba(15,23,42,.22)}' +
    'body.dark-theme .eks-pop{background:#0F172A;color:#F8FAFC;border-color:#334155}' +
    '.eks-pop[hidden]{display:none}.eks-pop .eks-corps{margin-top:0}' +
    '.eks-pop .eks-sym{min-width:42px;min-height:42px}';
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  // Mode « bulle » pour les champs de discussion : un petit bouton rond « √ » dans la rangée de saisie ;
  // les symboles s'ouvrent en bulle AU-DESSUS du champ, sans réduire la zone de conversation.
  window.symbolesBulle = function (champ, opts) {
    if (!champ || champ.dataset.eksBulle) return;
    champ.dataset.eksBulle = '1';
    var zone = champ.closest('.chat-input-wrapper'), aire = zone && zone.parentNode;
    if (!aire) return;
    var interne = window.barreSymboles(champ, { contexte: opts && opts.contexte });
    var pop = el('div', 'eks-pop'); pop.hidden = true; pop.appendChild(interne);
    var bt = el('button', 'eks-rond', '√'); bt.type = 'button';
    bt.setAttribute('aria-expanded', 'false'); bt.setAttribute('aria-label', 'Symboles : racine, puissance, π, H₂O…'); bt.title = 'Symboles (√, ², π, ÷, H₂O…)';
    if (getComputedStyle(aire).position === 'static') aire.style.position = 'relative';
    function majBouton() {
      var c = interne.rafraichir ? interne.rafraichir() : '', l = libelleBouton(c);
      bt.textContent = l.rond; bt.setAttribute('aria-label', l.aria); bt.title = l.titre;
    }
    function basculer(ouvrir) { if (ouvrir) majBouton(); pop.hidden = !ouvrir; bt.setAttribute('aria-expanded', ouvrir ? 'true' : 'false'); }
    majBouton();
    // La matière peut changer sans recharger la page : on remet le bouton à jour quand le champ prend le focus.
    champ.addEventListener('focus', majBouton);
    // Le changement de matière ne déclenche aucun événement ici : contrôle léger tant que la page est visible.
    setInterval(function () { if (!document.hidden && champ.offsetParent !== null && pop.hidden) { var c = lireContexte(opts), l = libelleBouton(c); if (bt.textContent !== l.rond) majBouton(); } }, 700);
    bt.addEventListener('mousedown', function (e) { e.preventDefault(); });
    bt.addEventListener('click', function () { basculer(pop.hidden); });
    document.addEventListener('click', function (e) { if (!pop.hidden && !pop.contains(e.target) && e.target !== bt) basculer(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !pop.hidden) { basculer(false); bt.focus(); } });
    aire.appendChild(pop);
    champ.parentNode.insertBefore(bt, champ);
  };
  window.barreSymboles = function (zone, opts) {
    opts = opts || {};
    if (!document.getElementById('eks-barre-css')) { var st = el('style'); st.id = 'eks-barre-css'; st.textContent = css; document.head.appendChild(st); }
    var bar = el('div', 'eks-barre'); bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Symboles mathématiques et scientifiques');
    var corps = el('div', 'eks-corps'), onglets = el('div', 'eks-onglets'), liste = el('div', 'eks-liste');
    function afficher(nom) {
      liste.textContent = '';
      Array.prototype.forEach.call(onglets.children, function (b) { b.setAttribute('aria-pressed', b.dataset.nom === nom ? 'true' : 'false'); });
      SYMBOLES[nom].forEach(function (sy) {
        var b = el('button', 'eks-sym', sy); b.type = 'button'; b.setAttribute('aria-label', 'Insérer ' + sy);
        b.addEventListener('mousedown', function (e) { e.preventDefault(); });   // garde le curseur dans le champ
        b.addEventListener('click', function () {
          var d = zone.selectionStart == null ? zone.value.length : zone.selectionStart, f = zone.selectionEnd == null ? d : zone.selectionEnd;
          if (zone.maxLength > 0 && zone.value.length - (f - d) + sy.length > zone.maxLength) return;
          zone.value = zone.value.slice(0, d) + sy + zone.value.slice(f);
          zone.focus(); try { zone.setSelectionRange(d + sy.length, d + sy.length); } catch (e) { }
          zone.dispatchEvent(new Event('input', { bubbles: true }));
        });
        liste.appendChild(b);
      });
    }
    var ouvrir = null, ctxCourant = null;
    // Reconstruit les onglets selon le contexte (matière) du moment ; renvoie le contexte.
    bar.rafraichir = function () {
      var ctx = lireContexte(opts);
      if (ctx === ctxCourant) return ctx;
      ctxCourant = ctx;
      var noms = groupesPour(ctx);
      onglets.textContent = '';
      noms.forEach(function (nom) {
        var o = el('button', 'eks-onglet', nom); o.type = 'button'; o.dataset.nom = nom;
        o.addEventListener('click', function () { afficher(nom); });
        onglets.appendChild(o);
      });
      onglets.hidden = noms.length < 2;   // un seul clavier : pas d'onglet à montrer
      afficher(noms[0]);
      var l = libelleBouton(ctx);
      bar.setAttribute('aria-label', ctx === 'espagnol' || ctx === 'allemand' ? l.aria : 'Symboles mathématiques et scientifiques');
      if (ouvrir) { ouvrir.textContent = l.replie; ouvrir.title = l.titre; }
      return ctx;
    };
    corps.appendChild(onglets); corps.appendChild(liste);
    if (opts.replie) {
      ouvrir = el('button', 'eks-ouvrir', '√ π  Symboles'); ouvrir.type = 'button';
      ouvrir.setAttribute('aria-expanded', 'false'); ouvrir.title = 'Insérer √, ², π, ÷, ×, H₂O…';
      corps.hidden = true;
      ouvrir.addEventListener('click', function () {
        var ouvert = ouvrir.getAttribute('aria-expanded') === 'true';
        if (!ouvert) bar.rafraichir();
        ouvrir.setAttribute('aria-expanded', ouvert ? 'false' : 'true'); corps.hidden = ouvert;
      });
      bar.appendChild(ouvrir);
    }
    bar.appendChild(corps);
    bar.rafraichir();
    return bar;
  };
})();
