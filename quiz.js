// Quel soin pour moi ? Petit questionnaire qui oriente vers un soin du site
// et préremplit le formulaire de rendez-vous. Rien n'est envoyé : tout reste dans le navigateur.
// Les noms, textes et prix viennent mot pour mot de index.html et arabe.html.
// Si un prix change sur le site, il faut le changer aussi ici (objet SOINS ci-dessous).
(function () {
  'use strict';

  var TEL = '+21692595716', TEL_LISIBLE = '+216 92 595 716';

  // ---------- Textes de l'interface ----------
  var UI = {
    fr: {
      etape: 'Étape {n} sur {t}', retour: 'Retour', continuer: 'Continuer', recommencer: 'Refaire le test',
      suggestion: 'Notre suggestion', combiner: 'À combiner, si vous le souhaitez', reponses: 'Vos réponses',
      reserver: 'Réserver ce soin', demander: 'Demander un rendez-vous', pistes: "Autres pistes, à voir avec l'équipe", reserverCourt: 'Choisir ce soin', detail: 'Voir le détail', appeler: 'Ou appelez le ',
      tarifs: 'Tarifs', sansPrix: "Le prix n'est pas affiché sur le site : demandez-le lors de l'appel de confirmation.",
      zonesChoisies: 'Vos zones', note: "Cette suggestion est indicative et ne remplace pas l'avis de l'équipe. Prix en dinars tunisiens, à confirmer lors de la prise de rendez-vous.",
      precaution: "Ces soins ne conviennent pas à tout le monde, par exemple si vous êtes enceinte ou si vous portez un pacemaker ou un implant en métal. Nous faisons le point avec vous avant la première séance.",
      prerempli: 'Soin choisi dans le formulaire : {s}. Il reste votre nom, votre téléphone, le jour et l\'heure.',
      seance: 'Séance {n}', choixMultiple: 'Plusieurs choix possibles.', aucuneZone: 'Pas de zone précise'
    },
    ar: {
      etape: 'الخطوة {n} من {t}', retour: 'رجوع', continuer: 'متابعة', recommencer: 'أعد الاختبار',
      suggestion: 'اقتراحنا', combiner: 'يمكن الجمع معه، إن رغبت', reponses: 'إجاباتك',
      reserver: 'احجز هذا العلاج', demander: 'اطلب موعدًا', pistes: 'خيارات أخرى، نناقشها مع الفريق', reserverCourt: 'اختر هذا العلاج', detail: 'اعرف المزيد', appeler: 'أو اتصل بنا على ',
      tarifs: 'الأسعار', sansPrix: 'السعر غير معروض في الموقع: اسأل عنه خلال مكالمة التأكيد.',
      zonesChoisies: 'المناطق التي اخترتها', note: 'هذا الاقتراح للإرشاد فقط ولا يعوّض رأي الفريق. الأسعار بالدينار التونسي، ويتم تأكيدها عند حجز الموعد.',
      precaution: 'هذه العلاجات لا تناسب الجميع، مثلًا في حالة الحمل أو عند حمل جهاز تنظيم ضربات القلب أو زرعة معدنية. نقيّم حالتك معك قبل الحصة الأولى.',
      prerempli: 'تمّ اختيار العلاج في الاستمارة: {s}. بقي اسمك ورقم هاتفك واليوم والساعة.',
      seance: 'الحصة {n}', choixMultiple: 'يمكنك اختيار أكثر من منطقة.', aucuneZone: 'لا منطقة محددة'
    }
  };

  // ---------- Questions ----------
  var QUESTIONS = {
    objectif: {
      fr: { titre: 'Quel est votre objectif principal ?', choix: [
        ['zone', 'Affiner une zone précise', 'Graisse, cellulite, peau relâchée'],
        ['ferme', 'Raffermir mon corps', 'Des muscles plus fermes'],
        ['poids', 'Perdre du poids', 'Mincir avec un suivi'],
        ['bouger', 'Bouger et me tenir plus droit(e)', 'Muscles profonds, posture, souplesse'],
        ['detente', 'Me détendre', 'Stress, jambes lourdes, muscles tendus']] },
      ar: { titre: 'ما هو هدفك الأساسي؟', choix: [
        ['zone', 'تنحيف منطقة محددة', 'الدهون، السيلوليت، ترهّل الجلد'],
        ['ferme', 'شدّ الجسم', 'عضلات أكثر تماسكًا'],
        ['poids', 'إنقاص الوزن', 'التنحيف مع متابعة'],
        ['bouger', 'الحركة وتحسين وضعية القامة', 'العضلات العميقة، وضعية القامة، المرونة'],
        ['detente', 'الاسترخاء', 'التوتر، ثقل الساقين، العضلات المشدودة']] }
    },
    zones: {
      multiple: true,
      fr: { titre: 'Quelles zones aimeriez-vous travailler ?', choix: [
        ['ventre', 'Ventre'], ['poignees', "Poignées d'amour"], ['culotte', 'Culotte de cheval'],
        ['cuisses', 'Cuisses'], ['fesses', 'Fesses'], ['bras', 'Bras']] },
      ar: { titre: 'ما هي المناطق التي تريد العمل عليها؟', choix: [
        ['ventre', 'البطن'], ['poignees', 'جانبا الخصر'], ['culotte', 'أعلى الفخذين'],
        ['cuisses', 'الفخذان'], ['fesses', 'الأرداف'], ['bras', 'الذراعان']] }
    },
    massage: {
      fr: { titre: 'Qu\'est-ce qui vous ferait le plus de bien ?', choix: [
        ['relaxant', 'Me relaxer', "Massage doux à l'huile"],
        ['drainage', 'Alléger mes jambes', "Jambes lourdes, rétention d'eau"],
        ['sportif', 'Soulager mes muscles', 'Massage appuyé'],
        ['pierres', 'Une chaleur douce', 'Sur le dos et les jambes']] },
      ar: { titre: 'ما الذي سيريحك أكثر؟', choix: [
        ['relaxant', 'الاسترخاء', 'مساج لطيف بالزيت'],
        ['drainage', 'تخفيف ثقل الساقين', 'ثقل الساقين واحتباس الماء'],
        ['sportif', 'إراحة العضلات', 'مساج عميق'],
        ['pierres', 'حرارة لطيفة', 'على الظهر والساقين']] }
    },
    rythme: {
      fr: { titre: 'Comment préférez-vous avancer ?', choix: [
        ['allonge', "Allongé(e), l'appareil travaille", 'Onda, Wonder'],
        ['groupe', 'En bougeant, en petit groupe', 'Pilates sur tapis ou Reformer'],
        ['prive', 'En bougeant, seul(e) avec un coach', 'Coaching privé'],
        ['mix', 'Un peu des deux', '']] },
      ar: { titre: 'كيف تفضّل أن تتقدّم؟', choix: [
        ['allonge', 'مستلقيًا، والجهاز يعمل', 'Onda، Wonder'],
        ['groupe', 'بالحركة، ضمن مجموعة صغيرة', 'بيلاتس على البساط أو الريفورمر'],
        ['prive', 'بالحركة، بمفردك مع مدرّبك', 'التدريب الخاص'],
        ['mix', 'القليل من الاثنين', '']] }
    },
    nutrition: {
      fr: { titre: 'Aimeriez-vous être suivi(e) pour votre alimentation ?', aide: 'Par la Dr Samia Maaref, médecin nutritionniste.', choix: [
        ['oui', "Oui, ça m'intéresse"], ['plus_tard', 'Peut-être plus tard'], ['non', 'Non merci']] },
      ar: { titre: 'هل تريد متابعة لتغذيتك؟', aide: 'مع الدكتورة سامية معارف، طبيبة مختصة في التغذية.', choix: [
        ['oui', 'نعم، يهمّني ذلك'], ['plus_tard', 'ربما لاحقًا'], ['non', 'لا، شكرًا']] }
    },
    securite: {
      fr: { titre: 'Une de ces situations vous concerne-t-elle ?', aide: 'Grossesse, pacemaker, implant en métal. Onda et Wonder ne conviennent pas à tout le monde.', choix: [
        ['non', 'Non'], ['oui', 'Oui'], ['nsp', 'Je ne sais pas']] },
      ar: { titre: 'هل تنطبق عليك إحدى هذه الحالات؟', aide: 'الحمل، جهاز تنظيم ضربات القلب، زرعة معدنية. لا يناسب Onda و Wonder الجميع.', choix: [
        ['non', 'لا'], ['oui', 'نعم'], ['nsp', 'لا أعرف']] }
    }
  };

  // ---------- Soins (textes et prix repris du site) ----------
  // soin = valeur exacte d'une <option> du formulaire #rdv-soin (identique en français et en arabe).
  var SOINS = {
    onda: { soin: 'Onda', lien: '#onda', machine: true, cure: 4,
      fr: { nom: 'Onda', tag: 'Graisse · cellulite · peau relâchée',
        texte: "Onda chauffe la graisse sous la peau grâce à des ondes, pendant que la peau reste au frais. Il n'y a ni piqûre ni anesthésie : vous sentez seulement de la chaleur.",
        reperes: [['Durée', '≈ 15 min par zone'], ['En général', '4 séances espacées'], ['Après le soin', 'Journée normale']],
        cureTexte: 'Forfait 4 séances, 1 zone',
        prix: [['Séance, 1 zone', 'dès 250 DT'], ['Forfait 4 séances, 1 zone', '880 DT', '220 DT la séance', true], ['Zone supplémentaire', '−30 %', 'dans la même séance']] },
      ar: { nom: 'Onda', tag: 'الدهون · السيلوليت · ترهّل الجلد',
        texte: 'يسخّن Onda الدهون تحت الجلد بواسطة موجات، بينما يبقى سطح الجلد باردًا. لا حقن ولا تخدير: تشعر فقط بالحرارة.',
        reperes: [['المدة', '≈ 15 دقيقة لكل منطقة'], ['عادةً', '4 حصص متباعدة'], ['بعد العلاج', 'يوم عادي']],
        cureTexte: 'باقة 4 حصص، منطقة واحدة',
        prix: [['حصة، منطقة واحدة', 'ابتداءً من 250 د.ت'], ['باقة 4 حصص، منطقة واحدة', '880 د.ت', '220 د.ت للحصة', true], ['منطقة إضافية', 'تخفيض 30%', 'في الحصة نفسها']] } },
    wonder: { soin: 'Wonder', lien: '#wonder', machine: true, cure: 8,
      fr: { nom: 'Wonder', tag: 'Des muscles plus fermes',
        texte: 'Wonder fait travailler vos muscles à votre place : ils se contractent des milliers de fois pendant que vous restez allongé(e). Il est utile si vous voulez un corps plus ferme, ou vous muscler pendant une perte de poids.',
        reperes: [['Durée', '25 min'], ['En général', '1 à 2 par semaine'], ['Après le soin', 'Journée normale']],
        zonesSite: ['Travaillés dans la même séance', ['Ventre', 'Fessiers', 'Cuisses', 'Bras']],
        cureTexte: 'Cure 8 séances, 1 à 2 par semaine',
        prix: [["Séance à l'unité", '120 DT'], ['Cure 8 séances', '840 DT', '105 DT la séance', true]] },
      ar: { nom: 'Wonder', tag: 'عضلات أكثر تماسكًا',
        texte: 'يشغّل Wonder عضلاتك بدلًا منك: تنقبض آلاف المرات وأنت مستلقٍ. يفيدك إذا كنت تريد جسمًا أكثر تماسكًا، أو تقوية عضلاتك أثناء إنقاص الوزن.',
        reperes: [['المدة', '25 دقيقة'], ['عادةً', 'حصة أو حصتان أسبوعيًا'], ['بعد العلاج', 'يوم عادي']],
        zonesSite: ['تعمل في الحصة نفسها', ['البطن', 'الأرداف', 'الفخذان', 'الذراعان']],
        cureTexte: 'برنامج 8 حصص، حصة أو حصتان أسبوعيًا',
        prix: [['الحصة الواحدة', '120 د.ت'], ['برنامج 8 حصص', '840 د.ت', '105 د.ت للحصة', true]] } },
    pilates: { soin: 'Pilates en groupe', lien: '#pilates',
      fr: { nom: 'Pilates en groupe', tag: 'Tapis · Reformer · petit groupe',
        texte: "Des cours sur tapis ou sur Reformer pour muscler le corps en profondeur, se tenir plus droit et gagner en souplesse. Chaque cours s'adapte au niveau du groupe.",
        prix: [["Séance à l'unité", '40 à 55 DT', 'selon le cours'], ['Pack 8 séances', '290 DT', 'environ 36 DT la séance'], ['Pack 12 séances', '390 DT', 'environ 33 DT la séance', true]] },
      ar: { nom: 'البيلاتس الجماعي', tag: 'بساط · ريفورمر · مجموعة صغيرة',
        texte: 'حصص على البساط أو على جهاز الريفورمر لتقوية الجسم في العمق، وتحسين وضعية القامة، واكتساب المرونة. تتكيّف كل حصة مع مستوى المجموعة.',
        prix: [['الحصة الواحدة', 'من 40 إلى 55 د.ت', 'حسب الحصة'], ['باقة 8 حصص', '290 د.ت', 'حوالي 36 د.ت للحصة'], ['باقة 12 حصة', '390 د.ت', 'حوالي 33 د.ت للحصة', true]] } },
    coaching: { soin: 'Pilates en séance privée', lien: '#coaching',
      fr: { nom: 'Coaching privé', tag: '1 coach · 1 personne',
        texte: 'Une séance rien que pour vous : votre coach choisit les exercices selon votre corps, votre niveau et votre objectif, et vous corrige à chaque mouvement.',
        prix: [["Séance à l'unité", '65 à 90 DT'], ['Pack 10 séances', '700 à 800 DT', '70 à 80 DT la séance']] },
      ar: { nom: 'التدريب الخاص', tag: 'مدرّب واحد · شخص واحد',
        texte: 'حصة لك وحدك: يختار مدرّبك التمارين حسب جسمك ومستواك وهدفك، ويصحّح لك كل حركة.',
        prix: [['الحصة الواحدة', 'من 65 إلى 90 د.ت'], ['باقة 10 حصص', 'من 700 إلى 800 د.ت', 'من 70 إلى 80 د.ت للحصة']] } },
    nutrition: { soin: 'Nutrition', lien: '#medecin',
      fr: { nom: 'Nutrition', tag: 'Avec la Dr Samia Maaref, médecin nutritionniste',
        texte: 'Lors de votre première consultation, la Dr Samia Maaref fait le point avec vous sur votre santé et vos habitudes alimentaires. Ensemble, vous préparez un programme adapté à votre quotidien.' },
      ar: { nom: 'التغذية', tag: 'مع الدكتورة سامية معارف، طبيبة مختصة في التغذية',
        texte: 'خلال استشارتك الأولى، تراجع معك الدكتورة سامية معارف حالتك الصحية وعاداتك الغذائية، وتُعدّان معًا برنامجًا يناسب حياتك اليومية.' } },
    amincissement: { soin: 'Amincissement', lien: '#soins',
      fr: { nom: 'Amincissement', tag: 'Un programme pour mincir',
        texte: 'Un programme pour mincir, adapté à votre corps et à votre emploi du temps, avec un suivi à chaque séance.' },
      ar: { nom: 'التنحيف', tag: 'برنامج لإنقاص الوزن',
        texte: 'برنامج لإنقاص الوزن، مكيّف حسب جسمك ووقتك، مع متابعة في كل حصة.' } },
    massage: { soin: 'Massage', lien: '#tarifs',
      fr: { nom: 'Massage', tag: 'Séance de 60 minutes',
        texte: 'Relaxant, sportif, drainage lymphatique ou pierres chaudes.',
        prix: [['Relaxant', '80 DT', "massage doux à l'huile, pour se détendre", 'relaxant'], ['Drainage lymphatique', '90 DT', "jambes lourdes, rétention d'eau", 'drainage'],
          ['Sportif', '100 DT', 'massage appuyé, pour soulager les muscles', 'sportif'], ['Pierres chaudes', '120 DT', 'chaleur douce sur le dos et les jambes', 'pierres']] },
      ar: { nom: 'المساج', tag: 'حصة مدتها 60 دقيقة',
        texte: 'الاسترخائي، الرياضي، التصريف اللمفاوي أو الأحجار الساخنة.',
        prix: [['الاسترخائي', '80 د.ت', 'مساج لطيف بالزيت، للاسترخاء', 'relaxant'], ['التصريف اللمفاوي', '90 د.ت', 'لثقل الساقين واحتباس الماء', 'drainage'],
          ['الرياضي', '100 د.ت', 'مساج عميق، لإراحة العضلات', 'sportif'], ['الأحجار الساخنة', '120 د.ت', 'حرارة لطيفة على الظهر والساقين', 'pierres']] } },
    equipe: { soin: 'Je ne sais pas encore', lien: '#rendez-vous',
      fr: { nom: "D'abord, un point avec l'équipe", tag: 'Avant de choisir un soin',
        texte: "Ces soins ne conviennent pas à tout le monde, par exemple si vous êtes enceinte ou si vous portez un pacemaker ou un implant en métal. Demandez un rendez-vous « Je ne sais pas encore » ou appelez-nous : nous faisons le point avec vous." },
      ar: { nom: 'أولًا، نقطة مع الفريق', tag: 'قبل اختيار العلاج',
        texte: 'هذه العلاجات لا تناسب الجميع، مثلًا في حالة الحمل أو عند حمل جهاز تنظيم ضربات القلب أو زرعة معدنية. اطلب موعدًا باختيار «لم أقرر بعد» أو اتصل بنا: نقيّم حالتك معك.' } }
  };

  // ---------- Logique ----------
  function scores(r) {
    var s = { onda: 0, wonder: 0, pilates: 0, coaching: 0, nutrition: 0, amincissement: 0, massage: 0 };
    var o = r.objectif;
    if (o === 'zone') { s.onda += 5; s.wonder += 1; }
    if (o === 'ferme') { s.wonder += 5; s.pilates += 1; s.coaching += 1; }
    if (o === 'poids') { s.amincissement += 4; s.nutrition += 3; s.wonder += 1; }
    if (o === 'bouger') { s.pilates += 4; s.coaching += 3; }
    if (o === 'detente') { s.massage += 10; }
    var y = r.rythme;
    if (y === 'allonge') { s.wonder += 2; s.onda += 1; }
    if (y === 'groupe') s.pilates += 3;
    if (y === 'prive') s.coaching += 3;
    if (y === 'mix') { s.wonder += 1; s.pilates += 1; s.coaching += 1; }
    if (r.nutrition === 'oui') s.nutrition += 4;
    if (r.nutrition === 'plus_tard') s.nutrition += 1;
    return s;
  }

  // Les étapes dépendent des réponses déjà données
  function etapes(r) {
    // avant la 1re réponse, on annonce le parcours le plus long : le compteur ne fait ensuite que baisser
    if (!r.objectif) return ['objectif', 'zones', 'rythme', 'nutrition', 'securite'];
    var l = ['objectif'];
    if (r.objectif === 'zone' || r.objectif === 'ferme') l.push('zones');
    if (r.objectif === 'detente') l.push('massage');
    else { l.push('rythme', 'nutrition'); }
    if (r.objectif && r.objectif !== 'detente') {
      var s = scores(r);
      // la question de sécurité ne sert que si Onda ou Wonder peuvent être proposés
      if (s.onda >= 3 || s.wonder >= 3 || !r.rythme) l.push('securite');
    }
    return l;
  }

  function resultat(r) {
    var s = scores(r), alerte = r.securite === 'oui';
    var cles = Object.keys(s).filter(function (k) { return s[k] > 0 && !(alerte && SOINS[k].machine); });
    cles.sort(function (a, b) { return s[b] - s[a]; });
    var exclu = alerte && (s.onda >= 3 || s.wonder >= 3);
    var principal = exclu || !cles.length ? 'equipe' : cles[0];
    // quand Onda/Wonder sont écartés, on montre les autres pistes même faibles, à voir avec l'équipe
    var autres = cles.filter(function (k) { return k !== principal && (principal === 'equipe' || s[k] >= 3); }).slice(0, 2);
    return { principal: principal, autres: autres };
  }

  // ---------- Petits outils DOM ----------
  function el(tag, cls, texte) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (texte != null) e.textContent = texte;
    return e;
  }
  function bdi(texte) { var b = el('bdi', null, texte); return b; }
  function remplir(modele, v) { return modele.replace(/\{(\w+)\}/g, function (m, k) { return v[k]; }); }
  var calme = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function Quiz(racine) {
    var lang = (racine.closest('[lang]') || document.documentElement).getAttribute('lang') === 'ar' ? 'ar' : 'fr';
    var t = UI[lang];
    var zone = racine.querySelector('[data-quiz-zone]') || racine;
    var cible = document.querySelector(racine.getAttribute('data-cible') || '#form-rdv');
    var r = {}, pas = 0, aInteragi = false;

    var annonce = el('p', 'quiz-annonce');
    annonce.setAttribute('role', 'status'); annonce.setAttribute('aria-live', 'polite');

    function rendre() {
      var liste = etapes(r);
      if (pas >= liste.length) return rendreResultat();
      var id = liste[pas], q = QUESTIONS[id], d = q[lang];
      var bloc = el('div', 'quiz-etape');
      var haut = el('div', 'quiz-haut');
      haut.appendChild(el('p', 'quiz-progres-texte', remplir(t.etape, { n: pas + 1, t: liste.length })));
      var barre = el('div', 'quiz-barre'); barre.setAttribute('aria-hidden', 'true');
      var plein = el('span'); plein.style.width = Math.round((pas + 1) / liste.length * 100) + '%';
      barre.appendChild(plein); haut.appendChild(barre);
      bloc.appendChild(haut);

      var fs = el('fieldset', 'quiz-question');
      var lg = el('legend', 'quiz-titre', d.titre); fs.appendChild(lg);
      var aide = d.aide || (q.multiple ? t.choixMultiple : '');
      if (aide) fs.appendChild(el('p', 'quiz-aide', aide));
      var courts = d.choix.every(function (c) { return !c[2]; }) && d.choix.length > 4;
      var grille = el('div', 'quiz-choix' + (courts ? ' quiz-choix-6' : ''));
      var choisis = q.multiple ? (r[id] || []).slice() : null;
      d.choix.forEach(function (c) {
        var b = el('button', 'quiz-option');
        b.type = 'button';
        b.appendChild(el('span', 'quiz-option-nom', c[1]));
        if (c[2]) b.appendChild(el('span', 'quiz-option-sous', c[2]));
        if (q.multiple) {
          b.setAttribute('aria-pressed', choisis.indexOf(c[0]) !== -1 ? 'true' : 'false');
          b.addEventListener('click', function () {
            var i = choisis.indexOf(c[0]);
            if (i === -1) choisis.push(c[0]); else choisis.splice(i, 1);
            b.setAttribute('aria-pressed', i === -1 ? 'true' : 'false');
          });
        } else {
          if (r[id] === c[0]) { b.classList.add('quiz-option-actuelle'); b.setAttribute('aria-current', 'true'); }
          b.addEventListener('click', function () {
            r[id] = c[0];
            // une nouvelle réponse peut rendre caduques les suivantes
            nettoyer();
            aller(pas + 1);
          });
        }
        grille.appendChild(b);
      });
      fs.appendChild(grille);
      bloc.appendChild(fs);

      var nav = el('div', 'quiz-nav');
      if (pas > 0) {
        var ret = el('button', 'quiz-retour', t.retour); ret.type = 'button';
        ret.addEventListener('click', function () { aller(pas - 1); });
        nav.appendChild(ret);
      }
      if (q.multiple) {
        var cont = el('button', 'quiz-continuer', t.continuer); cont.type = 'button';
        cont.addEventListener('click', function () { r[id] = choisis; aller(pas + 1); });
        nav.appendChild(cont);
      }
      if (nav.childNodes.length) bloc.appendChild(nav);
      poser(bloc, lg);
    }

    function nettoyer() {
      var garde = etapes(r);
      Object.keys(r).forEach(function (k) { if (garde.indexOf(k) === -1) delete r[k]; });
    }

    function aller(n) { aInteragi = true; pas = Math.max(0, n); rendre(); }

    function poser(bloc, focusSur) {
      zone.innerHTML = '';
      if (!calme) bloc.classList.add('quiz-entree');
      zone.appendChild(bloc);
      zone.appendChild(annonce);
      if (aInteragi) {
        // le focus va sur le titre de la nouvelle étape, pour le clavier et les lecteurs d'écran
        if (focusSur) { focusSur.setAttribute('tabindex', '-1'); focusSur.focus({ preventScroll: true }); }
        var b = racine.getBoundingClientRect();
        if (b.top < 0 || b.top > window.innerHeight * 0.5) racine.scrollIntoView({ behavior: calme ? 'auto' : 'smooth', block: 'start' });
      }
    }

    function listePrix(prix, surligne) {
      var dl = el('dl', 'quiz-prix');
      prix.forEach(function (p) {
        var ligne = el('div');
        if (p[3] === true || (surligne && p[3] === surligne)) ligne.className = 'quiz-prix-top';
        var dt = el('dt', null, p[0]);
        if (p[2]) dt.appendChild(el('small', null, p[2]));
        var dd = el('dd'); dd.appendChild(bdi(p[1]));
        ligne.appendChild(dt); ligne.appendChild(dd); dl.appendChild(ligne);
      });
      return dl;
    }

    function boutonReserver(cle, texte, cls) {
      var a = el('a', cls, texte);
      a.href = '#rendez-vous';
      a.addEventListener('click', function (e) {
        var sel = cible && cible.querySelector('select[name="soin"]');
        if (!sel) return;
        sel.value = SOINS[cle].soin;
        // filet de sécurité : si les options changent de valeur, on cherche par le texte affiché
        if (sel.value !== SOINS[cle].soin) {
          var nomCherche = SOINS[cle][lang].nom.toLowerCase();
          Array.prototype.some.call(sel.options, function (o) {
            if (o.value && o.textContent.toLowerCase().indexOf(nomCherche) !== -1) { sel.value = o.value; return true; }
          });
        }
        sel.dispatchEvent(new Event('change', { bubbles: true }));
        var champ = sel.closest('.champ') || sel;
        champ.classList.remove('quiz-prerempli'); void champ.offsetWidth; champ.classList.add('quiz-prerempli');
        var nomSoin = sel.options[sel.selectedIndex] ? sel.options[sel.selectedIndex].textContent : SOINS[cle][lang].nom;
        annonce.textContent = remplir(t.prerempli, { s: nomSoin });
        // si la page n'a pas son propre défilement doux (page de test), on descend au formulaire
        if (!document.getElementById('rendez-vous')) {
          e.preventDefault(); cible.scrollIntoView({ behavior: calme ? 'auto' : 'smooth', block: 'start' });
        }
        // au clavier seulement : on place le curseur dans le premier champ (sur téléphone, cela ouvrirait le clavier)
        if (e.detail === 0) {
          var nom = cible.querySelector('input[name="nom"]');
          if (nom) setTimeout(function () { nom.focus({ preventScroll: true }); }, 50);
        }
      });
      return a;
    }

    function puces(titre, valeurs, cls) {
      var bloc = el('div', cls || 'quiz-puces');
      bloc.appendChild(el('p', 'quiz-mini-titre', titre));
      var ul = el('ul');
      valeurs.forEach(function (v) { ul.appendChild(el('li', null, v)); });
      bloc.appendChild(ul);
      return bloc;
    }

    function libelle(id, val) {
      var c = QUESTIONS[id][lang].choix.filter(function (x) { return x[0] === val; })[0];
      return c ? c[1] : '';
    }

    function rendreResultat() {
      var res = resultat(r), cle = res.principal, S = SOINS[cle], d = S[lang];
      var bloc = el('div', 'quiz-etape quiz-resultat');

      var carte = el('article', 'quiz-carte');
      carte.appendChild(el('p', 'quiz-sur', t.suggestion));
      var h = el('h3', 'quiz-nom' + (cle === 'equipe' ? ' quiz-nom-long' : ''), d.nom); h.setAttribute('tabindex', '-1');
      carte.appendChild(h);
      carte.appendChild(el('p', 'quiz-tag', d.tag));
      carte.appendChild(el('p', 'quiz-texte', d.texte));

      if (cle === 'onda' && r.zones && r.zones.length) {
        carte.appendChild(puces(t.zonesChoisies, r.zones.map(function (z) { return libelle('zones', z); })));
      }
      if (d.zonesSite) carte.appendChild(puces(d.zonesSite[0], d.zonesSite[1]));

      if (d.reperes) {
        var ul = el('ul', 'quiz-reperes');
        d.reperes.forEach(function (x) { var li = el('li'); li.appendChild(el('span', null, x[0])); li.appendChild(el('strong', null, x[1])); ul.appendChild(li); });
        carte.appendChild(ul);
      }

      // Le déroulé de la cure : une pastille par séance du forfait affiché sur le site
      if (S.cure) {
        var cure = el('div', 'quiz-cure');
        cure.appendChild(el('p', 'quiz-mini-titre', d.cureTexte));
        var ol = el('ol', 'quiz-cure-points');
        for (var i = 1; i <= S.cure; i++) {
          var li = el('li'); li.appendChild(el('span', 'quiz-point'));
          li.appendChild(el('span', 'quiz-point-texte', remplir(t.seance, { n: i })));
          ol.appendChild(li);
        }
        cure.appendChild(ol); carte.appendChild(cure);
      }

      if (d.prix) {
        carte.appendChild(el('p', 'quiz-mini-titre', t.tarifs));
        carte.appendChild(listePrix(d.prix, cle === 'massage' ? r.massage : null));
      } else if (cle !== 'equipe') {
        carte.appendChild(el('p', 'quiz-sans-prix', t.sansPrix));
      }
      if (S.machine) carte.appendChild(el('p', 'quiz-precaution', t.precaution));

      var actions = el('div', 'quiz-actions');
      actions.appendChild(boutonReserver(cle, cle === 'equipe' ? t.demander : t.reserver, 'pilule pleine quiz-cta'));
      if (S.lien !== '#rendez-vous' && document.querySelector(S.lien)) { var vd = el('a', 'quiz-lien', t.detail); vd.href = S.lien; actions.appendChild(vd); }
      carte.appendChild(actions);
      var tel = el('a', 'quiz-tel'); tel.href = 'tel:' + TEL; tel.appendChild(document.createTextNode(t.appeler));
      var num = bdi(TEL_LISIBLE); num.setAttribute('dir', 'ltr'); tel.appendChild(num);
      carte.appendChild(tel);
      bloc.appendChild(carte);

      var cote = el('div', 'quiz-cote');
      if (res.autres.length) {
        cote.appendChild(el('p', 'quiz-mini-titre', cle === 'equipe' ? t.pistes : t.combiner));
        res.autres.forEach(function (k) {
          var A = SOINS[k], a = A[lang];
          var mini = el('div', 'quiz-mini');
          mini.appendChild(el('h4', null, a.nom));
          mini.appendChild(el('p', 'quiz-tag', a.tag));
          if (a.prix) { var p0 = a.prix[0]; var pp = el('p', 'quiz-mini-prix'); pp.appendChild(document.createTextNode(p0[0] + ' : ')); pp.appendChild(bdi(p0[1])); mini.appendChild(pp); }
          mini.appendChild(boutonReserver(k, t.reserverCourt, 'quiz-lien'));
          cote.appendChild(mini);
        });
      }
      var rep = [libelle('objectif', r.objectif)];
      if (r.massage) rep.push(libelle('massage', r.massage));
      if (r.rythme) rep.push(libelle('rythme', r.rythme));
      if (r.zones && r.zones.length && cle !== 'onda') rep.push(r.zones.map(function (z) { return libelle('zones', z); }).join(', '));
      if (r.zones && !r.zones.length) rep.push(t.aucuneZone);
      cote.appendChild(puces(t.reponses, rep.filter(Boolean), 'quiz-puces quiz-puces-reponses'));
      var refaire = el('button', 'quiz-retour', t.recommencer); refaire.type = 'button';
      refaire.addEventListener('click', function () { r = {}; aller(0); });
      var ret = el('button', 'quiz-retour', t.retour); ret.type = 'button';
      ret.addEventListener('click', function () { aller(etapes(r).length - 1); });
      var nav = el('div', 'quiz-nav'); nav.appendChild(ret); nav.appendChild(refaire);
      cote.appendChild(nav);
      cote.appendChild(el('p', 'quiz-note', t.note));
      bloc.appendChild(cote);

      poser(bloc, h);
    }

    racine.classList.add('quiz-pret');
    rendre();
  }

  function demarrer() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-quiz]'), function (r) { Quiz(r); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', demarrer);
  else demarrer();
})();
