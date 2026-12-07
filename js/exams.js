/* =============================================================
   LMS Portal — exams.js
   Online examinations. Reuses the shared assessment engine in
   quiz.js (LMS.Assessment) in "exam" mode, which adds:
     • countdown timer with warnings and auto-submit
     • single attempt per student (refresh-safe)
     • optional scheduled date shown on the calendar
   Load order: quiz.js must be included before this file.
   ============================================================= */
(function () {
  'use strict';
  if (!window.LMS || !LMS.Assessment) {
    console.error('exams.js requires quiz.js to be loaded first.');
    return;
  }
  LMS.page('exams', (user) => LMS.Assessment.run('exam', user));
})();
