  // Photos : si le fichier manque, l'emplacement indique quel fichier ajouter
  document.querySelectorAll('.photo img').forEach(function (img) {
    function vide() {
      var fig = img.parentNode;
      fig.classList.add('vide');
      fig.querySelector('figcaption').textContent = 'صورة تُضاف لاحقًا: ' + img.getAttribute('data-attendu');
      img.remove();
    }
    if (img.complete && img.naturalWidth === 0) vide();
    else img.addEventListener('error', vide);
  });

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
      if (ouvert) texte = "مفتوح حتى الساعة \u206620:00\u2069";
      else if (jour >= 1 && jour <= 6 && heure < 8) texte = "مغلق، يفتح على الساعة \u20668:00\u2069";
      else if (jour === 6 || jour === 0 && heure < 24 && jour !== 0) texte = "مغلق، يفتح يوم الاثنين على الساعة \u20668:00\u2069";
      else if (jour === 0) texte = "مغلق، يفتح يوم الاثنين على الساعة \u20668:00\u2069";
      else texte = "مغلق، يفتح غدًا على الساعة \u20668:00\u2069";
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
      o.textContent = o.value.replace('h', ':');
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
        o.textContent = o.value.replace('h', ':') + (plein ? ' (محجوز)' : '');
        if (plein) { pris++; if (o.selected) heure.value = ''; }
      });
      return pris;
    }
    var demande = 0;
    function chargerDispos() {
      marquer([]); info.textContent = '';
      var v = date.value;
      if (!AGENDA_URL || !v || v < date.min) return;
      if (estDimanche(v)) { info.textContent = 'العيادة مغلقة يوم الأحد. اختر يومًا من الاثنين إلى السبت.'; return; }
      var n = ++demande;
      info.textContent = 'جارٍ التحقق من الساعات المتاحة…';
      fetch(AGENDA_URL + '?date=' + encodeURIComponent(v))
        .then(function (r) { return r.json(); })
        .then(function (r) {
          if (n !== demande) return;
          if (!r || !r.ok) {
            info.textContent = "تعذّر التحقق من الساعات المتاحة. سنؤكد لك الساعة عبر الهاتف.";
            return;
          }
          var total = heure.options.length - 1;
          var pris = marquer(r.ok ? r.occupes : []);
          info.textContent = pris === 0 ? 'كل الساعات متاحة في هذا اليوم.'
            : pris >= total ? 'هذا اليوم محجوز بالكامل. اختر يومًا آخر.'
            : 'الساعات المشار إليها بـ«محجوز» غير متاحة.';
        })
        .catch(function () {
          if (n === demande) info.textContent = "تعذّر التحقق من الساعات المتاحة. سنؤكد لك الساعة عبر الهاتف.";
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
      if (!d.nom) return dire('أدخل اسمك ولقبك.', 'erreur');
      if (d.telephone.replace(/\D/g, '').length < 8) return dire('أدخل رقم هاتف صحيحًا يتكوّن من 8 أرقام على الأقل.', 'erreur');
      if (!d.soin) return dire('اختر العلاج (أو «لم أقرر بعد»).', 'erreur');
      if (!d.date) return dire('اختر اليوم.', 'erreur');
      if (d.date < date.min) return dire('هذا اليوم قد مضى. اختر تاريخًا قادمًا.', 'erreur');
      if (estDimanche(d.date)) return dire('العيادة مغلقة يوم الأحد. اختر يومًا من الاثنين إلى السبت.', 'erreur');
      if (!d.heure) return dire('اختر ساعة متاحة بين \u20668:00\u2069 و\u206619:30\u2069.', 'erreur');
      if (!document.getElementById('rdv-accord').checked) return dire('ضع علامة في الخانة لقبول مكالمة التأكيد.', 'erreur');

      var p = d.date.split('-');
      var jour = p[2] + '/' + p[1] + '/' + p[0];

      bouton.disabled = true; bouton.textContent = 'جارٍ الإرسال…';
      d.site_web = form.site_web ? form.site_web.value : '';
      d.duree = String(Date.now() - ouvertA);
      fetch(AGENDA_URL, { method: 'POST', body: new URLSearchParams(d) })
        .then(function (r) { return r.json(); })
        .then(function (r) {
          if (r.ok) {
            form.reset(); marquer([]); info.textContent = '';
            dire('شكرًا، تم إرسال طلبك. سنتصل بك على الرقم \u2066' + d.telephone + '\u2069 لتأكيد الموعد يوم \u2066' + jour + '\u2069 على الساعة \u2066' + d.heure.replace('h', ':') + '\u2069.', 'succes');
          } else if (r.raison === 'pris') {
            chargerDispos();
            dire('تم حجز هذه الساعة للتوّ. اختر ساعة أخرى.', 'erreur');
          } else if (r.raison === 'limite') {
            dire('تم إرسال عدة طلبات بهذا الرقم أو في هذه الفترة. للحجز، اتصل بنا على \u2066+216 92 595 716\u2069.', 'erreur');
          } else if (r.raison === 'date') {
            dire('اختر يومًا خلال الستين يومًا القادمة.', 'erreur');
          } else {
            dire('لم يتم قبول الطلب. تحقّق من اليوم والساعة، أو اتصل بنا على \u2066+216 92 595 716\u2069.', 'erreur');
          }
        })
        .catch(function () {
          dire('تعذّر إرسال الطلب. تحقّق من اتصالك بالإنترنت وأعد المحاولة، أو اتصل بنا على \u2066+216 92 595 716\u2069.', 'erreur');
        })
        .then(function () { bouton.disabled = false; bouton.textContent = 'أرسل طلبي'; });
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
