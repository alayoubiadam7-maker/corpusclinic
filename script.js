  // Ouvert ou fermé, à l'heure de Sousse
  (function () {
    try {
      var parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Africa/Tunis', weekday: 'short', hour: 'numeric', minute: 'numeric', hour12: false
      }).formatToParts(new Date());
      var v = {};
      parts.forEach(function (p) { v[p.type] = p.value; });
      var jour = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(v.weekday);
      var heure = parseInt(v.hour, 10) % 24;
      var ouvert = jour >= 1 && jour <= 6 && heure >= 8 && heure < 20;
      var texte;
      if (ouvert) texte = "Ouvert jusqu'à 20h";
      else if (jour >= 1 && jour <= 6 && heure < 8) texte = "Fermé, ouvre à 8h";
      else if (jour === 6 || jour === 0 && heure < 24 && jour !== 0) texte = "Fermé, ouvre lundi à 8h";
      else if (jour === 0) texte = "Fermé, ouvre lundi à 8h";
      else texte = "Fermé, ouvre demain à 8h";
      document.getElementById('etat').textContent = texte;
      document.getElementById('pastille').classList.add(ouvert ? 'ouvert' : 'ferme');
      var ligne = document.querySelector('#horaires tr[data-jour="' + jour + '"]');
      if (ligne) ligne.classList.add('aujourdhui');
    } catch (e) { /* on garde le texte par défaut */ }
  })();

  // Prise de rendez-vous
  (function () {
    // Collez ici l'adresse de l'application web Google Apps Script (elle finit par /exec).
    // Elle lit les heures déjà prises dans Google Agenda et y enregistre les demandes.
    var AGENDA_URL = 'https://script.google.com/macros/s/AKfycbzohyUP8rWa3u_JPmS3x98Tx9xp2_2mcAtNOMXWSWekWSMEg0CQuY6rce65WWJIocRMLQ/exec';

    var form = document.getElementById('form-rdv');
    var ouvertA = Date.now();
    var msg = document.getElementById('rdv-message');
    var bouton = document.getElementById('rdv-bouton');
    var date = document.getElementById('rdv-date');
    var heure = document.getElementById('rdv-heure');
    var info = document.getElementById('rdv-dispo');

    for (var m = 8 * 60; m <= 19 * 60 + 30; m += 30) {
      var o = document.createElement('option');
      o.value = ('0' + Math.floor(m / 60)).slice(-2) + 'h' + ('0' + (m % 60)).slice(-2);
      o.textContent = o.value;
      heure.appendChild(o);
    }
    var auj = new Date();
    date.min = auj.getFullYear() + '-' + ('0' + (auj.getMonth() + 1)).slice(-2) + '-' + ('0' + auj.getDate()).slice(-2);

    function dire(texte, type) {
      msg.textContent = texte; msg.className = 'message ' + type; msg.hidden = false;
    }
    function estDimanche(v) {
      var p = v.split('-');
      return new Date(+p[0], p[1] - 1, +p[2]).getDay() === 0;
    }

    // Heures déjà prises : grisées dans la liste
    function marquer(occupes) {
      var pris = 0;
      Array.prototype.forEach.call(heure.options, function (o) {
        if (!o.value) return;
        var plein = occupes.indexOf(o.value) !== -1;
        o.disabled = plein;
        o.textContent = o.value + (plein ? ' (complet)' : '');
        if (plein) { pris++; if (o.selected) heure.value = ''; }
      });
      return pris;
    }
    var demande = 0;
    function chargerDispos() {
      marquer([]); info.textContent = '';
      var v = date.value;
      if (!AGENDA_URL || !v || v < date.min) return;
      if (estDimanche(v)) { info.textContent = 'La clinique est fermée le dimanche. Choisissez un jour du lundi au samedi.'; return; }
      var n = ++demande;
      info.textContent = 'Vérification des heures libres…';
      fetch(AGENDA_URL + '?date=' + encodeURIComponent(v))
        .then(function (r) { return r.json(); })
        .then(function (r) {
          if (n !== demande) return;
          if (!r || !r.ok) {
            info.textContent = "Les heures libres n'ont pas pu être vérifiées. Nous confirmerons l'heure par téléphone.";
            return;
          }
          var total = heure.options.length - 1;
          var pris = marquer(r.ok ? r.occupes : []);
          info.textContent = pris === 0 ? 'Toutes les heures sont libres ce jour-là.'
            : pris >= total ? 'Ce jour est complet. Choisissez un autre jour.'
            : 'Les heures marquées « complet » sont déjà réservées.';
        })
        .catch(function () {
          if (n === demande) info.textContent = "Les heures libres n'ont pas pu être vérifiées. Nous confirmerons l'heure par téléphone.";
        });
    }
    date.addEventListener('change', chargerDispos);
    document.getElementById('rdv-nutrition').addEventListener('click', function () { form.soin.value = 'Nutrition'; });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var d = {
        nom: form.nom.value.trim(),
        telephone: form.telephone.value.trim(),
        soin: form.soin.value,
        date: form.date.value,
        heure: form.heure.value
      };
      if (!d.nom) return dire('Indiquez votre nom et votre prénom.', 'erreur');
      if (d.telephone.replace(/\D/g, '').length < 8) return dire('Indiquez un numéro de téléphone valide, avec au moins 8 chiffres.', 'erreur');
      if (!d.soin) return dire('Choisissez un soin (ou « Je ne sais pas encore »).', 'erreur');
      if (!d.date) return dire('Choisissez un jour.', 'erreur');
      if (d.date < date.min) return dire('Ce jour est déjà passé. Choisissez une date à venir.', 'erreur');
      if (estDimanche(d.date)) return dire('La clinique est fermée le dimanche. Choisissez un jour du lundi au samedi.', 'erreur');
      if (!d.heure) return dire('Choisissez une heure libre entre 8h et 19h30.', 'erreur');
      if (!document.getElementById('rdv-accord').checked) return dire("Cochez la case pour accepter l'appel de confirmation.", 'erreur');

      var p = d.date.split('-');
      var jour = p[2] + '/' + p[1] + '/' + p[0];

      bouton.disabled = true; bouton.textContent = 'Envoi en cours…';
      d.site_web = form.site_web ? form.site_web.value : '';
      d.duree = String(Date.now() - ouvertA);
      fetch(AGENDA_URL, { method: 'POST', body: new URLSearchParams(d) })
        .then(function (r) { return r.json(); })
        .then(function (r) {
          if (r.ok) {
            form.reset(); marquer([]); info.textContent = '';
            dire('Merci, votre demande est bien envoyée. Nous vous appelons au ' + d.telephone + ' pour confirmer le rendez-vous du ' + jour + ' à ' + d.heure + '.', 'succes');
          } else if (r.raison === 'pris') {
            chargerDispos();
            dire("Cette heure vient d'être réservée. Choisissez-en une autre.", 'erreur');
          } else if (r.raison === 'limite') {
            dire("Plusieurs demandes ont déjà été envoyées avec ce numéro ou en ce moment. Pour réserver, appelez-nous au +216 92 595 716.", 'erreur');
          } else if (r.raison === 'date') {
            dire("Choisissez un jour dans les 60 prochains jours.", 'erreur');
          } else {
            dire("La demande n'a pas été acceptée. Vérifiez le jour et l'heure, ou appelez le +216 92 595 716.", 'erreur');
          }
        })
        .catch(function () {
          dire("La demande n'a pas pu être envoyée. Vérifiez votre connexion et réessayez, ou appelez le +216 92 595 716.", 'erreur');
        })
        .then(function () { bouton.disabled = false; bouton.textContent = 'Envoyer ma demande'; });
    });
  })();

  // Liens internes (Prendre rendez-vous, Soins, Tarifs...) : descente fluide et douce,
  // y compris quand la page est ouverte dans un aperçu (iPhone, Fichiers, applis de messagerie).
  var DUREE_MIN = 900, DUREE_MAX = 2200; // en millisecondes : augmentez pour ralentir
  var animation = null;
  function douceur(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function defilerVers(cible) {
    var depart = window.pageYOffset || document.documentElement.scrollTop;
    var arrivee = depart + cible.getBoundingClientRect().top;
    var max = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    arrivee = Math.min(Math.max(0, arrivee), max);
    var distance = arrivee - depart;
    var reduit = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduit || Math.abs(distance) < 2) { window.scrollTo(0, arrivee); return; }
    var duree = Math.min(DUREE_MAX, Math.max(DUREE_MIN, Math.abs(distance) * 0.35));
    var debut = null;
    if (animation) cancelAnimationFrame(animation);
    function pas(t) {
      if (debut === null) debut = t;
      var p = Math.min(1, (t - debut) / duree);
      window.scrollTo(0, depart + distance * douceur(p));
      animation = p < 1 ? requestAnimationFrame(pas) : null;
    }
    animation = requestAnimationFrame(pas);
  }
  // Le visiteur touche ou fait défiler l'écran : on lui rend la main tout de suite.
  ['wheel', 'touchstart', 'keydown'].forEach(function (ev) {
    window.addEventListener(ev, function () { if (animation) { cancelAnimationFrame(animation); animation = null; } }, { passive: true });
  });
  document.addEventListener('click', function (e) {
    var a = e.target.closest ? e.target.closest('a[href^="#"]') : null;
    if (!a) return;
    var id = a.getAttribute('href').slice(1);
    var cible = id ? document.getElementById(id) : null;
    if (!cible) return;
    e.preventDefault();
    defilerVers(cible);
    try { history.replaceState(null, '', '#' + id); } catch (err) {}
  });

  // Confidentialité et conditions : s'ouvre par-dessus le site, "Retour au site" le referme.
  (function () {
    var ecran = document.getElementById('confidentialite');
    if (!ecran) return;
    var declencheur = null;
    function ouvrirConf(lien) {
      declencheur = lien || null;
      ecran.hidden = false;
      ecran.scrollTop = 0;
      document.documentElement.classList.add('conf-ouverte');
      try { history.replaceState(null, '', '#confidentialite'); } catch (e) {}
      document.getElementById('conf-retour').focus();
    }
    function fermerConf() {
      ecran.hidden = true;
      document.documentElement.classList.remove('conf-ouverte');
      try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
      if (declencheur && declencheur.focus) declencheur.focus();
    }
    // Écoute en premier (phase de capture) pour passer avant le défilement des liens internes.
    document.addEventListener('click', function (e) {
      var a = e.target.closest ? e.target.closest('a[href="#confidentialite"]') : null;
      if (!a) return;
      e.preventDefault(); e.stopPropagation();
      ouvrirConf(a);
    }, true);
    document.getElementById('conf-retour').addEventListener('click', fermerConf);
    document.getElementById('conf-retour-bas').addEventListener('click', fermerConf);
    ecran.addEventListener('keydown', function (e) { if (e.key === 'Escape') fermerConf(); });
    if (location.hash === '#confidentialite') ouvrirConf(null);
  })();
