// Reformer de Pilates en 3D (three.js, chargé seulement quand le bloc arrive à l'écran)
// Les textes viennent du HTML (français ou arabe) : ce fichier est le même pour les deux langues.

const racine = document.querySelector('[data-reformer3d]');
if (racine) demarrer(racine);

function demarrer(racine) {
  racine.classList.add('r3d-js');
  const scene = racine.querySelector('[data-r3d-scene]');
  const toile = racine.querySelector('[data-r3d-toile]');
  const info = racine.querySelector('.r3d-info');
  const boutonPause = racine.querySelector('[data-r3d-pause]');
  const points = Array.from(racine.querySelectorAll('.r3d-point'));
  const parties = Array.from(racine.querySelectorAll('.r3d-partie'));

  let actif = null;
  let vue = null; // la vue 3D, une fois créée

  // ---- Points numérotés (marchent aussi sans 3D) ----
  function placerStatique() {
    points.forEach((p) => {
      const fx = parseFloat(p.dataset.fx || '50');
      p.style.setProperty('--fx', fx);
      p.style.setProperty('--fy', parseFloat(p.dataset.fy || '50'));
      p.classList.toggle('r3d-gauche', fx > 62);
    });
  }
  placerStatique();

  function choisir(nom) {
    actif = actif === nom ? null : nom;
    points.forEach((p) => p.setAttribute('aria-expanded', String(p.dataset.partie === actif)));
    parties.forEach((d) => d.classList.toggle('r3d-actif', d.dataset.partie === actif));
    info.classList.toggle('r3d-choisi', !!actif);
    if (vue) vue.surligner(actif);
  }
  points.forEach((p) => p.addEventListener('click', () => choisir(p.dataset.partie)));
  racine.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && actif) { const p = points.find((b) => b.dataset.partie === actif); choisir(actif); if (p) p.focus(); }
  });

  // ---- 3D ou image fixe ? ----
  const calme = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const statique = () => {
    racine.classList.add('r3d-statique');
    const intro = racine.querySelector('.r3d-intro[data-statique]');
    if (intro) intro.textContent = intro.dataset.statique;
  };
  if (calme || !webglDisponible() || !('IntersectionObserver' in window)) { statique(); return; }

  // Chargement paresseux : three.js n'est téléchargé que près de l'écran
  const approche = new IntersectionObserver((entrees) => {
    if (!entrees.some((e) => e.isIntersecting)) return;
    approche.disconnect();
    import(new URL('./vendor/three.module.min.js', import.meta.url).href)
      .then((THREE) => {
        vue = creerVue(THREE, { racine, scene, toile, points, boutonPause });
        if (!vue) statique();
        if (actif) vue.surligner(actif);
      })
      .catch(statique);
  }, { rootMargin: '300px 0px' });
  approche.observe(racine);
}

function webglDisponible() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch (e) { return false; }
}

