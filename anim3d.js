// Animations 3D de Corpus Clinic (sans bibliothèque externe)
(function () {
  var calme = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.documentElement.classList.add('anim3d');

  // 1. Titre CORPUS : chaque lettre reçoit son rang pour le retournement en cascade
  var lettres = document.querySelectorAll('.titre-corpus b');
  for (var i = 0; i < lettres.length; i++) {
    var b = lettres[i];
    b.style.setProperty('--i', i);
    // la lettre et la suite du mot restent collées sur la même ligne
    var suite = b.nextSibling;
    if (suite && suite.nodeType === 3) {
      var texte = suite.nodeValue, coupe = texte.search(/\s/);
      var fin = coupe === -1 ? texte : texte.slice(0, coupe);
      var mot = document.createElement('span');
      mot.style.whiteSpace = 'nowrap';
      b.parentNode.insertBefore(mot, b);
      mot.appendChild(b);
      mot.appendChild(document.createTextNode(fin));
      suite.nodeValue = coupe === -1 ? '' : texte.slice(coupe);
    }
  }

  // 2. Le logo en pièce 3D dans l'accueil
  var accueil = document.querySelector('.ouverture');
  var logo = document.querySelector('.marque .logo');
  if (accueil && logo) {
    var piece = document.createElement('div');
    piece.className = 'piece3d';
    piece.setAttribute('aria-hidden', 'true');
    var tranches = '';
    for (var t = -8; t <= 8; t += 1) tranches += '<span class="piece3d__tranche" style="transform: translateZ(' + t + 'px)"></span>';
    var src = window.LOGO_FONCE || logo.getAttribute('src').replace('logo-clair', 'logo-fonce');
    piece.innerHTML = '<div class="piece3d__corps">' + tranches +
      '<span class="piece3d__face piece3d__face--avant"><img src="' + src + '" alt=""></span>' +
      '<span class="piece3d__face piece3d__face--arriere"><img src="' + src + '" alt=""></span>' +
      '</div><span class="piece3d__ombre"></span>';
    accueil.appendChild(piece);
  }

  // 3. Cartes de soins qui s'inclinent sous la souris ou le doigt
  var tuiles = document.querySelector('.selection .tuiles');
  if (tuiles) {
    tuiles.classList.add('cartes3d');
    Array.prototype.forEach.call(tuiles.querySelectorAll('article'), function (carte) {
      var img = carte.querySelector('img');
      if (img && !img.parentNode.classList.contains('cadre3d')) {
        var cadre = document.createElement('div');
        cadre.className = 'cadre3d';
        img.parentNode.insertBefore(cadre, img);
        cadre.appendChild(img);
        var reflet = document.createElement('span');
        reflet.className = 'reflet3d';
        cadre.appendChild(reflet);
      }
      if (calme) return;
      function incliner(e) {
        var r = carte.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        x = Math.min(1, Math.max(0, x)); y = Math.min(1, Math.max(0, y));
        carte.classList.add('en-mouvement');
        carte.style.transform = 'rotateY(' + ((x - 0.5) * 14).toFixed(2) + 'deg) rotateX(' + ((0.5 - y) * 12).toFixed(2) + 'deg)';
        carte.style.setProperty('--rx', (x * 100).toFixed(1) + '%');
        carte.style.setProperty('--ry', (y * 100).toFixed(1) + '%');
      }
      function relacher() {
        carte.classList.remove('en-mouvement');
        carte.style.transform = '';
      }
      carte.addEventListener('pointermove', incliner);
      carte.addEventListener('pointerleave', relacher);
      carte.addEventListener('pointerup', function (e) { if (e.pointerType !== 'mouse') relacher(); });
      carte.addEventListener('pointercancel', relacher);
    });
  }

})();

