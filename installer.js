/* ❖ INSTALLER L'APPLICATION (13/12/2026)
   Un bouton toujours disponible pour installer EdukaTchat sur l'écran d'accueil.
   - Navigateur qui envoie le signal d'installation (Chrome, Edge) : le clic ouvre la fenêtre d'installation du navigateur
     (via installerPWA() d'app.js, qui garde l'évènement `beforeinstallprompt`).
   - iPhone / Safari, Firefox, autres : aucun signal possible. Le clic ouvre une fenêtre d'aide en 3 étapes, adaptée à l'appareil.
   - Application déjà installée (mode « standalone ») : les boutons sont masqués.
   Les boutons portent la classe .js-installer-app et appellent installerApplication(). Retour arrière : supprimer ce fichier,
   la ligne <script> d'index.html, le bouton du menu et celui du pied de page. */
(function () {
    'use strict';

    function dejaInstallee() {
        try {
            return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
        } catch (e) { return false; }
    }

    function famille() {
        var ua = navigator.userAgent || '';
        var tactileMac = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1; // iPad récent
        if (/iphone|ipad|ipod/i.test(ua) || tactileMac) return 'ios';
        if (/android/i.test(ua)) return 'android';
        if (/firefox/i.test(ua)) return 'firefox-ordi';
        return 'ordi';
    }

    function etapesPour(f) {
        if (f === 'ios') {
            return {
                etapes: [
                    'Touchez le bouton <b>Partager</b> (le carré avec une flèche vers le haut), en bas de l’écran.',
                    'Faites défiler et touchez <b>« Sur l’écran d’accueil »</b>.',
                    'Touchez <b>« Ajouter »</b>. L’icône EdukaTchat apparaît sur votre écran d’accueil.'
                ],
                note: 'Sur iPhone, cela fonctionne depuis <b>Safari</b>. Si vous êtes dans un autre navigateur, ouvrez d’abord edukatchat.org dans Safari.'
            };
        }
        if (f === 'android') {
            return {
                etapes: [
                    'Touchez le <b>menu ⋮</b> de votre navigateur (en haut ou en bas à droite).',
                    'Choisissez <b>« Installer l’application »</b> ou <b>« Ajouter à l’écran d’accueil »</b>.',
                    'Confirmez avec <b>« Installer »</b> ou <b>« Ajouter »</b>.'
                ],
                note: 'Si ces choix n’apparaissent pas, ouvrez edukatchat.org dans Chrome.'
            };
        }
        if (f === 'firefox-ordi') {
            return {
                etapes: [
                    'Firefox sur ordinateur ne permet pas d’installer l’application.',
                    'Ouvrez edukatchat.org dans <b>Chrome</b> ou <b>Edge</b>.',
                    'Cliquez sur l’icône d’installation de la barre d’adresse, ou sur le <b>menu ⋮ → « Installer EdukaTchat »</b>.'
                ],
                note: 'Vous pouvez aussi ajouter la page à vos favoris pour la retrouver vite.'
            };
        }
        return {
            etapes: [
                'Regardez à droite de la barre d’adresse : cliquez sur l’icône d’<b>installation</b> (un écran avec une flèche).',
                'Sinon, ouvrez le <b>menu ⋮</b> du navigateur et choisissez <b>« Installer EdukaTchat »</b>.',
                'Confirmez avec <b>« Installer »</b>. EdukaTchat s’ouvre alors dans sa propre fenêtre.'
            ],
            note: 'Cela fonctionne avec Chrome et Edge.'
        };
    }

    function injecterStyle() {
        if (document.getElementById('ia-style')) return;
        var s = document.createElement('style');
        s.id = 'ia-style';
        s.textContent =
            '.ia-voile{position:fixed;inset:0;z-index:2147483000;background:rgba(2,6,23,.72);display:flex;align-items:center;justify-content:center;padding:16px;animation:iaIn .25s ease both}' +
            '@keyframes iaIn{from{opacity:0}to{opacity:1}}' +
            '.ia-carte{position:relative;width:100%;max-width:440px;max-height:92vh;max-height:92dvh;overflow-y:auto;background:#fff;color:#0f172a;border-radius:20px;border-top:5px solid #fbbf24;padding:22px 20px 18px;box-shadow:0 24px 60px -12px rgba(0,0,0,.55);font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;text-align:left}' +
            'body.dark-theme .ia-carte{background:#1e293b;color:#f1f5f9}' +
            '.ia-tete{display:flex;align-items:center;gap:12px;margin:0 28px 6px 0}' +
            '.ia-logo{width:44px;height:44px;object-fit:contain;flex:none}' +
            '.ia-titre{margin:0;font-size:1.2rem;font-weight:800;color:#07164e}' +
            'body.dark-theme .ia-titre{color:#fff}' +
            '.ia-sous{margin:6px 0 14px;color:#475569;font-size:.95rem;line-height:1.45}' +
            'body.dark-theme .ia-sous{color:#cbd5e1}' +
            '.ia-liste{list-style:none;margin:0 0 12px;padding:0;display:flex;flex-direction:column;gap:10px}' +
            '.ia-liste li{display:flex;gap:12px;align-items:flex-start;padding:10px 12px;border-radius:12px;background:#eff6ff;font-size:.95rem;line-height:1.45}' +
            'body.dark-theme .ia-liste li{background:#0f172a}' +
            '.ia-num{flex:none;width:26px;height:26px;border-radius:50%;background:#163ea7;color:#fff;font-weight:800;font-size:.85rem;display:grid;place-items:center;margin-top:1px}' +
            '.ia-note{margin:0 0 14px;padding:9px 12px;border-left:4px solid #fbbf24;background:#fef3c7;color:#78350f;border-radius:0 10px 10px 0;font-size:.85rem;line-height:1.4}' +
            'body.dark-theme .ia-note{background:#33290f;color:#fde68a}' +
            '.ia-ok{display:block;width:100%;min-height:48px;border:0;border-radius:999px;background:linear-gradient(135deg,#07164e,#163ea7);color:#fff;font:inherit;font-weight:800;cursor:pointer}' +
            '.ia-x{position:absolute;top:10px;right:12px;width:36px;height:36px;border:0;background:none;color:#64748b;font-size:1.4rem;cursor:pointer;border-radius:50%}' +
            '.ia-x:hover{background:rgba(100,116,139,.15)}' +
            '.ia-ok:focus-visible,.ia-x:focus-visible{outline:3px solid #fbbf24;outline-offset:2px}' +
            '@media (prefers-reduced-motion:reduce){.ia-voile{animation:none}}';
        document.head.appendChild(s);
    }

    function fermerAide() {
        var v = document.getElementById('ia-voile');
        if (v && v.parentNode) v.parentNode.removeChild(v);
        document.removeEventListener('keydown', surTouche);
    }
    function surTouche(e) { if (e.key === 'Escape') fermerAide(); }

    function ouvrirAide() {
        injecterStyle();
        fermerAide();
        var d = etapesPour(famille());
        var voile = document.createElement('div');
        voile.className = 'ia-voile';
        voile.id = 'ia-voile';
        voile.setAttribute('role', 'dialog');
        voile.setAttribute('aria-modal', 'true');
        voile.setAttribute('aria-labelledby', 'ia-titre');
        var items = d.etapes.map(function (t, i) {
            return '<li><span class="ia-num">' + (i + 1) + '</span><span>' + t + '</span></li>';
        }).join('');
        voile.innerHTML =
            '<div class="ia-carte">' +
            '<button type="button" class="ia-x" aria-label="Fermer">×</button>' +
            '<div class="ia-tete"><img class="ia-logo" src="logo-entete.png" alt=""><h3 class="ia-titre" id="ia-titre">Installer EdukaTchat</h3></div>' +
            '<p class="ia-sous">Ajoutez-la à votre écran d’accueil pour l’ouvrir comme une vraie application.</p>' +
            '<ol class="ia-liste">' + items + '</ol>' +
            '<p class="ia-note">' + d.note + '</p>' +
            '<button type="button" class="ia-ok">J’ai compris</button>' +
            '</div>';
        voile.addEventListener('click', function (e) { if (e.target === voile) fermerAide(); });
        voile.querySelector('.ia-x').addEventListener('click', fermerAide);
        voile.querySelector('.ia-ok').addEventListener('click', fermerAide);
        document.body.appendChild(voile);
        document.addEventListener('keydown', surTouche);
        try { voile.querySelector('.ia-ok').focus(); } catch (e) { /* ignoré */ }
    }

    window.installerApplication = function () {
        try {
            // Le navigateur a envoyé le signal d'installation : on ouvre sa fenêtre native.
            var evenement = (typeof evenementInstallationDiffere !== 'undefined') ? evenementInstallationDiffere : null;
            if (evenement && typeof installerPWA === 'function') { installerPWA(); return; }
        } catch (e) { /* on retombe sur l'aide */ }
        ouvrirAide();
    };

    function majBoutons() {
        var cache = dejaInstallee();
        var liste = document.querySelectorAll('.js-installer-app');
        for (var i = 0; i < liste.length; i++) liste[i].style.display = cache ? 'none' : '';
    }
    document.addEventListener('DOMContentLoaded', majBoutons);
    window.addEventListener('appinstalled', function () {
        var liste = document.querySelectorAll('.js-installer-app');
        for (var i = 0; i < liste.length; i++) liste[i].style.display = 'none';
    });
})();
