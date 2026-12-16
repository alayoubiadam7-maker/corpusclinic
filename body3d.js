// Corps 3D « Explorez vos zones » de Corpus Clinic
// Script classique (sans module) : three.js n'est chargé que lorsque la section arrive à l'écran.
(function () {
  'use strict';

  var sections = document.querySelectorAll('[data-corps3d]');
  if (!sections.length) return;

  var script = document.currentScript;
  var base = script && script.src ? script.src : location.href;
  var URL_THREE = new URL('vendor/three.module.min.js', base).href;
  var calme = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function webglDispo() {
    try {
      var c = document.createElement('canvas');
      return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
    } catch (e) { return false; }
  }

  for (var i = 0; i < sections.length; i++) preparer(sections[i]);

  // ---------------------------------------------------------------------------
  // Partie interface (fonctionne aussi sans 3D)
  // ---------------------------------------------------------------------------
  function preparer(section) {
    section.classList.add('js');
    var etat = { mode: 'onda', zone: null };
    var vue3d = null;
    var boutonsZone = section.querySelectorAll('[data-zone]');
    var boutonsMode = section.querySelectorAll('[data-mode]');
    var boutonsVue = section.querySelectorAll('[data-vue]');
    var fiche = section.querySelector('[data-fiche]');
    var infos = section.querySelector('[data-infos]');
    var bulle = section.querySelector('[data-bulle]');
    var toile = section.querySelector('[data-toile]');
    var tPar = section.getAttribute('data-t-par') || '';
    var tEt = section.getAttribute('data-t-et') || ' · ';

    var zones = {};
    for (var i = 0; i < boutonsZone.length; i++) {
      var b = boutonsZone[i];
      zones[b.getAttribute('data-zone')] = {
        nom: b.querySelector('.nom').textContent,
        techs: (b.getAttribute('data-techs') || '').split(/\s+/).filter(Boolean)
      };
    }
    var api = { zones: zones, choisirZone: choisirZone, survol: null };

    function nomTech(t) { return t === 'wonder' ? 'Wonder' : 'Onda'; }

    function appliquerMode(mode) {
      etat.mode = mode;
      section.setAttribute('data-mode', mode);
      for (var i = 0; i < boutonsMode.length; i++) {
        boutonsMode[i].setAttribute('aria-pressed', String(boutonsMode[i].getAttribute('data-mode') === mode));
      }
      for (var j = 0; j < boutonsZone.length; j++) {
        var z = zones[boutonsZone[j].getAttribute('data-zone')];
        boutonsZone[j].classList.toggle('hors-mode', z.techs.indexOf(mode) === -1);
      }
      if (vue3d) vue3d.mode(mode);
      if (etat.zone) remplirFiche(etat.zone);
    }

    function choisirZone(id, depuis3d) {
      var z = zones[id];
      if (!z) return;
      etat.zone = id;
      // Zone non traitée par l'appareil affiché : on bascule sur celui qui la traite
      if (z.techs.indexOf(etat.mode) === -1) appliquerMode(z.techs[0]);
      for (var i = 0; i < boutonsZone.length; i++) {
        boutonsZone[i].setAttribute('aria-pressed', String(boutonsZone[i].getAttribute('data-zone') === id));
      }
      remplirFiche(id);
      if (vue3d) vue3d.zone(id, !depuis3d);
      section.classList.add('a-zone');
      if (bulle && vue3d) {
        bulle.hidden = false;
        bulle.querySelector('[data-bulle-nom]').textContent = z.nom;
        bulle.querySelector('[data-bulle-techs]').textContent = (tPar ? tPar + ' ' : '') + z.techs.map(nomTech).join(tEt);
        // relance l'animation d'entrée
        bulle.style.animation = 'none'; void bulle.offsetWidth; bulle.style.animation = '';
      }
    }

    function remplirFiche(id) {
      var z = zones[id];
      fiche.innerHTML = '';
      var tete = document.createElement('div');
      tete.className = 'corps3d-fiche-tete';
      var h = document.createElement('h3');
      h.textContent = z.nom;
      var par = document.createElement('p');
      par.className = 'corps3d-par';
      if (tPar) par.appendChild(document.createTextNode(tPar + ' '));
      z.techs.forEach(function (t, k) {
        if (k) par.appendChild(document.createTextNode(tEt));
        var p = document.createElement('span');
        p.className = 'corps3d-puce';
        p.setAttribute('data-tech', t);
        p.setAttribute('dir', 'ltr');
        p.textContent = nomTech(t);
        par.appendChild(p);
      });
      tete.appendChild(h); tete.appendChild(par);
      fiche.appendChild(tete);
      // L'appareil affiché en premier, l'autre ensuite
      var ordre = z.techs.slice().sort(function (a, b) { return (b === etat.mode) - (a === etat.mode); });
      ordre.forEach(function (t, k) {
        var source = infos.querySelector('[data-tech="' + t + '"]');
        if (!source) return;
        var bloc = source.cloneNode(true);
        if (k) bloc.classList.add('secondaire');
        fiche.appendChild(bloc);
      });
    }

    // Prise de rendez-vous : présélection du soin dans le formulaire s'il existe
    section.addEventListener('click', function (e) {
      var lien = e.target.closest && e.target.closest('.corps3d-rdv');
      if (!lien) return;
      var soin = lien.getAttribute('data-soin');
      var select = document.getElementById('rdv-soin');
      if (!select || !soin) return;
      for (var i = 0; i < select.options.length; i++) {
        if (select.options[i].value === soin) {
          select.value = soin;
          select.dispatchEvent(new Event('change', { bubbles: true }));
          setTimeout(function () { try { select.focus({ preventScroll: true }); } catch (err) { select.focus(); } }, 400);
          break;
        }
      }
    });

    for (var m = 0; m < boutonsMode.length; m++) {
      boutonsMode[m].addEventListener('click', function () { appliquerMode(this.getAttribute('data-mode')); });
    }
    for (var n = 0; n < boutonsZone.length; n++) {
      boutonsZone[n].addEventListener('click', function () { choisirZone(this.getAttribute('data-zone'), false); });
    }
    for (var v = 0; v < boutonsVue.length; v++) {
      boutonsVue[v].addEventListener('click', function () { if (vue3d) vue3d.vue(this.getAttribute('data-vue')); });
    }
    api.vueChangee = function (vue) {
      for (var i = 0; i < boutonsVue.length; i++) boutonsVue[i].setAttribute('aria-pressed', String(boutonsVue[i].getAttribute('data-vue') === vue));
    };
    api.surDos = null;

    appliquerMode('onda');

    // Repli statique
    function statique() {
      section.classList.add('statique');
      if (bulle) bulle.hidden = true;
      vue3d = null;
    }
    if (calme || !webglDispo() || !('IntersectionObserver' in window)) { statique(); return; }

    // Chargement paresseux de three.js
    var obs = new IntersectionObserver(function (entrees) {
      if (!entrees.some(function (e) { return e.isIntersecting; })) return;
      obs.disconnect();
      import(URL_THREE).then(function (THREE) {
        try {
          vue3d = creerCorps(THREE, toile, api, statique);
          vue3d.mode(etat.mode);
          if (etat.zone) vue3d.zone(etat.zone, true);
        } catch (err) {
          if (window.console) console.warn('Corps 3D indisponible', err);
          statique();
        }
      }, function (err) {
        if (window.console) console.warn('three.js non chargé', err);
        statique();
      });
    }, { rootMargin: '300px 0px' });
    obs.observe(section);
  }

  // ---------------------------------------------------------------------------
  // Partie 3D
  // ---------------------------------------------------------------------------
  function creerCorps(THREE, hote, api, repli) {
    var V2 = THREE.Vector2, V3 = THREE.Vector3;
    var PI = Math.PI;

    var renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.setClearColor(0x000000, 0);
    hote.appendChild(renderer.domElement);

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(26, 1, 0.1, 30);
    var CIBLE = new V3(0, 0.9, 0);

    // Lumière de studio douce, avec deux contre-jours qui détachent la silhouette du fond sombre
    scene.add(new THREE.HemisphereLight(0xfff3e6, 0x3a2c22, 1.0));
    var cle = new THREE.DirectionalLight(0xfff0df, 2.2); cle.position.set(-2.2, 3.0, 3.4); scene.add(cle);
    var bouche = new THREE.DirectionalLight(0xe6d3bf, 0.5); bouche.position.set(2.6, 0.8, 2.2); scene.add(bouche);
    var rimD = new THREE.DirectionalLight(0xffcf9e, 2.8); rimD.position.set(2.6, 2.2, -2.4); scene.add(rimD);
    var rimG = new THREE.DirectionalLight(0xffe4c8, 2.2); rimG.position.set(-2.6, 2.0, -2.4); scene.add(rimG);
    var dessus = new THREE.DirectionalLight(0xfff4e8, 0.6); dessus.position.set(0, 4, 0.6); scene.add(dessus);

    var pivot = new THREE.Group();
    scene.add(pivot);

    // Matière : porcelaine mate, ton sable, avec un liseré lumineux doux sur les contours
    var matiere = new THREE.MeshPhysicalMaterial({
      color: 0xe9dccd, roughness: 0.5, metalness: 0, clearcoat: 0.25, clearcoatRoughness: 0.5,
      sheen: 0.35, sheenColor: new THREE.Color(0xffdec3), sheenRoughness: 0.6
    });
    matiere.onBeforeCompile = function (sh) {
      sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>',
        'float c3rim = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.0);\n' +
        'outgoingLight += vec3(1.0, 0.8, 0.6) * 0.3 * c3rim;\n#include <opaque_fragment>');
    };

    // --- Outils de modelage ---
    // Valeur lissée le long de la hauteur : table [[y, valeur], ...] -> f(y)
    function lisse(table) {
      var c = new THREE.SplineCurve(table.map(function (p) { return new V2(p[0], p[1]); }));
      var pts = c.getPoints(table.length * 24);
      return function (y) {
        if (y <= pts[0].x) return pts[0].y;
        for (var i = 1; i < pts.length; i++) {
          if (y <= pts[i].x) { var a = pts[i - 1], b = pts[i]; return a.y + (b.y - a.y) * (y - a.x) / ((b.x - a.x) || 1); }
        }
        return pts[pts.length - 1].y;
      };
    }
    var _A = new V3(), _B = new V3(), _C = new V3(), _D = new V3(), _E = new V3();
    function normale(fn, u, v, du, dv, P, N) {
      fn(u + du, v, _A); fn(u - du, v, _B); _A.sub(_B);
      fn(u, v + dv, _C); fn(u, v - dv, _D); _C.sub(_D);
      return N.crossVectors(_A, _C);
    }
    // Surface paramétrique lisse (u autour du membre, v le long) ; ecart > 0 la décolle vers l'extérieur
    function surface(fn, axe, u0, u1, nu, v0, v1, nv, ecart, corrige) {
      var pos = new Float32Array((nu + 1) * (nv + 1) * 3), nor = new Float32Array(pos.length), uv = new Float32Array((nu + 1) * (nv + 1) * 2);
      var P = new V3(), N = new V3(), X = new V3();
      var du = Math.max(1e-4, (u1 - u0) / nu * 0.5), dv = Math.max(1e-4, (v1 - v0) / nv * 0.5);
      // sens des normales fixé une fois, au milieu de la surface
      var um = (u0 + u1) / 2, vm = (v0 + v1) / 2;
      fn(um, vm, P); axe(um, vm, X); normale(fn, um, vm, du, dv, P, N);
      var signe = N.dot(X.subVectors(P, X)) < 0 ? -1 : 1;
      var k = 0;
      for (var j = 0; j <= nv; j++) {
        var v = v0 + (v1 - v0) * j / nv;
        for (var i = 0; i <= nu; i++) {
          var u = u0 + (u1 - u0) * i / nu;
          fn(u, v, P); normale(fn, u, v, du, dv, P, N);
          if (N.lengthSq() < 1e-16) { axe(u, v, X); N.subVectors(P, X); } else N.multiplyScalar(signe);
          N.normalize();
          if (corrige) corrige(P, N);
          pos[k * 3] = P.x + N.x * ecart; pos[k * 3 + 1] = P.y + N.y * ecart; pos[k * 3 + 2] = P.z + N.z * ecart;
          nor[k * 3] = N.x; nor[k * 3 + 1] = N.y; nor[k * 3 + 2] = N.z;
          uv[k * 2] = i / nu; uv[k * 2 + 1] = j / nv; k++;
        }
      }
      var idx = [];
      for (var b = 0; b < nv; b++) for (var a = 0; a < nu; a++) {
        var p0 = b * (nu + 1) + a, p1 = p0 + 1, p2 = p0 + nu + 1, p3 = p2 + 1;
        idx.push(p0, p1, p2, p1, p3, p2);
      }
      // ordre des sommets accordé aux normales (faces avant visibles)
      var t0 = Math.floor(idx.length / 12) * 6, ia = idx[t0], ib = idx[t0 + 1], ic = idx[t0 + 2];
      var va = new V3().fromArray(pos, ia * 3), vb = new V3().fromArray(pos, ib * 3), vc = new V3().fromArray(pos, ic * 3);
      var fnrm = new V3().crossVectors(vb.sub(va), vc.sub(va));
      if (fnrm.dot(new V3().fromArray(nor, ia * 3)) < 0) for (var q = 0; q < idx.length; q += 3) { var tmpi = idx[q + 1]; idx[q + 1] = idx[q + 2]; idx[q + 2] = tmpi; }
      var g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      g.setIndex(idx);
      return g;
    }
    function pointEtNormale(fn, axe, u, v) {
      var P = new V3(), N = new V3(), X = new V3();
      fn(u, v, P); normale(fn, u, v, 1e-3, 1e-3, P, N); axe(u, v, X);
      if (N.dot(X.subVectors(P, X)) < 0) N.negate();
      return { p: P, n: N.normalize() };
    }

    // --- Tronc : une seule surface du haut des cuisses au cou ---
    // En bas, la section se sépare en deux cercles qui épousent exactement le haut des jambes : aucune couture.
    var Y_BAS = 0.72;
    var T_L = lisse([[0.72, 0.18], [0.76, 0.1835], [0.81, 0.1865], [0.87, 0.1865], [0.93, 0.176], [0.99, 0.153], [1.06, 0.129],
      [1.12, 0.13], [1.19, 0.14], [1.26, 0.148], [1.32, 0.155], [1.375, 0.165], [1.41, 0.162], [1.44, 0.138], [1.465, 0.104],
      [1.49, 0.07], [1.515, 0.052], [1.55, 0.046], [1.63, 0.044]]);
    var T_AV = lisse([[0.72, 0.09], [0.76, 0.093], [0.83, 0.098], [0.89, 0.097], [0.95, 0.092], [1.02, 0.085], [1.08, 0.082],
      [1.15, 0.088], [1.22, 0.1], [1.28, 0.11], [1.33, 0.104], [1.38, 0.088], [1.42, 0.07], [1.46, 0.056], [1.5, 0.047], [1.63, 0.043]]);
    var T_AR = lisse([[0.72, 0.09], [0.755, 0.099], [0.79, 0.116], [0.84, 0.128], [0.87, 0.128], [0.92, 0.116], [0.98, 0.094], [1.05, 0.079],
      [1.12, 0.081], [1.2, 0.088], [1.28, 0.094], [1.35, 0.092], [1.4, 0.08], [1.45, 0.064], [1.5, 0.049], [1.63, 0.045]]);
    var T_PINCE_AV = lisse([[0.72, 1], [0.735, 0.85], [0.755, 0.5], [0.78, 0.16], [0.81, 0.02], [0.84, 0], [1.63, 0]]);
    var T_PINCE = lisse([[0.72, 1], [0.74, 0.93], [0.77, 0.66], [0.8, 0.36], [0.84, 0.12], [0.88, 0.02], [0.92, 0], [1.63, 0]]);
    var T_Z = lisse([[0.72, 0], [1.3, 0], [1.45, 0.002], [1.55, 0.01], [1.63, 0.014]]);
    function troncFn(u, y, out) {
      var s = Math.sin(u), c = Math.cos(u);
      var hw = T_L(y), p = Math.min(1, Math.max(0, c >= 0 ? T_PINCE_AV(y) : T_PINCE(y)));
      var x = hw * s;
      var ze = (c >= 0 ? T_AV(y) : T_AR(y)) * c;
      var zl = (c >= 0 ? 1 : -1) * hw * Math.sqrt(Math.max(0, Math.abs(s) - s * s));
      var z = ze + (zl - ze) * p;
      var ax = Math.abs(x);
      if (c < 0) {
        // dos : léger sillon de la colonne et omoplates
        z += Math.exp(-Math.pow((y - 1.2) / 0.17, 2)) * 0.007 * Math.exp(-Math.pow(x / 0.022, 2));
        z -= Math.exp(-Math.pow((y - 1.3) / 0.06, 2)) * 0.011 * Math.exp(-Math.pow((ax - 0.075) / 0.035, 2));
      } else {
        // devant : clavicules à peine marquées
        z += Math.exp(-Math.pow((y - 1.4) / 0.014, 2)) * 0.005 * Math.exp(-Math.pow((ax - 0.07) / 0.04, 2)) * c;
      }
      out.set(x, y, z + T_Z(y));
    }
    function troncAxe(u, y, out) { out.set(0, y, T_Z(y)); }

    // --- Jambes ---
    var J_X = lisse([[0.04, 0.066], [0.1, 0.068], [0.3, 0.07], [0.47, 0.073], [0.58, 0.081], [0.66, 0.0875], [0.72, 0.09], [0.8, 0.0915]]);
    var J_RX = lisse([[0.04, 0.026], [0.07, 0.029], [0.1, 0.031], [0.2, 0.041], [0.31, 0.049], [0.4, 0.045], [0.47, 0.045],
      [0.55, 0.056], [0.62, 0.071], [0.67, 0.083], [0.72, 0.0905], [0.8, 0.092]]);
    var J_RZ = lisse([[0.04, 0.03], [0.07, 0.034], [0.1, 0.036], [0.2, 0.047], [0.31, 0.055], [0.4, 0.049], [0.47, 0.049],
      [0.55, 0.06], [0.62, 0.074], [0.67, 0.085], [0.72, 0.0905], [0.8, 0.092]]);
    var J_Z = lisse([[0.04, -0.004], [0.2, -0.006], [0.31, -0.008], [0.45, 0.003], [0.6, 0.003], [0.72, 0], [0.8, 0]]);
    function jambeFn(cote) {
      return function (u, y, out) { out.set(cote * J_X(y) + J_RX(y) * Math.sin(u), y, J_Z(y) + J_RZ(y) * Math.cos(u)); };
    }
    function jambeAxe(cote) { return function (u, y, out) { out.set(cote * J_X(y), y, J_Z(y)); }; }

    // --- Bras : un tube qui suit une ligne légèrement pliée au coude ---
    var B_R = lisse([[0, 0.02], [0.05, 0.04], [0.12, 0.05], [0.22, 0.047], [0.4, 0.038], [0.54, 0.033], [0.62, 0.035],
      [0.76, 0.031], [0.9, 0.024], [0.96, 0.021], [1, 0.012]]);
    function brasCourbe(cote) {
      return new THREE.CatmullRomCurve3([
        new V3(cote * 0.128, 1.44, -0.01), new V3(cote * 0.172, 1.39, -0.012),
        new V3(cote * 0.221, 1.125, -0.04), new V3(cote * 0.238, 0.9, 0.03)
      ], false, 'centripetal');
    }
    function brasFn(courbe) {
      var C = new V3(), T = new V3(), F = new V3(), L = new V3(), REF = new V3(0, 0, 1);
      return function (u, t, out) {
        t = Math.min(1, Math.max(0, t));
        courbe.getPoint(t, C); courbe.getTangent(t, T);
        F.copy(REF).addScaledVector(T, -T.dot(REF)).normalize();
        L.crossVectors(F, T).normalize();
        var r = B_R(t);
        out.copy(C).addScaledVector(L, r * Math.sin(u)).addScaledVector(F, 0.9 * r * Math.cos(u));
      };
    }
    function brasAxe(courbe) { return function (u, t, out) { courbe.getPoint(Math.min(1, Math.max(0, t)), out); }; }

    // --- Ellipsoïdes sculptés (tête, mains, pieds) ---
    function sculpte(seg, anneaux, f) {
      var g = new THREE.SphereGeometry(1, seg, anneaux), p = g.attributes.position, v = new V3();
      for (var i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); f(v); p.setXYZ(i, v.x, v.y, v.z); }
      g.computeVertexNormals();
      return g;
    }

    var corps = [];
    function maille(geo) { var m = new THREE.Mesh(geo, matiere); pivot.add(m); corps.push(m); return m; }

    // Raccord invisible : près du bas du tronc, ses normales rejoignent celles des jambes
    var _NJ = new V3(), _PJ = new V3();
    function raccord(P, N) {
      var w = 1 - THREE.MathUtils.smoothstep(P.y, Y_BAS, Y_BAS + 0.07);
      if (w <= 0) return;
      var cote = P.x >= 0 ? 1 : -1, jf = jambeFn(cote);
      var th = Math.atan2((P.x - cote * J_X(P.y)) / J_RX(P.y), (P.z - J_Z(P.y)) / J_RZ(P.y));
      jf(th, P.y, _PJ); normale(jf, th, P.y, 1e-3, 1e-3, _PJ, _NJ);
      _PJ.set(cote * J_X(P.y), P.y, J_Z(P.y));
      if (_NJ.dot(_E.subVectors(P, _PJ)) < 0) _NJ.negate();
      N.lerp(_NJ.normalize(), w).normalize();
    }
    var troncGeo = surface(troncFn, troncAxe, 0, 2 * PI, 72, Y_BAS, 1.63, 80, 0, raccord);
    maille(troncGeo);

    // Tête : menton vers l'avant, arrière du crâne plus plein (on lit la face sans dessiner de visage)
    var tete = maille(sculpte(40, 28, function (v) {
      var x = v.x, y = v.y, z = v.z;
      if (y < 0) { x *= 1 - 0.28 * Math.pow(-y, 1.6); if (z > 0) z += 0.16 * z * (-y); else z *= 1 - 0.32 * (-y); }
      else { if (z < 0) z *= 1 + 0.1 * y; else z *= 1 - 0.05 * y; }
      v.set(x * 0.082, y * 0.105, z * 0.093);
    }));
    tete.position.set(0, 1.648, 0.018); tete.rotation.x = 0.07;

    var jambesFn = [], brasCourbes = [];
    [1, -1].forEach(function (cote) {
      var jf = jambeFn(cote), ja = jambeAxe(cote);
      jambesFn.push({ fn: jf, axe: ja, cote: cote });
      maille(surface(jf, ja, 0, 2 * PI, 72, 0.045, Y_BAS + 0.006, 60, 0));
      // pied : talon arrondi, dessous aplati, orteils effilés vers l'avant
      maille(sculpte(24, 14, function (v) {
        var x = v.x * (v.z > 0 ? 1 - 0.22 * v.z : 1), y = v.y < 0 ? v.y * 0.3 : v.y;
        v.set(cote * 0.068 + x * 0.039, 0.034 + y * 0.034, 0.036 + v.z * 0.104);
      }));
      var bc = brasCourbe(cote);
      brasCourbes.push({ courbe: bc, fn: brasFn(bc), axe: brasAxe(bc), cote: cote });
      maille(surface(brasFn(bc), brasAxe(bc), 0, 2 * PI, 32, 0, 1, 56, 0));
      // main : paume vers la cuisse, tournée un peu vers l'avant, doigts réunis à peine repliés, pouce intégré
      var W = bc.getPoint(1);
      var gm = new THREE.Group();
      gm.position.set(W.x + cote * 0.002, W.y - 0.06, W.z + 0.006);
      gm.rotation.set(0.12, cote * 0.55, cote * 0.08);
      pivot.add(gm);
      var paume = new THREE.Mesh(sculpte(28, 18, function (v) {
        var y = v.y;
        var larg = 1 - 0.12 * Math.max(0, -y) - 0.3 * Math.max(0, y) * Math.max(0, y);
        var ep = 1 - 0.35 * Math.max(0, -y);
        var x = v.x * 0.021 * ep - cote * 0.007 * y * y * (y < 0 ? 1 : 0);
        v.set(x, y * 0.082, v.z * 0.039 * larg);
      }), matiere);
      gm.add(paume); corps.push(paume);
      var pouce = new THREE.Mesh(sculpte(14, 10, function (v) { v.set(v.x * 0.0095, v.y * 0.03, v.z * 0.0105); }), matiere);
      pouce.position.set(-cote * 0.004, 0.008, 0.03); pouce.rotation.set(0.3, 0, -cote * 0.1);
      gm.add(pouce); corps.push(pouce);
    });

    // --- Socle : halo lumineux et ombre de contact (textures dessinées, très légères) ---
    function texRadiale(stops) {
      var c = document.createElement('canvas'); c.width = c.height = 128;
      var x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
      stops.forEach(function (s) { g.addColorStop(s[0], s[1]); });
      x.fillStyle = g; x.fillRect(0, 0, 128, 128);
      var t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
    }
    var halo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({
      map: texRadiale([[0, 'rgba(255,222,195,0.34)'], [0.45, 'rgba(255,222,195,0.10)'], [1, 'rgba(255,222,195,0)']]),
      transparent: true, depthWrite: false, toneMapped: false
    }));
    halo.rotation.x = -PI / 2; halo.scale.set(1.5, 1.5, 1); halo.position.y = 0.0;
    scene.add(halo);
    var ombre = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({
      map: texRadiale([[0, 'rgba(18,12,8,0.75)'], [0.5, 'rgba(18,12,8,0.3)'], [1, 'rgba(18,12,8,0)']]),
      transparent: true, depthWrite: false, toneMapped: false
    }));
    ombre.rotation.x = -PI / 2; ombre.scale.set(0.5, 0.3, 1); ombre.position.set(0, 0.002, 0.02);
    scene.add(ombre);

    // --- Zones lumineuses ---
    var VERT = [
      'varying vec3 vN; varying vec3 vV; varying vec3 vP; varying vec2 vUv;',
      'void main(){',
      '  vec4 mv = modelViewMatrix * vec4(position, 1.0);',
      '  vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz);',
      '  vP = (modelMatrix * vec4(position, 1.0)).xyz; vUv = uv;',
      '  gl_Position = projectionMatrix * mv;',
      '}'
    ].join('\n');
    var FRAG = [
      'uniform vec3 uChaud; uniform vec3 uDoux; uniform float uForce; uniform float uTemps; uniform float uType; uniform float uBoucle;',
      'varying vec3 vN; varying vec3 vV; varying vec3 vP; varying vec2 vUv;',
      'void main(){',
      '  vec2 q = (vUv - 0.5) * 2.0;',
      '  float d = uBoucle > 0.5 ? abs(q.y) : length(q);',
      '  float masque = 1.0 - smoothstep(0.25, 1.0, d);',
      '  float fr = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 1.5);',
      '  vec3 c; float a;',
      '  if (uType < 0.5) {',
      // Onda : chaleur qui ondule lentement
      '    float n1 = 0.5 + 0.5 * sin(vP.y * 34.0 - uTemps * 1.7 + sin(vP.x * 20.0 + uTemps) * 0.8);',
      '    float n2 = 0.5 + 0.5 * sin(vP.x * 26.0 + vP.z * 18.0 + uTemps * 1.2);',
      '    float h = 0.62 + 0.38 * (0.65 * n1 + 0.35 * n2);',
      '    c = mix(uDoux, uChaud, h);',
      '    a = (0.55 + 0.35 * fr) * h;',
      '  } else {',
      // Wonder : contractions rythmées avec de fines fibres
      '    float p = pow(0.5 + 0.5 * sin(uTemps * 4.2), 2.5);',
      '    float fib = 0.78 + 0.22 * sin(vP.y * 150.0);',
      '    float onde = 0.5 + 0.5 * sin(vUv.y * 9.0 - uTemps * 6.0);',
      '    c = mix(uDoux, uChaud, 0.35 + 0.65 * p);',
      '    a = (0.62 + 0.38 * p + 0.15 * onde) * fib * (0.8 + 0.3 * fr);',
      '  }',
      '  gl_FragColor = vec4(c, clamp(a * masque * uForce, 0.0, 1.0));',
      '}'
    ].join('\n');

    var COULEURS = {
      onda: { chaud: new THREE.Color(0xff8a3d), doux: new THREE.Color(0xffc38a) },
      wonder: { chaud: new THREE.Color(0xffc261), doux: new THREE.Color(0x9c561c) }
    };
    var temps = { value: 0 };
    var zonesMailles = [];   // { id, maille, uniforms, force, cible }
    var ECART = 0.0045;

    function zone(id, geo, parent, setup, boucle) {
      var u = {
        uChaud: { value: COULEURS.onda.chaud.clone() }, uDoux: { value: COULEURS.onda.doux.clone() },
        uForce: { value: 0 }, uTemps: temps, uType: { value: 0 }, uBoucle: { value: boucle ? 1 : 0 }
      };
      var m = new THREE.Mesh(geo, new THREE.ShaderMaterial({
        uniforms: u, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false,
        polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2
      }));
      m.userData.zone = id;
      m.renderOrder = 2;
      if (setup) setup(m);
      parent.add(m);
      zonesMailles.push({ id: id, maille: m, u: u, force: 0 });
      return m;
    }
    // Ventre (devant, entre bassin et côtes)
    zone('ventre', surface(troncFn, troncAxe, -0.95, 0.95, 24, 0.93, 1.21, 18, ECART), pivot);
    // Poignées d'amour (flancs, taille)
    [PI / 2, -PI / 2].forEach(function (phi) {
      zone('poignees', surface(troncFn, troncAxe, phi - 0.6, phi + 0.6, 14, 0.96, 1.15, 14, ECART * 1.5), pivot);
    });
    // Fessiers (arrière du bassin, jusqu'au pli sous les fesses)
    zone('fessiers', surface(troncFn, troncAxe, PI - 1.35, PI + 1.35, 28, Y_BAS + 0.002, 1.0, 22, ECART), pivot);
    jambesFn.forEach(function (j) {
      var ext = j.cote > 0 ? PI / 2 : -PI / 2;
      // Culotte de cheval (extérieur haut de la cuisse)
      zone('culotte', surface(j.fn, j.axe, ext - 0.85, ext + 0.85, 16, 0.55, 0.76, 14, ECART * 1.4), pivot);
      // Cuisses (avant et intérieur)
      zone('cuisses', surface(j.fn, j.axe, ext + 0.8, ext + 2 * PI - 0.8, 32, 0.44, 0.69, 16, ECART), pivot);
    });
    // Bras (haut du bras, tout autour)
    brasCourbes.forEach(function (b) {
      zone('bras', surface(b.fn, b.axe, 0, 2 * PI, 24, 0.1, 0.46, 16, ECART), pivot, null, true);
    });

    // --- Repères HTML sur le corps (doublés par la liste de boutons, donc masqués aux lecteurs d'écran) ---
    var reperes = [];
    function repere(id, ps) {
      var el = document.createElement('button');
      el.type = 'button'; el.className = 'corps3d-repere'; el.tabIndex = -1;
      el.setAttribute('aria-hidden', 'true');
      el.addEventListener('click', function (e) { e.stopPropagation(); api.choisirZone(id, true); });
      hote.appendChild(el);
      reperes.push({ id: id, objet: pivot, p: ps.p, n: ps.n, el: el });
    }
    repere('ventre', pointEtNormale(troncFn, troncAxe, 0, 1.06));
    repere('poignees', pointEtNormale(troncFn, troncAxe, PI / 2, 1.06));
    repere('poignees', pointEtNormale(troncFn, troncAxe, -PI / 2, 1.06));
    repere('fessiers', pointEtNormale(troncFn, troncAxe, PI, 0.87));
    jambesFn.forEach(function (j) {
      repere('culotte', pointEtNormale(j.fn, j.axe, j.cote * PI / 2, 0.66));
      repere('cuisses', pointEtNormale(j.fn, j.axe, j.cote * 0.3, 0.57));
    });
    brasCourbes.forEach(function (b) {
      repere('bras', pointEtNormale(b.fn, b.axe, b.cote * PI / 2, 0.26));
    });

    // --- État ---
    var mode = 'onda', zoneActive = null, survol = null;
    var rot = 0, rotCible = 0, vitesse = 0, enSaisie = false, auto = true;
    var dernierTemps = performance.now();

    function majCouleurs() {
      var c = COULEURS[mode];
      zonesMailles.forEach(function (z) {
        z.u.uChaud.value.copy(c.chaud); z.u.uDoux.value.copy(c.doux); z.u.uType.value = mode === 'wonder' ? 1 : 0;
      });
    }
    function traite(id) { var z = api.zones[id]; return z && z.techs.indexOf(mode) !== -1; }
    function forceCible(id) {
      if (!traite(id)) return 0;
      if (id === zoneActive) return 1;
      if (id === survol) return 0.7;
      return zoneActive ? (mode === 'wonder' ? 0.38 : 0.26) : (mode === 'wonder' ? 0.6 : 0.45);
    }

    // --- Taille et caméra ---
    var largeur = 1, hauteur = 1;
    // Le corps entier (pieds compris) tient entre l'aide en haut et les boutons Face / Dos en bas
    var RESERVE_HAUT = 58, RESERVE_BAS = 92;
    function redimensionner() {
      var r = hote.getBoundingClientRect();
      largeur = Math.max(1, r.width); hauteur = Math.max(1, r.height);
      renderer.setSize(largeur, hauteur, false);
      camera.aspect = largeur / hauteur;
      var tanD = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      var utile = Math.max(160, hauteur - RESERVE_HAUT - RESERVE_BAS);
      var d = Math.max(1.8 * hauteur / (utile * 2 * tanD), 0.42 / (tanD * camera.aspect));
      var mParPx = 2 * d * tanD / hauteur;
      var yCam = 0.875 + ((RESERVE_HAUT + utile / 2) - hauteur / 2) * mParPx;
      camera.position.set(0, yCam + 0.03, d);
      CIBLE.set(0, yCam, 0);
      camera.lookAt(CIBLE);
      camera.updateProjectionMatrix();
    }
    redimensionner();
    if ('ResizeObserver' in window) new ResizeObserver(redimensionner).observe(hote);
    else window.addEventListener('resize', redimensionner);

    // --- Interaction : glisser pour tourner, toucher pour choisir ---
    var raycaster = new THREE.Raycaster();
    var souris = new V2();
    var cibles = corps.concat(zonesMailles.map(function (z) { return z.maille; }));
    function viser(x, y) {
      var r = hote.getBoundingClientRect();
      souris.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
      raycaster.setFromCamera(souris, camera);
      var hits = raycaster.intersectObjects(cibles, false);
      for (var i = 0; i < hits.length; i++) {
        var id = hits[i].object.userData.zone;
        if (id) return id;
        // premier objet touché = le corps : on regarde si une zone est juste au-dessus
        if (i + 1 < hits.length && hits[i + 1].object.userData.zone && hits[i + 1].distance - hits[i].distance < 0.012) return hits[i + 1].object.userData.zone;
        return null;
      }
      return null;
    }
    var depart = null;
    hote.addEventListener('pointerdown', function (e) {
      if (e.button !== undefined && e.button !== 0) return;
      depart = { x: e.clientX, y: e.clientY, t: performance.now(), rot: rot, dernierX: e.clientX, dernierT: performance.now(), glisse: false, id: e.pointerId };
      auto = false;
    });
    hote.addEventListener('pointermove', function (e) {
      if (depart && depart.id === e.pointerId) {
        var dx = e.clientX - depart.x, dy = e.clientY - depart.y;
        if (!depart.glisse && Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(dy)) {
          depart.glisse = true; enSaisie = true; hote.classList.add('saisie');
          try { hote.setPointerCapture(e.pointerId); } catch (err) {}
        }
        if (depart.glisse) {
          var maintenant = performance.now();
          rot = depart.rot + dx * 0.0105;
          rotCible = rot;
          var dt = Math.max(1, maintenant - depart.dernierT);
          vitesse = (e.clientX - depart.dernierX) * 0.0105 / dt * 16;
          depart.dernierX = e.clientX; depart.dernierT = maintenant;
          e.preventDefault();
        }
        return;
      }
      if (e.pointerType === 'mouse') {
        var id = viser(e.clientX, e.clientY);
        if (id !== survol) { survol = id; hote.classList.toggle('survol', !!id); }
      }
    });
    function fin(e) {
      if (!depart || depart.id !== e.pointerId) return;
      var etaitGlisse = depart.glisse;
      var court = performance.now() - depart.t < 600;
      depart = null; enSaisie = false; hote.classList.remove('saisie');
      if (!etaitGlisse && court && e.type === 'pointerup') {
        var id = viser(e.clientX, e.clientY);
        if (id) api.choisirZone(id, true);
      }
    }
    hote.addEventListener('pointerup', fin);
    hote.addEventListener('pointercancel', fin);
    hote.addEventListener('pointerleave', function () { if (!depart && survol) { survol = null; hote.classList.remove('survol'); } });

    // Orientation la plus proche (0 = face, PI = dos)
    function versAngle(a) {
      var k = Math.round((rot - a) / (2 * PI));
      rotCible = a + k * 2 * PI; vitesse = 0; auto = false;
    }
    var vueCourante = 'face';
    function majVue() {
      var v = Math.cos(rot) >= 0 ? 'face' : 'dos';
      if (v !== vueCourante) { vueCourante = v; api.vueChangee(v); }
    }
    // Angle qui montre au mieux une zone
    var ANGLES = { ventre: 0, poignees: null, culotte: null, cuisses: 0, fessiers: PI, bras: null };

    renderer.domElement.addEventListener('webglcontextlost', function (e) { e.preventDefault(); arreter(); hote.innerHTML = ''; repli(); });

    // --- Boucle de rendu (seulement quand la section est visible) ---
    var tmp = new V3(), tmpN = new V3(), camDir = new V3();
    var actif = false, raf = 0;
    function image(maintenant) {
      raf = requestAnimationFrame(image);
      var dt = Math.min(0.05, (maintenant - dernierTemps) / 1000); dernierTemps = maintenant;
      temps.value += dt;

      if (!enSaisie) {
        if (Math.abs(vitesse) > 0.0004) { rot += vitesse; rotCible = rot; vitesse *= Math.pow(0.9, dt * 60); }
        else if (auto) { rotCible = Math.sin(temps.value * 0.35) * 0.32; rot += (rotCible - rot) * Math.min(1, dt * 2); }
        else rot += (rotCible - rot) * Math.min(1, dt * 6);
      }
      pivot.rotation.y = rot;
      majVue();

      zonesMailles.forEach(function (z) {
        var c = forceCible(z.id);
        z.force += (c - z.force) * Math.min(1, dt * 7);
        z.u.uForce.value = z.force;
        z.maille.visible = z.force > 0.01;
      });

      renderer.render(scene, camera);

      // Repères : projection et masquage quand ils sont de dos
      pivot.updateMatrixWorld();
      for (var i = 0; i < reperes.length; i++) {
        var r = reperes[i];
        tmp.copy(r.p); r.objet.localToWorld(tmp);
        tmpN.copy(r.n).transformDirection(r.objet.matrixWorld);
        camDir.copy(camera.position).sub(tmp).normalize();
        var face = tmpN.dot(camDir);
        var visible = face > 0.28 && traite(r.id);
        tmp.project(camera);
        var x = (tmp.x * 0.5 + 0.5) * largeur, y = (-tmp.y * 0.5 + 0.5) * hauteur;
        r.el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)';
        r.el.classList.toggle('visible', visible);
        r.el.classList.toggle('actif', r.id === zoneActive);
      }
    }
    function demarrer() { if (actif) return; actif = true; dernierTemps = performance.now(); raf = requestAnimationFrame(image); }
    function arreter() { actif = false; cancelAnimationFrame(raf); }
    var visibleEcran = true;
    new IntersectionObserver(function (e) {
      visibleEcran = e[0].isIntersecting;
      if (visibleEcran && !document.hidden) demarrer(); else arreter();
    }).observe(hote);
    document.addEventListener('visibilitychange', function () { if (document.hidden) arreter(); else if (visibleEcran) demarrer(); });

    majCouleurs();
    demarrer();
    requestAnimationFrame(function () { hote.classList.add('pret'); });

    return {
      mode: function (m) { mode = m; majCouleurs(); },
      zone: function (id, orienter) {
        zoneActive = id;
        if (orienter) {
          var a = ANGLES[id];
          if (a !== null && a !== undefined) versAngle(a);
          else if (id === 'poignees' || id === 'culotte') versAngle(Math.abs(Math.sin(rot)) > 0.3 ? rot : (Math.cos(rot) >= 0 ? 0.75 : PI - 0.75));
          else auto = false;
        } else auto = false;
      },
      vue: function (v) { versAngle(v === 'dos' ? PI : 0); }
    };
  }
})();
