/* EdukaTchat — barre de symboles (maths / physique-chimie) pour les champs de saisie.
   Utilisation : var barre = window.barreSymboles(champ, { replie: true }); puis insérer `barre` dans la page.
   Un seul bouton « √ Symboles » s'affiche ; il déplie les symboles, en deux onglets (Maths, Physique-Chimie). */
(function () {
  'use strict';
  var SYMBOLES = {
    'Maths': ['√', '²', '³', '^', '÷', '×', '±', '≤', '≥', '≠', '≈', 'π', '∞', '½', '∈', '∩', '∪', 'Δ', '→', '(', ')'],
    'Physique-Chimie': ['°', 'µ', 'Ω', 'Δ', 'λ', 'α', 'β', 'ρ', 'θ', 'ν', '⁺', '⁻', '₀', '₁', '₂', '₃', '₄', '→', '⇌', '×', '÷', '√', '²', '³']
  };
  var css = '.eks-barre{margin:6px 0;width:100%;max-width:1000px}' +
    '.eks-barre button{font:inherit;color:inherit;cursor:pointer;background:transparent;border:1px solid rgba(100,116,139,.55);border-radius:10px}' +
    '.eks-barre button:focus-visible{outline:3px solid #2563EB;outline-offset:2px}' +
    '.eks-ouvrir{min-height:40px;padding:4px 14px;font-size:.9rem;font-weight:600;border-radius:999px!important}' +
    '.eks-ouvrir[aria-expanded="true"]{background:#2563EB!important;border-color:#2563EB!important;color:#fff!important}' +
    '.eks-corps{margin-top:8px}.eks-corps[hidden]{display:none}' +
    '.eks-onglets{display:flex;gap:6px;margin-bottom:6px;flex-wrap:wrap}' +
    '.eks-onglet{min-height:36px;padding:4px 12px;font-size:.85rem;border-radius:999px!important}' +
    '.eks-onglet[aria-pressed="true"]{background:#2563EB!important;border-color:#2563EB!important;color:#fff!important}' +
    '.eks-liste{display:flex;flex-wrap:wrap;gap:6px}' +
    '.eks-sym{min-width:44px;min-height:44px;padding:0 8px;font-size:1.15rem}';
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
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
    Object.keys(SYMBOLES).forEach(function (nom) {
      var o = el('button', 'eks-onglet', nom); o.type = 'button'; o.dataset.nom = nom;
      o.addEventListener('click', function () { afficher(nom); });
      onglets.appendChild(o);
    });
    corps.appendChild(onglets); corps.appendChild(liste); afficher('Maths');
    if (opts.replie) {
      var ouvrir = el('button', 'eks-ouvrir', '√ π  Symboles'); ouvrir.type = 'button';
      ouvrir.setAttribute('aria-expanded', 'false'); ouvrir.title = 'Insérer √, ², π, ÷, ×, H₂O…';
      corps.hidden = true;
      ouvrir.addEventListener('click', function () {
        var ouvert = ouvrir.getAttribute('aria-expanded') === 'true';
        ouvrir.setAttribute('aria-expanded', ouvert ? 'false' : 'true'); corps.hidden = ouvert;
      });
      bar.appendChild(ouvrir);
    }
    bar.appendChild(corps);
    return bar;
  };
})();
