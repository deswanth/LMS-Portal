/* =============================================================
   LMS Portal — language.js
   Interface language switching (English · हिन्दी · తెలుగు).
   Static text uses data-i18n="key" / data-i18n-placeholder="key";
   scripts call LMS.t('key', 'Fallback').
   ============================================================= */
(function (w, d) {
  'use strict';
  const KEY = 'lms_lang';

  const DICT = {
    en: {
      'nav.menu': 'Main menu', 'nav.dashboard': 'Dashboard', 'nav.users': 'Manage Users', 'nav.courses': 'Courses',
      'nav.addCourse': 'Add Course', 'nav.reports': 'Reports', 'nav.feedback': 'Feedback', 'nav.lessons': 'Video Lessons',
      'nav.materials': 'Study Materials', 'nav.quizzes': 'Quizzes', 'nav.exams': 'Exams', 'nav.assignments': 'Assignments',
      'nav.calendar': 'Calendar', 'nav.certificates': 'Certificates', 'nav.logout': 'Sign out', 'nav.home': 'Home',
      'nav.login': 'Sign in', 'nav.register': 'Get started', 'nav.features': 'Features', 'nav.roles': 'Roles', 'nav.progress': 'Student Progress',
      search: 'Search', searchCourses: 'Search courses by name…', allCategories: 'All categories', enroll: 'Enroll',
      continue: 'Continue', viewDetails: 'View details', edit: 'Edit', delete: 'Delete', save: 'Save', cancel: 'Cancel',
      welcome: 'Welcome', goDashboard: 'Go to dashboard', hello: 'Hello',
      'hero.badge': 'Your complete online learning platform', 'hero.title': 'Learn, teach and grow — all in one place',
      'hero.subtitle': 'A modern Learning Management System for admins, teachers and students. Courses, video lessons, quizzes, exams and certificates in a single website.',
      'hero.cta': 'Start learning free', 'hero.browse': 'Explore courses', 'home.featured': 'Popular courses',
      'home.featuredSub': 'Explore the most enrolled courses on the portal', 'home.features': 'Everything you need to learn and teach online',
      'home.rolesTitle': 'Built for every role',
      'login.title': 'Welcome back', 'login.subtitle': 'Sign in to continue to your dashboard', 'login.btn': 'Sign in',
      'register.title': 'Create your account', 'register.subtitle': 'Join as a student or a teacher', 'register.btn': 'Create account',
      'field.name': 'Full name', 'field.email': 'Email address', 'field.password': 'Password', 'field.confirm': 'Confirm password',
      'role.admin': 'Admin', 'role.teacher': 'Teacher', 'role.student': 'Student', 'auth.noAccount': 'New to LMS Portal?',
      'auth.haveAccount': 'Already have an account?', 'auth.demo': 'Demo credentials — click to fill', 'auth.selectRole': 'Sign in as',
    },
    hi: {
      'nav.menu': 'मुख्य मेनू', 'nav.dashboard': 'डैशबोर्ड', 'nav.users': 'उपयोगकर्ता प्रबंधन', 'nav.courses': 'पाठ्यक्रम',
      'nav.addCourse': 'पाठ्यक्रम जोड़ें', 'nav.reports': 'रिपोर्ट', 'nav.feedback': 'प्रतिक्रिया', 'nav.lessons': 'वीडियो पाठ',
      'nav.materials': 'अध्ययन सामग्री', 'nav.quizzes': 'क्विज़', 'nav.exams': 'परीक्षाएँ', 'nav.assignments': 'असाइनमेंट',
      'nav.calendar': 'कैलेंडर', 'nav.certificates': 'प्रमाणपत्र', 'nav.logout': 'लॉग आउट', 'nav.home': 'होम',
      'nav.login': 'लॉग इन', 'nav.register': 'शुरू करें', 'nav.features': 'विशेषताएँ', 'nav.roles': 'भूमिकाएँ', 'nav.progress': 'छात्र प्रगति',
      search: 'खोजें', searchCourses: 'पाठ्यक्रम का नाम खोजें…', allCategories: 'सभी श्रेणियाँ', enroll: 'नामांकन करें',
      continue: 'जारी रखें', viewDetails: 'विवरण देखें', edit: 'संपादित करें', delete: 'हटाएँ', save: 'सहेजें', cancel: 'रद्द करें',
      welcome: 'स्वागत है', goDashboard: 'डैशबोर्ड पर जाएँ', hello: 'नमस्ते',
      'hero.badge': 'आपका संपूर्ण ऑनलाइन लर्निंग प्लेटफ़ॉर्म', 'hero.title': 'सीखें, सिखाएँ और आगे बढ़ें — एक ही जगह',
      'hero.subtitle': 'एडमिन, शिक्षकों और छात्रों के लिए एक आधुनिक लर्निंग मैनेजमेंट सिस्टम। पाठ्यक्रम, वीडियो पाठ, क्विज़, परीक्षाएँ और प्रमाणपत्र — एक ही वेबसाइट में।',
      'hero.cta': 'मुफ़्त में सीखना शुरू करें', 'hero.browse': 'पाठ्यक्रम देखें', 'home.featured': 'लोकप्रिय पाठ्यक्रम',
      'home.featuredSub': 'पोर्टल के सबसे अधिक नामांकित पाठ्यक्रम देखें', 'home.features': 'ऑनलाइन सीखने और सिखाने के लिए सब कुछ',
      'home.rolesTitle': 'हर भूमिका के लिए बनाया गया',
      'login.title': 'फिर से स्वागत है', 'login.subtitle': 'अपने डैशबोर्ड पर जाने के लिए लॉग इन करें', 'login.btn': 'लॉग इन करें',
      'register.title': 'अपना खाता बनाएँ', 'register.subtitle': 'छात्र या शिक्षक के रूप में जुड़ें', 'register.btn': 'खाता बनाएँ',
      'field.name': 'पूरा नाम', 'field.email': 'ईमेल पता', 'field.password': 'पासवर्ड', 'field.confirm': 'पासवर्ड की पुष्टि करें',
      'role.admin': 'एडमिन', 'role.teacher': 'शिक्षक', 'role.student': 'छात्र', 'auth.noAccount': 'LMS पोर्टल पर नए हैं?',
      'auth.haveAccount': 'पहले से खाता है?', 'auth.demo': 'डेमो क्रेडेंशियल — भरने के लिए क्लिक करें', 'auth.selectRole': 'इस रूप में लॉग इन करें',
    },
    te: {
      'nav.menu': 'ప్రధాన మెనూ', 'nav.dashboard': 'డ్యాష్‌బోర్డ్', 'nav.users': 'వినియోగదారుల నిర్వహణ', 'nav.courses': 'కోర్సులు',
      'nav.addCourse': 'కోర్సు జోడించండి', 'nav.reports': 'నివేదికలు', 'nav.feedback': 'అభిప్రాయం', 'nav.lessons': 'వీడియో పాఠాలు',
      'nav.materials': 'అధ్యయన సామగ్రి', 'nav.quizzes': 'క్విజ్‌లు', 'nav.exams': 'పరీక్షలు', 'nav.assignments': 'అసైన్‌మెంట్లు',
      'nav.calendar': 'క్యాలెండర్', 'nav.certificates': 'సర్టిఫికెట్లు', 'nav.logout': 'లాగ్ అవుట్', 'nav.home': 'హోమ్',
      'nav.login': 'లాగిన్', 'nav.register': 'ప్రారంభించండి', 'nav.features': 'ఫీచర్లు', 'nav.roles': 'పాత్రలు', 'nav.progress': 'విద్యార్థుల పురోగతి',
      search: 'వెతకండి', searchCourses: 'కోర్సు పేరుతో వెతకండి…', allCategories: 'అన్ని విభాగాలు', enroll: 'నమోదు చేసుకోండి',
      continue: 'కొనసాగించండి', viewDetails: 'వివరాలు చూడండి', edit: 'సవరించు', delete: 'తొలగించు', save: 'సేవ్ చేయండి', cancel: 'రద్దు',
      welcome: 'స్వాగతం', goDashboard: 'డ్యాష్‌బోర్డ్‌కు వెళ్ళండి', hello: 'నమస్కారం',
      'hero.badge': 'మీ పూర్తి ఆన్‌లైన్ లెర్నింగ్ ప్లాట్‌ఫామ్', 'hero.title': 'నేర్చుకోండి, బోధించండి, ఎదగండి — అన్నీ ఒకే చోట',
      'hero.subtitle': 'అడ్మిన్, ఉపాధ్యాయులు మరియు విద్యార్థుల కోసం ఆధునిక లెర్నింగ్ మేనేజ్‌మెంట్ సిస్టమ్. కోర్సులు, వీడియో పాఠాలు, క్విజ్‌లు, పరీక్షలు, సర్టిఫికెట్లు — ఒకే వెబ్‌సైట్‌లో.',
      'hero.cta': 'ఉచితంగా నేర్చుకోవడం ప్రారంభించండి', 'hero.browse': 'కోర్సులు చూడండి', 'home.featured': 'ప్రముఖ కోర్సులు',
      'home.featuredSub': 'పోర్టల్‌లో ఎక్కువ మంది చేరిన కోర్సులను చూడండి', 'home.features': 'ఆన్‌లైన్‌లో నేర్చుకోవడానికి, బోధించడానికి కావలసినవన్నీ',
      'home.rolesTitle': 'ప్రతి పాత్ర కోసం రూపొందించబడింది',
      'login.title': 'మళ్ళీ స్వాగతం', 'login.subtitle': 'మీ డ్యాష్‌బోర్డ్‌కు వెళ్ళడానికి లాగిన్ అవ్వండి', 'login.btn': 'లాగిన్',
      'register.title': 'మీ ఖాతాను సృష్టించండి', 'register.subtitle': 'విద్యార్థిగా లేదా ఉపాధ్యాయుడిగా చేరండి', 'register.btn': 'ఖాతా సృష్టించండి',
      'field.name': 'పూర్తి పేరు', 'field.email': 'ఈమెయిల్ చిరునామా', 'field.password': 'పాస్‌వర్డ్', 'field.confirm': 'పాస్‌వర్డ్ నిర్ధారించండి',
      'role.admin': 'అడ్మిన్', 'role.teacher': 'ఉపాధ్యాయుడు', 'role.student': 'విద్యార్థి', 'auth.noAccount': 'LMS పోర్టల్‌కు కొత్తవారా?',
      'auth.haveAccount': 'ఇప్పటికే ఖాతా ఉందా?', 'auth.demo': 'డెమో వివరాలు — నింపడానికి క్లిక్ చేయండి', 'auth.selectRole': 'ఇలా లాగిన్ అవ్వండి',
    },
  };

  const LANGS = [['en', 'English'], ['hi', 'हिन्दी'], ['te', 'తెలుగు']];

  const current = () => {
    try { const l = localStorage.getItem(KEY); return DICT[l] ? l : 'en'; } catch (e) { return 'en'; }
  };

  function t(key, fallback) {
    const lang = current();
    return (DICT[lang] && DICT[lang][key]) || DICT.en[key] || fallback || key;
  }

  function apply() {
    const lang = current();
    d.documentElement.lang = lang;
    d.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n, el.textContent); });
    d.querySelectorAll('[data-i18n-placeholder]').forEach((el) => { el.placeholder = t(el.dataset.i18nPlaceholder, el.placeholder); });
    d.querySelectorAll('[data-lang-select]').forEach((sel) => {
      if (!sel.options.length) sel.innerHTML = LANGS.map(([v, n]) => `<option value="${v}">${n}</option>`).join('');
      sel.value = lang;
      if (sel.dataset.bound) return;
      sel.dataset.bound = '1';
      sel.addEventListener('change', () => {
        try { localStorage.setItem(KEY, sel.value); } catch (e) { /* ignore */ }
        // Re-render so that both static and script-generated text switch language.
        w.location.reload();
      });
    });
  }

  if (w.LMS) {
    w.LMS.t = t;
    w.LMS.i18n = { apply, current, languages: LANGS };
  }
})(window, document);