// =====================================================================
function creerVue(THREE, { racine, scene: boite, toile, points, boutonPause }) {
  const petit = Math.min(window.innerWidth, window.innerHeight) < 700 || (navigator.hardwareConcurrency || 8) <= 4;
  const ratioMax = petit ? 1.5 : 2;

  let rendu;
  try {
    rendu = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  } catch (e) { racine.classList.add('r3d-statique'); return null; }
  rendu.setPixelRatio(Math.min(window.devicePixelRatio || 1, ratioMax));
  rendu.outputColorSpace = THREE.SRGBColorSpace;
  rendu.toneMapping = THREE.ACESFilmicToneMapping;
  rendu.toneMappingExposure = 1.05;
  rendu.setClearColor(0x000000, 0);
  toile.appendChild(rendu.domElement);
  rendu.domElement.setAttribute('aria-hidden', 'true');

  const monde = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1.6, 0.1, 40);

  // Reflets doux pour le métal : petite pièce lumineuse transformée en carte d'environnement
  const pmrem = new THREE.PMREMGenerator(rendu);
  monde.environment = pmrem.fromScene(piece(THREE), 0.04).texture;
  pmrem.dispose();

  // Lumières
  monde.add(new THREE.HemisphereLight(0xfff1e2, 0x3a2a20, 0.55));
  const cle = new THREE.DirectionalLight(0xffe6cc, 1.6); cle.position.set(-2.5, 4, 3); monde.add(cle);
  const contre = new THREE.DirectionalLight(0xffd2a8, 0.9); contre.position.set(3, 2.5, -3); monde.add(contre);

  const det = petit ? 0.6 : 1; // niveau de détail
  const modele = construireReformer(THREE, det);
  monde.add(modele.groupe);

  // ---- Caméra en orbite (glisser horizontalement, flèches au clavier) ----
  const cible = new THREE.Vector3(0.02, 0.42, 0);
  const orbite = { az: -0.62, pol: 1.08, azCible: -0.62, polCible: 1.08, dist: 4 };
  let derive = 0; // balancement lent quand personne ne touche
  let ajuste = 0;
  const coins = [];
  [-1.22, 1.22].forEach((x) => [0, 0.98].forEach((y) => [-0.43, 0.43].forEach((z) => coins.push(new THREE.Vector3(x, y, z)))));
  const remplissage = () => (camera.aspect < 1.1 ? 0.94 : 0.86);
  function placerCamera() {
    const s = Math.sin(orbite.pol);
    camera.position.set(
      cible.x + orbite.dist * s * Math.sin(orbite.az),
      cible.y + orbite.dist * Math.cos(orbite.pol),
      cible.z + orbite.dist * s * Math.cos(orbite.az)
    );
    camera.lookAt(cible);
    camera.updateMatrixWorld();
  }
  // Ajuste la distance pour que le Reformer remplisse le cadre, quel que soit l'angle
  function cadrerModele(force) {
    let m = 0;
    for (const c of coins) { tmp.copy(c).project(camera); m = Math.max(m, Math.abs(tmp.x), Math.abs(tmp.y)); }
    const k = m / remplissage();
    orbite.dist *= 1 + (k - 1) * (force ? 0.9 : 0.12);
  }
  const tmp = new THREE.Vector3();
  let touche = false;

  function cadrer() {
    const l = boite.clientWidth, h = boite.clientHeight;
    if (!l || !h) return;
    rendu.setSize(l, h, false);
    camera.aspect = l / h;
    // distance pour que le Reformer (≈ 2,7 m de long vu de biais) tienne dans le cadre
    const vfov = THREE.MathUtils.degToRad(camera.fov);
    const hfov = 2 * Math.atan(Math.tan(vfov / 2) * camera.aspect);
    orbite.dist = Math.max(1.3 / Math.sin(Math.min(vfov, hfov) / 2), 2.6);
    camera.updateProjectionMatrix();
    ajuste = 12; // quelques itérations immédiates pour bien cadrer
    demander();
  }

  const pointeur = { actif: false, x: 0, y: 0, id: null };
  const el = toile;
  el.tabIndex = 0;
  el.addEventListener('pointerdown', (e) => {
    pointeur.actif = true; pointeur.x = e.clientX; pointeur.y = e.clientY; pointeur.id = e.pointerId;
    try { el.setPointerCapture(e.pointerId); } catch (_) {}
    marquerTouche();
  });
  el.addEventListener('pointermove', (e) => {
    if (!pointeur.actif || e.pointerId !== pointeur.id) return;
    const dx = e.clientX - pointeur.x, dy = e.clientY - pointeur.y;
    pointeur.x = e.clientX; pointeur.y = e.clientY;
    orbite.azCible -= dx * 0.008;
    if (e.pointerType === 'mouse') orbite.polCible = THREE.MathUtils.clamp(orbite.polCible - dy * 0.005, 0.62, 1.42);
    demander();
  });
  const relacher = () => { pointeur.actif = false; };
  el.addEventListener('pointerup', relacher);
  el.addEventListener('pointercancel', relacher);
  el.addEventListener('keydown', (e) => {
    const pas = 0.18;
    if (e.key === 'ArrowLeft') orbite.azCible += pas;
    else if (e.key === 'ArrowRight') orbite.azCible -= pas;
    else if (e.key === 'ArrowUp') orbite.polCible = Math.max(0.62, orbite.polCible - pas * 0.6);
    else if (e.key === 'ArrowDown') orbite.polCible = Math.min(1.42, orbite.polCible + pas * 0.6);
    else return;
    e.preventDefault(); marquerTouche(); demander();
  });
  function marquerTouche() { if (!touche) { touche = true; racine.classList.add('r3d-touche'); } }

  // ---- Pause (le chariot bouge en continu : on doit pouvoir l'arrêter) ----
  let enPause = false;
  if (boutonPause) {
    boutonPause.hidden = false;
    boutonPause.setAttribute('aria-pressed', 'false');
    boutonPause.addEventListener('click', () => {
      enPause = !enPause;
      boutonPause.setAttribute('aria-pressed', String(enPause));
      boutonPause.textContent = enPause ? boutonPause.dataset.texteLecture : boutonPause.dataset.textePause;
      demander();
    });
  }

  // ---- Surlignage d'une partie ----
  let surligne = null, eclat = 0;
  function surligner(nom) { surligne = nom; demander(); }

  // ---- Visible ou non : on ne dessine que si le bloc est à l'écran ----
  let visible = true;
  const garde = new IntersectionObserver((e) => { visible = e[e.length - 1].isIntersecting; if (visible) demander(); }, { threshold: 0 });
  garde.observe(boite);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) demander(); });
  if ('ResizeObserver' in window) new ResizeObserver(cadrer).observe(boite);
  else window.addEventListener('resize', cadrer);

  // ---- Boucle ----
  let temps = 0, dernier = 0, prevu = 0, premier = true;
  const v = new THREE.Vector3();
  function demander() { if (!prevu) prevu = requestAnimationFrame(image); }

  function image(t) {
    prevu = 0;
    if (!visible || document.hidden) { dernier = 0; return; }
    const dt = dernier ? Math.min((t - dernier) / 1000, 0.05) : 0;
    dernier = t;
    if (!enPause) { temps += dt; if (!touche) derive += dt; }

    // chariot : aller-retour lent (≈ 7 s), comme un travail de jambes
    const phase = (temps / 7) * Math.PI * 2;
    const course = 0.5 - 0.5 * Math.cos(phase);
    modele.poserChariot(course);

    // caméra
    const balance = touche ? 0 : Math.sin(derive * 0.25) * 0.16;
    const azVise = orbite.azCible + balance;
    orbite.az += (azVise - orbite.az) * 0.12;
    orbite.pol += (orbite.polCible - orbite.pol) * 0.12;
    placerCamera();
    while (ajuste > 0) { ajuste--; cadrerModele(true); placerCamera(); }
    cadrerModele(false); placerCamera();

    // surlignage qui respire
    eclat = surligne ? 0.5 + 0.5 * Math.sin(t / 380) : 0;
    modele.surligner(surligne, eclat);

    rendu.render(monde, camera);
    placerPoints();

    if (premier) { premier = false; racine.classList.add('r3d-pret'); }

    const bouge = !enPause || pointeur.actif ||
      Math.abs(azVise - orbite.az) > 0.001 || Math.abs(orbite.polCible - orbite.pol) > 0.001;
    if (bouge || surligne) demander();
  }

  function placerPoints() {
    const l = boite.clientWidth, h = boite.clientHeight;
    points.forEach((p) => {
      const ancre = modele.ancres[p.dataset.partie];
      if (!ancre) return;
      ancre(v);
      v.project(camera);
      const x = (v.x * 0.5 + 0.5) * l, y = (-v.y * 0.5 + 0.5) * h;
      const dehors = v.z > 1 || x < 0 || x > l || y < 0 || y > h;
      p.classList.toggle('r3d-cache', dehors);
      p.classList.toggle('r3d-gauche', x > l * 0.62);
      p.style.setProperty('--px', x.toFixed(1) + 'px');
      p.style.setProperty('--py', y.toFixed(1) + 'px');
    });
  }

  cadrer();
  demander();
  return { surligner };
}

