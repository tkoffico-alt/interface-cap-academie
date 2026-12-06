// ❖ Notifications du défi de la semaine (06/12/2026, ESSAI) — chargé par defi-semaine.html uniquement.
// L'élève choisit : « Me prévenir chaque lundi ». Une seule notification par semaine ; on la coupe en un clic.
// Aucune donnée personnelle : seul l'« adresse de livraison » du navigateur est envoyée au serveur (api.edukatchat.org/api/push).
(function () {
    'use strict';
    var boite = document.getElementById('push-defi');
    if (!boite) return;
    var API = (window.SALLE_API || 'https://api.edukatchat.org') + '/api/push';
    var supporte = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
    var ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    var installe = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;

    function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
    function niveauChoisi() { try { return localStorage.getItem('defi_semaine_niveau') || ''; } catch (e) { return ''; } }
    function b64vers(b64) {
        var rempli = (b64 + '===').slice(0, b64.length + (4 - b64.length % 4) % 4).replace(/-/g, '+').replace(/_/g, '/');
        var brut = atob(rempli), sortie = new Uint8Array(brut.length);
        for (var i = 0; i < brut.length; i++) sortie[i] = brut.charCodeAt(i);
        return sortie;
    }
    function dessiner(html, bouton) {
        boite.innerHTML = '<section class="carte push-defi"><div class="push-ligne"><span class="push-ico" aria-hidden="true">🔔</span><div class="push-txt">' + html + '</div></div>' + (bouton || '') + '</section>';
        boite.hidden = false;
    }
    function style() {
        if (document.getElementById('push-defi-style')) return;
        var s = document.createElement('style'); s.id = 'push-defi-style';
        s.textContent = '.push-defi{padding:12px 14px}.push-ligne{display:flex;gap:12px;align-items:flex-start}.push-ico{font-size:1.5rem;line-height:1.2}' +
            '.push-txt p{margin:0}.push-txt .petit{margin-top:2px}.push-defi .btn{margin-top:10px;width:100%}' +
            '.push-defi .btn.sec{min-height:40px;font-weight:600}';
        document.head.appendChild(s);
    }

    function proposer() {
        dessiner('<p><strong>Être prévenu quand le défi ouvre</strong></p><p class="petit">Une seule notification par semaine, le lundi. Tu peux la couper quand tu veux.</p>',
            '<button type="button" class="btn" id="push-oui">🔔 Me prévenir chaque lundi</button>');
        document.getElementById('push-oui').onclick = activer;
    }
    function actif() {
        dessiner('<p><strong>C\'est noté !</strong> Tu seras prévenu chaque lundi.</p>', '<button type="button" class="btn sec" id="push-non">Couper les notifications</button>');
        document.getElementById('push-non').onclick = couper;
    }
    function bloque() {
        dessiner('<p><strong>Notifications bloquées</strong></p><p class="petit">Ton navigateur les refuse pour ce site. Pour les débloquer dans Chrome : menu ⋮ › Paramètres › Paramètres des sites › Notifications, appuie sur edukatchat.org et choisis « Autoriser ». Puis recharge cette page.</p>');
    }
    function pourIphone() {
        dessiner('<p><strong>Sur iPhone</strong></p><p class="petit">Ajoute d\'abord EdukaTchat à l\'écran d\'accueil (bouton Partager, puis « Sur l\'écran d\'accueil »), ouvre-le depuis l\'icône, puis reviens ici pour activer les notifications.</p>');
    }
    function erreur(msg) {
        var p = boite.querySelector('.push-txt');
        if (p) p.insertAdjacentHTML('beforeend', '<p class="petit" style="color:var(--ko)">' + esc(msg) + '</p>');
        var b = document.getElementById('push-oui'); if (b) { b.disabled = false; b.textContent = '🔔 Me prévenir chaque lundi'; }
    }

    async function activer() {
        var bouton = document.getElementById('push-oui'); if (bouton) { bouton.disabled = true; bouton.textContent = 'Un instant…'; }
        try {
            // La permission est demandée D'ABORD, directement au clic (exigé par Safari et Firefox).
            var perm = await Notification.requestPermission();
            if (perm !== 'granted') {
                if (perm === 'denied') { bloque(); return; }
                // « default » : le navigateur n'a pas affiché la demande (fréquent dans l'onglet intégré ouvert depuis WhatsApp).
                proposer();
                erreur('Ton navigateur n\'a pas affiché la demande d\'autorisation. Ouvre cette page directement dans Chrome (menu ⋮ puis « Ouvrir dans Chrome »), puis réessaie.');
                return;
            }
            var reg = await navigator.serviceWorker.register('/service-worker.js');
            await navigator.serviceWorker.ready;
            var rc = await fetch(API + '/cle'); var jc = await rc.json();
            if (!jc || jc.status !== 'success') throw new Error('Les notifications ne sont pas encore disponibles. Réessaie plus tard.');
            var abo = await reg.pushManager.getSubscription();
            if (!abo) abo = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64vers(jc.cle) });
            var r = await fetch(API + '/abonner', { method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ abonnement: abo.toJSON(), niveau: niveauChoisi() }) });
            if (!r.ok) { var j = {}; try { j = await r.json(); } catch (e) {} throw new Error(j.detail || 'Impossible d\'activer pour le moment.'); }
            actif();
        } catch (e) {
            erreur((e && e.message) || 'Impossible d\'activer pour le moment.');
        }
    }

    async function couper() {
        var bouton = document.getElementById('push-non'); if (bouton) bouton.disabled = true;
        try {
            var reg = await navigator.serviceWorker.getRegistration();
            var abo = reg && await reg.pushManager.getSubscription();
            if (abo) {
                var endpoint = abo.endpoint;
                try { await fetch(API + '/desabonner', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ endpoint: endpoint }) }); } catch (e) {}
                await abo.unsubscribe();
            }
        } catch (e) {}
        proposer();
    }

    async function demarrer() {
        style();
        if (!supporte) { if (ios && !installe) pourIphone(); return; }
        if (Notification.permission === 'denied') { bloque(); return; }
        try {
            var reg = await navigator.serviceWorker.getRegistration();
            var abo = reg && await reg.pushManager.getSubscription();
            if (abo && Notification.permission === 'granted') { actif(); return; }
        } catch (e) {}
        proposer();
    }
    demarrer();
})();