// 5. Fond vivant en WebGL (shader maison, aucune bibliothèque)
(function () {
  var calme = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  var FS = [
    'precision mediump float;uniform vec2 r;uniform float t;uniform vec2 m;',
    'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
    'float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);',
    'return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}',
    'float fb(vec2 p){float v=0.,a=.5;for(int k=0;k<5;k++){v+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}',
    'void main(){vec2 uv=gl_FragCoord.xy/r.xy;vec2 p=uv*vec2(r.x/r.y,1.)*1.6;',
    'float s=t*.06;vec2 q=vec2(fb(p+s),fb(p+vec2(5.2,1.3)-s));',
    'vec2 w=vec2(fb(p+3.*q+vec2(1.7,9.2)+s*1.5+m*.4),fb(p+3.*q+vec2(8.3,2.8)-s));',
    'float f=fb(p+3.5*w);',
    'vec3 encre=vec3(.165,.129,.106),brun=vec3(.36,.24,.16),caramel=vec3(.54,.33,.13),sable=vec3(.92,.86,.79);',
    'vec3 c=mix(encre,brun,smoothstep(.2,.6,f));c=mix(c,caramel,smoothstep(.45,.8,length(q)*f));',
    'c=mix(c,sable,pow(smoothstep(.55,.95,f*w.x+.15),2.)*.85);',
    'float soie=pow(abs(sin((f+w.y)*9.)),18.)*.18;c+=soie*vec3(1.,.85,.7);',
    'gl_FragColor=vec4(c,1.);}'
  ].join('');

  function soie(hote) {
    var c = document.createElement('canvas');
    c.className = 'fond-soie';
    c.setAttribute('aria-hidden', 'true');
    hote.insertBefore(c, hote.firstChild.nextSibling);
    var gl = c.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
    if (!gl) return; // le dégradé CSS reste en place
    function sh(type, src) { var o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); return o; }
    var pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var lp = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(lp); gl.vertexAttribPointer(lp, 2, gl.FLOAT, false, 0, 0);
    var ur = gl.getUniformLocation(pr, 'r'), ut = gl.getUniformLocation(pr, 't'), um = gl.getUniformLocation(pr, 'm');
    var mx = 0, my = 0, tx = 0, ty = 0, visible = false, debut = performance.now(), boucle = 0;
    hote.addEventListener('pointermove', function (e) {
      var b = hote.getBoundingClientRect(); tx = (e.clientX - b.left) / b.width - .5; ty = (e.clientY - b.top) / b.height - .5;
    });
    function taille() {
      var d = Math.min(window.devicePixelRatio || 1, 1.5) * 0.6; // rendu allégé : la soie est floue par nature
      var w = Math.max(2, Math.round(c.clientWidth * d)), h = Math.max(2, Math.round(c.clientHeight * d));
      if (c.width !== w || c.height !== h) { c.width = w; c.height = h; gl.viewport(0, 0, w, h); }
    }
    function dessin(now) {
      taille();
      mx += (tx - mx) * .04; my += (ty - my) * .04;
      gl.uniform2f(ur, c.width, c.height); gl.uniform1f(ut, calme ? 8 : (now - debut) / 1000); gl.uniform2f(um, mx, -my);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      boucle = visible && !calme && !document.hidden ? requestAnimationFrame(dessin) : 0;
    }
    new IntersectionObserver(function (es) {
      visible = es[0].isIntersecting;
      if (visible && !boucle) boucle = requestAnimationFrame(dessin);
    }).observe(hote);
    document.addEventListener('visibilitychange', function () { if (!document.hidden && visible && !boucle) boucle = requestAnimationFrame(dessin); });
    requestAnimationFrame(dessin);
  }
  var accueil = document.querySelector('.ouverture'); // l'accueil a la vidéo : pas de soie par-dessus


  // 6. Les sections arrivent en profondeur au défilement
  if (!calme && 'IntersectionObserver' in window) {
    var blocs = document.querySelectorAll('main > section, .pied');
    var obs = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('vu'); e.target.classList.remove('attend'); obs.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    Array.prototype.forEach.call(blocs, function (b) {
      var r = b.getBoundingClientRect();
      if (r.top < window.innerHeight * 0.9) return; // déjà à l'écran : rien à cacher
      b.classList.add('prof3d', 'attend'); obs.observe(b);
    });
  }

  // 7. Les cartes Onda et Wonder s'inclinent sous la souris ou le doigt
  var app = document.querySelector('.appareils');
  if (app && !calme) {
    app.classList.add('cartes3d'); app.style.perspective = '1200px';
    Array.prototype.forEach.call(app.querySelectorAll('.appareil'), function (carte) {
      carte.addEventListener('pointermove', function (e) {
        var r = carte.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        carte.classList.add('en-mouvement');
        carte.style.transform = 'rotateY(' + ((x - .5) * 10).toFixed(2) + 'deg) rotateX(' + ((.5 - y) * 8).toFixed(2) + 'deg)';
      });
      function lacher() { carte.classList.remove('en-mouvement'); carte.style.transform = ''; }
      carte.addEventListener('pointerleave', lacher); carte.addEventListener('pointercancel', lacher);
    });
  }

  // 8. Accueil : le texte et la pièce bougent en profondeur avec la souris
  var bas = document.querySelector('.ouverture-bas'), piece = document.querySelector('.piece3d');
  if (accueil && bas && !calme && window.matchMedia('(pointer: fine)').matches) {
    accueil.addEventListener('pointermove', function (e) {
      var b = accueil.getBoundingClientRect(), x = (e.clientX - b.left) / b.width - .5, y = (e.clientY - b.top) / b.height - .5;
      if (piece) piece.style.transform = 'translate3d(' + (x * -24).toFixed(1) + 'px,' + (y * -18).toFixed(1) + 'px,0)';
    });
    accueil.addEventListener('pointerleave', function () { if (piece) piece.style.transform = ''; });
  }
})();