// Petite pièce virtuelle (murs clairs + fenêtres) qui sert seulement aux reflets
function piece(THREE) {
  const s = new THREE.Scene();
  const murs = new THREE.Mesh(new THREE.BoxGeometry(10, 6, 10), new THREE.MeshBasicMaterial({ color: 0x4a3a2f, side: THREE.BackSide }));
  s.add(murs);
  const lumiere = (l, h, x, y, z, c) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(l, h), new THREE.MeshBasicMaterial({ color: c }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  lumiere(5, 2, 0, 2.9, 0, 0xfff4e6);
  lumiere(3, 2, -4.9, 1, 1, 0xffe8d0);
  lumiere(2, 3, 4.9, 1.2, -1, 0xd8c0a8);
  return s;
}

// =====================================================================
// Le Reformer, construit en formes simples. Unité : mètre. Axe X = longueur (barre de pieds à gauche).
function construireReformer(THREE, det) {
  const groupe = new THREE.Group();
  const seg = (n) => Math.max(3, Math.round(n * det));

  // Matériaux, une copie par partie pour pouvoir surligner une partie seule
  const bases = {
    bois: new THREE.MeshStandardMaterial({ color: 0xf3e6d8, roughness: 0.6, map: texturebois(THREE) }),
    sombre: new THREE.MeshStandardMaterial({ color: 0x2a211b, roughness: 0.75 }),
    cuir: new THREE.MeshStandardMaterial({ color: 0x5d6064, roughness: 0.7 }),
    couture: new THREE.MeshStandardMaterial({ color: 0x46494d, roughness: 0.7 }),
    metal: new THREE.MeshStandardMaterial({ color: 0xd4d6d9, metalness: 0.92, roughness: 0.32 }),
    ressort: new THREE.MeshStandardMaterial({ color: 0xc9ccd0, metalness: 0.95, roughness: 0.28 }),
    mousse: new THREE.MeshStandardMaterial({ color: 0x3a2e25, roughness: 0.9 }),
    corde: new THREE.MeshStandardMaterial({ color: 0xe8dcc8, roughness: 0.85 }),
    sangle: new THREE.MeshStandardMaterial({ color: 0x2e2a27, roughness: 0.6 }),
  };
  const copies = {};
  const parPartie = {};
  function mat(nom, partie) {
    if (!partie) return bases[nom];
    const cle = nom + '|' + partie;
    if (!copies[cle]) {
      copies[cle] = bases[nom].clone();
      (parPartie[partie] = parPartie[partie] || []).push(copies[cle]);
    }
    return copies[cle];
  }
  const ajouter = (parent, geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x || 0, y || 0, z || 0); parent.add(o); return o; };

  // ---- Cadre en bois ----
  const longueur = 2.42, demiL = longueur / 2;
  const planche = boiteArrondie(THREE, longueur, 0.17, 0.07, 0.022, seg(4));
  ajouter(groupe, planche, bases.bois, 0, 0.27, 0.345);
  ajouter(groupe, planche, bases.bois, 0, 0.27, -0.345);
  const bout = boiteArrondie(THREE, 0.07, 0.17, 0.76, 0.022, seg(4));
  ajouter(groupe, bout, bases.bois, -demiL + 0.035, 0.27, 0);
  ajouter(groupe, bout, bases.bois, demiL - 0.035, 0.27, 0);
  ajouter(groupe, new THREE.BoxGeometry(longueur - 0.1, 0.02, 0.62), bases.sombre, 0, 0.2, 0);
  // pieds
  const pied = new THREE.CylinderGeometry(0.03, 0.036, 0.19, seg(14));
  [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([a, b]) => ajouter(groupe, pied, bases.sombre, a * (demiL - 0.1), 0.095, b * 0.345));
  // rails en aluminium
  const rail = new THREE.BoxGeometry(longueur - 0.16, 0.022, 0.05);
  ajouter(groupe, rail, bases.metal, 0, 0.345, 0.255);
  ajouter(groupe, rail, bases.metal, 0, 0.345, -0.255);

  // ---- Barre à ressorts + ressorts ----
  const xBarre = -0.98, yRessort = 0.318;
  const barre = ajouter(groupe, new THREE.CylinderGeometry(0.014, 0.014, 0.6, seg(12)), mat('metal', 'ressorts'), xBarre, yRessort, 0);
  barre.rotation.x = Math.PI / 2;
  const supports = new THREE.BoxGeometry(0.05, 0.08, 0.03);
  ajouter(groupe, supports, bases.sombre, xBarre, yRessort - 0.03, 0.3);
  ajouter(groupe, supports, bases.sombre, xBarre, yRessort - 0.03, -0.3);
  const helice = geometrieRessort(THREE, det);
  const couleurs = [0xb5523b, 0xc9a227, 0x3f6e9e, 0x5e8c5a, 0xb5523b];
  const ressorts = [];
  couleurs.forEach((c, i) => {
    const z = (i - 2) * 0.1;
    const r = ajouter(groupe, helice, mat('ressort', 'ressorts'), xBarre + 0.035, yRessort, z);
    ressorts.push(r);
    // manchon de couleur au bout de chaque ressort (repère de force, comme sur beaucoup de Reformers)
    const teinte = new THREE.MeshStandardMaterial({ color: c, roughness: 0.5 });
    (parPartie.ressorts = parPartie.ressorts || []).push(teinte);
    const manchon = ajouter(groupe, new THREE.CylinderGeometry(0.02, 0.02, 0.05, seg(12)), teinte, xBarre + 0.012, yRessort, z);
    manchon.rotation.z = Math.PI / 2;
  });

  // ---- Chariot (bouge) ----
  const chariot = new THREE.Group();
  groupe.add(chariot);
  const longC = 0.9;
  ajouter(chariot, new THREE.BoxGeometry(longC, 0.05, 0.6), mat('sombre', 'chariot'), 0, 0.38, 0);
  const coussin = boiteArrondie(THREE, longC - 0.02, 0.075, 0.58, 0.032, seg(5));
  ajouter(chariot, coussin, mat('cuir', 'chariot'), 0, 0.44, 0);
  // couture décorative
  ajouter(chariot, new THREE.BoxGeometry(longC - 0.08, 0.004, 0.004), mat('couture', 'chariot'), 0, 0.479, 0.23);
  ajouter(chariot, new THREE.BoxGeometry(longC - 0.08, 0.004, 0.004), mat('couture', 'chariot'), 0, 0.479, -0.23);
  // cale-épaules
  const poteau = new THREE.BoxGeometry(0.04, 0.1, 0.05);
  const cale = boiteArrondie(THREE, 0.085, 0.15, 0.11, 0.035, seg(5));
  [0.13, -0.13].forEach((z) => {
    ajouter(chariot, poteau, mat('metal', 'chariot'), 0.3, 0.5, z);
    ajouter(chariot, cale, mat('cuir', 'chariot'), 0.3, 0.575, z);
  });
  // appui-tête
  const appui = ajouter(chariot, boiteArrondie(THREE, 0.2, 0.04, 0.34, 0.018, seg(4)), mat('cuir', 'chariot'), 0.535, 0.475, 0);
  appui.rotation.z = 0.22;
  ajouter(chariot, new THREE.BoxGeometry(0.12, 0.03, 0.26), mat('sombre', 'chariot'), 0.5, 0.425, 0);
  // taquets pour les cordes
  const taquet = new THREE.BoxGeometry(0.06, 0.03, 0.03);
  ajouter(chariot, taquet, mat('metal', 'sangles'), 0.4, 0.43, 0.315);
  ajouter(chariot, taquet, mat('metal', 'sangles'), 0.4, 0.43, -0.315);
  // crochet des ressorts sous le chariot
  const crochet = ajouter(chariot, new THREE.CylinderGeometry(0.01, 0.01, 0.52, seg(8)), mat('metal', 'ressorts'), -longC / 2 + 0.02, yRessort, 0);
  crochet.rotation.x = Math.PI / 2;

  // ---- Barre de pieds ----
  const chemin = new THREE.CurvePath();
  const pts = [
    new THREE.Vector3(-1.1, 0.3, -0.31), new THREE.Vector3(-0.99, 0.72, -0.31),
    new THREE.Vector3(-0.97, 0.79, -0.31), new THREE.Vector3(-0.97, 0.79, -0.25),
    new THREE.Vector3(-0.97, 0.79, 0.25), new THREE.Vector3(-0.97, 0.79, 0.31),
    new THREE.Vector3(-0.99, 0.72, 0.31), new THREE.Vector3(-1.1, 0.3, 0.31),
  ];
  chemin.add(new THREE.LineCurve3(pts[0], pts[1]));
  chemin.add(new THREE.QuadraticBezierCurve3(pts[1], new THREE.Vector3(-0.965, 0.8, -0.31), pts[3]));
  chemin.add(new THREE.LineCurve3(pts[3], pts[4]));
  chemin.add(new THREE.QuadraticBezierCurve3(pts[4], new THREE.Vector3(-0.965, 0.8, 0.31), pts[6]));
  chemin.add(new THREE.LineCurve3(pts[6], pts[7]));
  ajouter(groupe, new THREE.TubeGeometry(chemin, seg(90), 0.016, seg(10), false), mat('metal', 'barre'));
  const mousse = ajouter(groupe, new THREE.CylinderGeometry(0.034, 0.034, 0.46, seg(18)), mat('mousse', 'barre'), -0.97, 0.79, 0);
  mousse.rotation.x = Math.PI / 2;
  const socle = new THREE.BoxGeometry(0.09, 0.06, 0.05);
  ajouter(groupe, socle, mat('sombre', 'barre'), -1.1, 0.3, 0.31);
  ajouter(groupe, socle, mat('sombre', 'barre'), -1.1, 0.3, -0.31);

  // ---- Montants, poulies, cordes, sangles ----
  const xMontant = demiL - 0.02, zM = 0.4, hautPoulie = 0.93;
  const montant = new THREE.CylinderGeometry(0.018, 0.018, 0.62, seg(12));
  const poulie = new THREE.TorusGeometry(0.035, 0.011, seg(8), seg(20));
  const axePoulie = new THREE.CylinderGeometry(0.012, 0.012, 0.03, seg(10));
  const poignee = new THREE.TorusGeometry(0.06, 0.014, seg(8), seg(24));
  const cordesFixes = new THREE.CylinderGeometry(0.0055, 0.0055, 1, seg(6));
  const cordes = [];
  [zM, -zM].forEach((z) => {
    ajouter(groupe, montant, mat('metal', 'sangles'), xMontant, 0.64, z);
    ajouter(groupe, new THREE.BoxGeometry(0.08, 0.05, 0.06), mat('sombre', 'sangles'), xMontant, 0.35, z * 0.92);
    const p = ajouter(groupe, poulie, mat('metal', 'sangles'), xMontant - 0.02, hautPoulie, z);
    p.rotation.y = 0;
    const a = ajouter(groupe, axePoulie, mat('sombre', 'sangles'), xMontant - 0.02, hautPoulie, z);
    a.rotation.x = Math.PI / 2;
    // corde mobile : du taquet du chariot jusqu'à la poulie
    const c = ajouter(groupe, cordesFixes, mat('corde', 'sangles'));
    cordes.push({ mesh: c, z: Math.sign(z) * 0.315, haut: new THREE.Vector3(xMontant - 0.05, hautPoulie + 0.02, z) });
    // brin qui retombe de l'autre côté de la poulie, avec la sangle
    const bas = new THREE.Vector3(xMontant + 0.03, 0.66, z);
    const brin = ajouter(groupe, cordesFixes, mat('corde', 'sangles'));
    etirer(THREE, brin, new THREE.Vector3(xMontant + 0.015, hautPoulie, z), bas);
    const g = ajouter(groupe, poignee, mat('sangle', 'sangles'), bas.x, bas.y - 0.06, z);
    g.scale.set(0.8, 1.15, 1);
    g.rotation.y = Math.PI / 2;
  });

  // ---- Ombre douce au sol ----
  const ombre = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.5), new THREE.MeshBasicMaterial({ map: textureOmbre(THREE), transparent: true, depthWrite: false }));
  ombre.rotation.x = -Math.PI / 2; ombre.position.y = 0.001;
  groupe.add(ombre);

  // ---- Mouvement ----
  const xRepos = -0.26, courseMax = 0.46;
  let xC = xRepos;
  const depart = new THREE.Vector3();
  function poserChariot(f) {
    xC = xRepos + f * courseMax;
    chariot.position.x = xC - 0; // le groupe chariot est centré en 0
    const accroche = xC - longC / 2 + 0.02;
    const lr = accroche - (xBarre + 0.035);
    ressorts.forEach((r) => { r.scale.x = lr; });
    cordes.forEach((c) => { depart.set(xC + 0.4 + 0.03, 0.43, c.z); etirer(THREE, c.mesh, depart, c.haut); });
  }
  poserChariot(0);

  function surligner(nom, f) {
    Object.keys(parPartie).forEach((p) => {
      const on = p === nom;
      parPartie[p].forEach((m) => {
        if (!m.emissive) return;
        m.emissive.setHex(0xc8915c);
        m.emissiveIntensity = on ? 0.12 + f * 0.28 : 0;
      });
    });
  }

  const ancres = {
    chariot: (v) => v.set(xC + 0.02, 0.5, 0.0),
    ressorts: (v) => v.set((xBarre + xC - longC / 2) / 2, yRessort + 0.02, 0.22),
    barre: (v) => v.set(-0.97, 0.83, 0.0),
    sangles: (v) => v.set(xMontant - 0.02, hautPoulie + 0.05, zM),
  };

  groupe.position.x = 0.0;
  return { groupe, poserChariot, surligner, ancres };
}

