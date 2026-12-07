/* =============================================================
   LMS Portal — teacher.js
   Page: teacher-dashboard — teaching statistics, course
   performance, pending submissions, latest results and feedback.
   ============================================================= */
(function (w, d) {
  'use strict';
  const { Store, Data, UI, esc, t, $, timeAgo, fmtDate, dueLabel, daysUntil } = LMS;
  const avg = (arr) => (arr.length ? Math.round(arr.reduce((s, x) => s + x, 0) / arr.length) : 0);

  LMS.page('teacher-dashboard', (user) => {
    const page = $('#page');
    const courses = Data.coursesFor(user);
    const ids = courses.map((c) => c.id);
    const enr = Store.where('enrollments', (e) => ids.includes(e.courseId));
    const studentIds = [...new Set(enr.map((e) => e.studentId))];
    const quizzes = Store.where('quizzes', (q) => ids.includes(q.courseId));
    const results = Store.where('results', (r) => quizzes.some((q) => q.id === r.quizId));
    const asg = Store.where('assignments', (a) => ids.includes(a.courseId));
    const subs = Store.where('submissions', (s) => asg.some((a) => a.id === s.assignmentId));
    const pending = subs.filter((s) => s.grade === null || s.grade === undefined);
    const fb = Store.where('feedback', (f) => ids.includes(f.courseId)).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    const rating = fb.length ? (fb.reduce((s, f) => s + Number(f.rating), 0) / fb.length).toFixed(1) : '—';

    page.innerHTML = `
      ${UI.welcome(`${t('hello')}, ${esc(user.name.split(' ')[0])}! 👩‍🏫`, `You have <strong>${pending.length}</strong> submission${pending.length === 1 ? '' : 's'} waiting for review and <strong>${studentIds.length}</strong> active learners across your courses.`,
        '<a href="create-course.html" class="btn btn-light fw-bold"><i class="bi bi-plus-lg me-1"></i>New course</a>')}
      <div class="row g-3 mb-4">
        ${UI.stat('collection-play', 'My courses', courses.length, 'primary', `${courses.reduce((s, c) => s + c.lessons.length, 0)} lessons`)}
        ${UI.stat('people', 'Enrolled students', studentIds.length, 'info', `${enr.length} enrollments`)}
        ${UI.stat('patch-question', 'Quizzes & exams', quizzes.length, 'secondary', `${results.length} attempts`)}
        ${UI.stat('inbox', 'Pending reviews', pending.length, 'warning', `Avg. rating ${rating}`)}
      </div>
      <div class="row g-4">
        <div class="col-xl-8">
          <div class="card-x p-4 h-100">
            <div class="card-head"><h3>My courses</h3><a href="courses.html?tab=mine">View all</a></div>
            ${courses.length ? `<div class="table-wrap"><table class="table table-hover">
              <thead><tr><th>Course</th><th class="text-center">Students</th><th style="min-width:140px">Avg. progress</th><th class="text-center">Materials</th><th class="text-end">Actions</th></tr></thead>
              <tbody>${courses.map((c) => {
                const ce = enr.filter((e) => e.courseId === c.id);
                const p = avg(ce.map((e) => Data.progress(e)));
                return `<tr><td><div class="d-flex align-items-center gap-2">${UI.thumb(c, 'sm')}<div class="min-w-0"><a class="fw-semibold text-reset d-block truncate" href="course-details.html?id=${c.id}">${esc(c.title)}</a><small class="text-muted-x">${esc(c.category)} · ${c.lessons.length} lessons</small></div></div></td>
                  <td class="text-center fw-bold">${ce.length}</td><td><div class="d-flex align-items-center gap-2">${UI.progress(p)}<small>${p}%</small></div></td>
                  <td class="text-center">${(c.materials || []).length}</td>
                  <td class="text-end text-nowrap"><a class="btn btn-sm btn-soft" href="create-course.html?id=${c.id}" aria-label="Edit ${esc(c.title)}"><i class="bi bi-pencil"></i></a> <a class="btn btn-sm btn-soft" href="study-materials.html?course=${c.id}" aria-label="Materials for ${esc(c.title)}"><i class="bi bi-folder-plus"></i></a></td></tr>`;
              }).join('')}</tbody></table></div>`
              : UI.empty('collection-play', 'No courses yet', 'Create your first course to start teaching.', '<a href="create-course.html" class="btn btn-gradient">Create course</a>')}
          </div>
        </div>
        <div class="col-xl-4">
          <div class="card-x p-4 h-100">
            <div class="card-head"><h3>Quick actions</h3></div>
            <div class="row g-2">
              <div class="col-6"><a class="quick-action" href="create-course.html"><i class="bi bi-plus-square"></i>Create course</a></div>
              <div class="col-6"><a class="quick-action" href="study-materials.html"><i class="bi bi-cloud-upload"></i>Upload material</a></div>
              <div class="col-6"><a class="quick-action" href="quiz.html?new=1"><i class="bi bi-patch-question"></i>New quiz</a></div>
              <div class="col-6"><a class="quick-action" href="exams.html?new=1"><i class="bi bi-journal-text"></i>New exam</a></div>
              <div class="col-6"><a class="quick-action" href="assignments.html"><i class="bi bi-clipboard-plus"></i>New assignment</a></div>
              <div class="col-6"><a class="quick-action" href="reports.html"><i class="bi bi-graph-up-arrow"></i>Student progress</a></div>
            </div>
          </div>
        </div>
        <div class="col-lg-6 col-xl-4">
          <div class="card-x p-4 h-100">
            <div class="card-head"><h3>Submissions to review</h3><a href="assignments.html">Review</a></div>
            ${pending.length ? `<ul class="list-x">${pending.slice(0, 5).map((s) => { const st = Data.user(s.studentId); const a = asg.find((x) => x.id === s.assignmentId); return `<li>${UI.avatar(st)}<span class="grow"><span class="title small">${esc(st?.name || 'Student')}</span><small class="d-block truncate">${esc(a?.title || '')}</small></span><small class="text-muted-x text-nowrap">${timeAgo(s.submittedAt)}</small></li>`; }).join('')}</ul>`
              : UI.empty('check2-all', 'All caught up', 'No submissions waiting for review.')}
          </div>
        </div>
        <div class="col-lg-6 col-xl-4">
          <div class="card-x p-4 h-100">
            <div class="card-head"><h3>Latest results</h3><a href="reports.html">All results</a></div>
            ${results.length ? `<ul class="list-x">${[...results].sort((a, b) => new Date(b.takenAt) - new Date(a.takenAt)).slice(0, 5).map((r) => { const st = Data.user(r.studentId); const q = quizzes.find((x) => x.id === r.quizId); return `<li>${UI.avatar(st)}<span class="grow"><span class="title small">${esc(st?.name || 'Student')}</span><small class="d-block truncate">${esc(q?.title || '')}</small></span><span class="badge badge-soft ${r.percent >= (q?.passMark || 50) ? 'green' : 'red'}">${r.percent}%</span></li>`; }).join('')}</ul>`
              : UI.empty('clipboard-data', 'No attempts yet')}
          </div>
        </div>
        <div class="col-xl-4">
          <div class="card-x p-4 h-100">
            <div class="card-head"><h3>Upcoming deadlines</h3><a href="calendar.html">Calendar</a></div>
            ${asg.filter((a) => daysUntil(a.dueDate) >= 0).length ? `<ul class="list-x">${asg.filter((a) => daysUntil(a.dueDate) >= 0).sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate)).slice(0, 5).map((a) => `<li><span class="stat-icon warning" style="width:38px;height:38px;font-size:1rem"><i class="bi bi-clipboard-check"></i></span><span class="grow"><span class="title small">${esc(a.title)}</span><small>${fmtDate(a.dueDate)} · ${dueLabel(a.dueDate)}</small></span><small class="text-muted-x">${subs.filter((s) => s.assignmentId === a.id).length} subm.</small></li>`).join('')}</ul>`
              : UI.empty('calendar-check', 'No upcoming deadlines')}
          </div>
        </div>
        <div class="col-12">
          <div class="card-x p-4">
            <div class="card-head"><h3>Recent student feedback</h3><a href="feedback.html">View all</a></div>
            ${fb.length ? `<div class="row g-3">${fb.slice(0, 3).map((f) => { const st = Data.user(f.studentId); return `<div class="col-md-4"><div class="review-card h-100"><div class="d-flex align-items-center gap-2 mb-2">${UI.avatar(st)}<div class="min-w-0"><strong class="small d-block">${esc(st?.name || 'Student')}</strong><small class="text-muted-x truncate d-block">${esc(Data.course(f.courseId)?.title || '')}</small></div></div>${UI.stars(Number(f.rating))}<p class="small mb-0 mt-2">${esc(f.comment)}</p></div></div>`; }).join('')}</div>`
              : UI.empty('chat-square-heart', 'No feedback yet')}
          </div>
        </div>
      </div>`;
  });
})(window, document);