// 9. La vidéo : en pause si l'appareil demande moins d'animations, et seulement quand on la voit
(function () {
  var v = document.querySelector('.fond-video');
  if (!v) return;
  var calme = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (calme) { v.removeAttribute('autoplay'); v.pause(); return; }
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) {
    if (es[0].isIntersecting) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } else v.pause();
  }).observe(v);
})();

// 10. Ordinateur : la vidéo entière et nette au centre (4K), une copie floutée remplit le fond.
//     Ainsi l'image principale n'est jamais étirée. Le téléphone garde la vidéo en plein écran.
(function () {
  var fond = document.querySelector('.fond-video');
  if (!fond || window.innerWidth < 861) return;
  var s = fond.querySelector('source');
  if (!s || /^data:/.test(s.getAttribute('src'))) return; // l'aperçu en un seul fichier reste simple
  var c = navigator.connection || {};
  var lente = c.saveData || /2g|3g/.test(c.effectiveType || '');
  fond.classList.add('fond-flou');
  fond.removeAttribute('aria-label'); fond.setAttribute('aria-hidden', 'true');
  var nette = document.createElement('video');
  nette.className = 'video-nette';
  nette.muted = true; nette.loop = true; nette.playsInline = true; nette.autoplay = true;
  nette.setAttribute('muted', ''); nette.setAttribute('playsinline', '');
  nette.setAttribute('aria-label', "Visite de Corpus Clinic : l'accueil et le studio de Pilates");
  nette.poster = fond.getAttribute('poster') || '';
  // 1080p suffit (affichée au plus ~850 px de haut) ; même fichier que le fond, donc un seul téléchargement
  nette.src = lente ? 'corpus-video-720.mp4' : 'corpus-video.mp4';
  fond.parentNode.insertBefore(nette, fond.nextSibling);
  // les deux vidéos restent à la même seconde
  function caler() { if (Math.abs(fond.currentTime - nette.currentTime) > 0.25) fond.currentTime = nette.currentTime; }
  nette.addEventListener('playing', caler); nette.addEventListener('seeked', caler);
  setInterval(function () { if (!nette.paused) caler(); }, 3000);
  var calme = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (calme) { nette.removeAttribute('autoplay'); nette.autoplay = false; return; }
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) {
    var vu = es[0].isIntersecting;
    [nette, fond].forEach(function (v) { if (vu) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } else v.pause(); });
  }).observe(nette);
})();


// 12. Le texte d'introduction apparaît mot à mot quand on arrive dessus
(function () {
  var bloc = document.querySelector('.intro-clinique'), p = bloc && bloc.querySelector('.intro-grand');
  if (!p || !('IntersectionObserver' in window)) return;
  var n = 0;
  (function couper(el) {
    Array.prototype.slice.call(el.childNodes).forEach(function (nd) {
      if (nd.nodeType === 3) {
        var frag = document.createDocumentFragment();
        nd.nodeValue.split(/(\s+)/).forEach(function (m) {
          if (!m) return;
          if (/^\s+$/.test(m)) { frag.appendChild(document.createTextNode(m)); return; }
          var s = document.createElement('span'); s.className = 'mot'; s.style.setProperty('--n', n++); s.textContent = m; frag.appendChild(s);
        });
        nd.parentNode.replaceChild(frag, nd);
      } else if (nd.nodeType === 1) couper(nd);
    });
  })(p);
  var o = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { bloc.classList.add('vu'); o.disconnect(); } }, { threshold: 0.3 });
  o.observe(bloc);
})();