// Un cylindre de longueur 1 placé entre deux points
function etirer(THREE, mesh, a, b) {
  const d = b.clone().sub(a);
  const l = d.length();
  mesh.position.copy(a).addScaledVector(d, 0.5);
  mesh.scale.set(1, l, 1);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
}

// Boîte aux arêtes arrondies (extrusion d'un rectangle arrondi), centrée
function boiteArrondie(THREE, l, h, p, r, courbes) {
  const forme = new THREE.Shape();
  const x = -l / 2 + r, y = -h / 2 + r, w = l - 2 * r, hh = h - 2 * r;
  forme.moveTo(x, y - r);
  forme.lineTo(x + w, y - r);
  forme.quadraticCurveTo(x + w + r, y - r, x + w + r, y);
  forme.lineTo(x + w + r, y + hh);
  forme.quadraticCurveTo(x + w + r, y + hh + r, x + w, y + hh + r);
  forme.lineTo(x, y + hh + r);
  forme.quadraticCurveTo(x - r, y + hh + r, x - r, y + hh);
  forme.lineTo(x - r, y);
  forme.quadraticCurveTo(x - r, y - r, x, y - r);
  const prof = Math.max(p - 2 * r, 0.001);
  const g = new THREE.ExtrudeGeometry(forme, { depth: prof, bevelEnabled: true, bevelThickness: r, bevelSize: r * 0.98, bevelSegments: courbes, curveSegments: courbes });
  g.translate(0, 0, -prof / 2);
  // la forme a été tracée avec r de marge : on rétrécit pour garder les dimensions demandées
  g.computeBoundingBox();
  const bb = g.boundingBox;
  g.scale(l / (bb.max.x - bb.min.x), h / (bb.max.y - bb.min.y), p / (bb.max.z - bb.min.z));
  g.computeVertexNormals();
  return g;
}

// Ressort hélicoïdal de longueur 1 le long de X (on l'étire avec scale.x)
function geometrieRessort(THREE, det) {
  const spires = 16, rayon = 0.016;
  class Helice extends THREE.Curve {
    getPoint(t, cible = new THREE.Vector3()) {
      const a = t * spires * Math.PI * 2;
      return cible.set(t, Math.sin(a) * rayon, Math.cos(a) * rayon);
    }
  }
  return new THREE.TubeGeometry(new Helice(), Math.round(spires * 12 * det), 0.0034, det < 1 ? 4 : 6, false);
}

// Veinage du bois dessiné dans un petit canevas
function texturebois(THREE) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 64;
  const x = c.getContext('2d');
  x.fillStyle = '#dcc4a2'; x.fillRect(0, 0, 512, 64);
  let graine = 7;
  const alea = () => { graine = (graine * 16807) % 2147483647; return graine / 2147483647; };
  for (let i = 0; i < 70; i++) {
    const y = alea() * 64, ep = 0.6 + alea() * 1.8;
    x.strokeStyle = `rgba(${150 + alea() * 30},${118 + alea() * 20},${84 + alea() * 12},${0.10 + alea() * 0.18})`;
    x.lineWidth = ep;
    x.beginPath(); x.moveTo(0, y);
    for (let s = 0; s <= 512; s += 32) x.lineTo(s, y + Math.sin(s / 60 + i) * (1 + alea() * 2));
    x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1, 1);
  return t;
}

function textureOmbre(THREE) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(128, 64, 4, 128, 64, 124);
  g.addColorStop(0, 'rgba(10,6,4,0.55)');
  g.addColorStop(0.55, 'rgba(10,6,4,0.25)');
  g.addColorStop(1, 'rgba(10,6,4,0)');
  x.fillStyle = g; x.fillRect(0, 0, 256, 128);
  return new THREE.CanvasTexture(c);
}
