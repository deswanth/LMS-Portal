/* =============================================================
   LMS Portal — admin.js
   Pages: admin-dashboard, manage-users and reports.
   The reports page is shared: Admin sees the whole portal,
   Teachers see student progress and results for their courses.
   ============================================================= */
(function (w, d) {
  'use strict';
  const { Store, Data, UI, esc, toast, t, $, $$, fmtDate, fmtDateTime, timeAgo, uid, now, log } = LMS;

  const avg = (arr) => (arr.length ? Math.round(arr.reduce((s, x) => s + x, 0) / arr.length) : 0);

  /* ---------- Page: admin dashboard ---------- */
  LMS.page('admin-dashboard', (user) => {
    const page = $('#page');
    const users = Store.all('users');
    const courses = Store.all('courses');
    const enr = Store.all('enrollments');
    const results = Store.all('results');
    const students = users.filter((u) => u.role === 'student');
    const teachers = users.filter((u) => u.role === 'teacher');
    const completion = enr.length ? Math.round((enr.filter((e) => e.completed).length / enr.length) * 100) : 0;
    const avgScore = avg(results.map((r) => r.percent));
    const fb = Store.all('feedback');
    const avgRating = fb.length ? (fb.reduce((s, f) => s + Number(f.rating), 0) / fb.length).toFixed(1) : '—';
    const newThisWeek = users.filter((u) => Date.now() - new Date(u.createdAt) < 7 * 86400000).length;

    page.innerHTML = `
      ${UI.welcome(`${t('welcome')}, ${esc(user.name.split(' ')[0])}!`, 'Here is an overview of everything happening across the LMS Portal today.',
        '<a href="reports.html" class="btn btn-light fw-bold"><i class="bi bi-bar-chart-line me-1"></i>View reports</a>')}
      <div class="row g-3 mb-4">
        ${UI.stat('people', 'Students', students.length, 'primary', `+${newThisWeek} new users this week`)}
        ${UI.stat('person-video3', 'Teachers', teachers.length, 'secondary')}
        ${UI.stat('collection-play', 'Courses', courses.length, 'success', `${courses.reduce((s, c) => s + c.lessons.length, 0)} lessons`)}
        ${UI.stat('journal-check', 'Enrollments', enr.length, 'warning', `${completion}% completed`)}
      </div>
      <div class="row g-4">
        <div class="col-xl-8">
          <div class="card-x p-4 h-100">
            <div class="card-head"><h3>Course enrollments</h3><a href="courses.html">Manage courses</a></div>
            <div class="table-wrap"><table class="table table-hover">
              <thead><tr><th>Course</th><th>Teacher</th><th class="text-center">Students</th><th style="min-width:150px">Avg. progress</th><th class="text-end">Rating</th></tr></thead>
              <tbody>${courses.map((c) => {
                const ce = enr.filter((e) => e.courseId === c.id);
                const p = avg(ce.map((e) => Data.progress(e)));
                return `<tr><td><div class="d-flex align-items-center gap-2">${UI.thumb(c, 'sm')}<a href="course-details.html?id=${c.id}" class="text-reset fw-semibold">${esc(c.title)}</a></div></td>
                  <td class="small">${esc(Data.teacherName(c.teacherId))}</td><td class="text-center fw-bold">${ce.length}</td>
                  <td><div class="d-flex align-items-center gap-2">${UI.progress(p)}<small>${p}%</small></div></td><td class="text-end">${UI.stars(Data.rating(c.id))}</td></tr>`;
              }).join('') || `<tr><td colspan="5">${UI.empty('collection', 'No courses yet')}</td></tr>`}</tbody>
            </table></div>
          </div>
        </div>
        <div class="col-xl-4">
          <div class="card-x p-4 h-100">
            <div class="card-head"><h3>Recent activity</h3><small class="text-muted-x">Live</small></div>
            <ul class="timeline">${Store.all('activity').slice(0, 7).map((a) => `<li><span class="small">${esc(a.text)}</span><small>${timeAgo(a.at)}</small></li>`).join('') || '<li>No activity yet.</li>'}</ul>
          </div>
        </div>
        <div class="col-xl-7">
          <div class="card-x p-4 h-100">
            <div class="card-head"><h3>Recently registered</h3><a href="manage-users.html">Manage users</a></div>
            <ul class="list-x">${[...users].filter((u) => u.role !== 'admin').sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5).map((u) => `
              <li>${UI.avatar(u, '')}<span class="grow"><span class="title">${esc(u.name)}</span><small>${esc(u.email)}</small></span>${UI.roleBadge(u.role)}<small class="text-muted-x d-none d-sm-inline ms-2">${timeAgo(u.createdAt)}</small></li>`).join('')}</ul>
          </div>
        </div>
        <div class="col-xl-5">
          <div class="card-x p-4 mb-4">
            <div class="card-head"><h3>Platform health</h3></div>
            <div class="health-row"><div class="kpi-ring" style="--val:${completion}"><span>${completion}%</span></div><div class="grow"><strong>Course completion rate</strong><small class="d-block text-muted-x">Enrollments with every lesson completed</small></div></div>
            <div class="health-row"><div class="kpi-ring" style="--val:${avgScore}"><span>${avgScore}%</span></div><div class="grow"><strong>Average assessment score</strong><small class="d-block text-muted-x">${results.length} quiz & exam attempts</small></div></div>
            <div class="health-row"><div class="kpi-ring" style="--val:${fb.length ? (avgRating / 5) * 100 : 0}"><span>${avgRating}</span></div><div class="grow"><strong>Average course rating</strong><small class="d-block text-muted-x">${fb.length} student reviews</small></div></div>
          </div>
          <div class="card-x p-4">
            <div class="card-head"><h3>Quick actions</h3></div>
            <div class="row g-2">
              <div class="col-6"><a class="quick-action" href="create-course.html"><i class="bi bi-plus-square"></i>Add course</a></div>
              <div class="col-6"><a class="quick-action" href="manage-users.html?add=1"><i class="bi bi-person-plus"></i>Add user</a></div>
              <div class="col-6"><a class="quick-action" href="reports.html"><i class="bi bi-file-earmark-bar-graph"></i>Reports</a></div>
              <div class="col-6"><button type="button" class="quick-action w-100" id="resetDemo"><i class="bi bi-arrow-counterclockwise"></i>Reset demo data</button></div>
            </div>
          </div>
        </div>
      </div>`;

    $('#resetDemo').addEventListener('click', () => {
      if (!w.confirm('Reset all demo data? Every change made in this browser will be replaced with the original sample data.')) return;
      LMS.resetDemo();
      sessionStorage.setItem('lms_session', JSON.stringify({ userId: 'u_admin', role: 'admin', at: Date.now() }));
      LMS.flash('Demo data has been reset.', 'success');
      w.location.reload();
    });
  });

  /* ---------- Page: manage users ---------- */
  LMS.page('manage-users', (admin) => {
    const page = $('#page');
    const state = { role: 'student', q: '', status: '' };

    page.innerHTML = `
      <div class="page-head">
        <div><h2>${t('nav.users')}</h2><p class="text-muted-x">View, add, edit, activate or remove student and teacher accounts.</p></div>
        <div class="d-flex gap-2">
          <button class="btn btn-soft" id="exportUsers"><i class="bi bi-download me-1"></i>Export CSV</button>
          <button class="btn btn-gradient" id="addUser"><i class="bi bi-person-plus me-1"></i>Add user</button>
        </div>
      </div>
      <div class="row g-3 mb-4" id="userStats"></div>
      <div class="card-x p-3 p-md-4">
        <div class="d-flex flex-wrap gap-2 justify-content-between align-items-center mb-3">
          <ul class="nav nav-pills pills-x" role="tablist">
            <li class="nav-item"><button class="nav-link active" data-role="student" role="tab">Students</button></li>
            <li class="nav-item"><button class="nav-link" data-role="teacher" role="tab">Teachers</button></li>
            <li class="nav-item"><button class="nav-link" data-role="all" role="tab">All users</button></li>
          </ul>
          <div class="d-flex gap-2 flex-grow-1 flex-md-grow-0">
            <div class="input-icon flex-grow-1"><i class="bi bi-search"></i><input type="search" class="form-control" id="userSearch" placeholder="Search name or email…" aria-label="Search users"></div>
            <select class="form-select w-auto" id="statusFilter" aria-label="Filter by status"><option value="">Any status</option><option value="active">Active</option><option value="inactive">Inactive</option></select>
          </div>
        </div>
        <div class="table-wrap"><table class="table table-hover">
          <thead><tr><th>User</th><th>Role</th><th>Courses</th><th>Joined</th><th>Last sign-in</th><th>Status</th><th class="text-end">Actions</th></tr></thead>
          <tbody id="userRows"></tbody>
        </table></div>
      </div>`;

    function stats() {
      const users = Store.all('users');
      const s = users.filter((u) => u.role === 'student');
      const tc = users.filter((u) => u.role === 'teacher');
      $('#userStats').innerHTML = UI.stat('people', 'Total users', users.length, 'primary') + UI.stat('mortarboard', 'Students', s.length, 'info')
        + UI.stat('person-video3', 'Teachers', tc.length, 'secondary') + UI.stat('person-x', 'Inactive', users.filter((u) => u.active === false).length, 'danger');
    }

    function courseInfo(u) {
      if (u.role === 'teacher') return `${Store.where('courses', (c) => c.teacherId === u.id).length} teaching`;
      if (u.role === 'student') return `${Store.where('enrollments', (e) => e.studentId === u.id).length} enrolled`;
      return '—';
    }

    function render() {
      const q = state.q.toLowerCase();
      const list = Store.all('users')
        .filter((u) => (state.role === 'all' ? true : u.role === state.role))
        .filter((u) => !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q))
        .filter((u) => !state.status || (state.status === 'active' ? u.active !== false : u.active === false))
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      $('#userRows').innerHTML = list.length ? list.map((u) => `
        <tr>
          <td><div class="user-cell">${UI.avatar(u, '')}<div><strong>${esc(u.name)}</strong><small>${esc(u.email)}</small></div></div></td>
          <td>${UI.roleBadge(u.role)}</td>
          <td class="small">${courseInfo(u)}</td>
          <td class="small">${fmtDate(u.createdAt)}</td>
          <td class="small text-muted-x">${u.lastLogin ? timeAgo(u.lastLogin) : 'Never'}</td>
          <td>${u.role === 'admin' ? '<span class="badge badge-soft green">Active</span>' : `<div class="form-check form-switch status-switch m-0"><input class="form-check-input" type="checkbox" role="switch" data-status="${u.id}" ${u.active !== false ? 'checked' : ''} aria-label="Account active for ${esc(u.name)}"></div>`}</td>
          <td><div class="table-actions">
            <button class="btn btn-soft" data-view="${u.id}" title="View details" aria-label="View ${esc(u.name)}"><i class="bi bi-eye"></i></button>
            ${u.role !== 'admin' ? `<button class="btn btn-soft" data-edit="${u.id}" title="Edit" aria-label="Edit ${esc(u.name)}"><i class="bi bi-pencil"></i></button>
            <button class="btn btn-outline-danger" data-del="${u.id}" title="Delete" aria-label="Delete ${esc(u.name)}"><i class="bi bi-trash"></i></button>` : ''}
          </div></td>
        </tr>`).join('') : `<tr><td colspan="7">${UI.empty('person-x', 'No users found', 'Try another search or filter.')}</td></tr>`;
      stats();
    }

    function userForm(u = null) {
      const m = UI.modal({
        title: u ? 'Edit user' : 'Add new user',
        body: `<form id="userForm" novalidate>
          <div class="mb-3"><label class="form-label" for="ufName">Full name *</label><input id="ufName" name="name" class="form-control" required minlength="3" value="${esc(u?.name || '')}"><div class="invalid-feedback">Enter at least 3 characters.</div></div>
          <div class="mb-3"><label class="form-label" for="ufEmail">Email *</label><input id="ufEmail" name="email" type="email" class="form-control" required value="${esc(u?.email || '')}"><div class="invalid-feedback">Enter a valid email address.</div></div>
          <div class="row g-3">
            <div class="col-sm-6"><label class="form-label" for="ufRole">Role *</label><select id="ufRole" name="role" class="form-select" ${u ? 'disabled' : ''}><option value="student" ${u?.role === 'student' ? 'selected' : ''}>Student</option><option value="teacher" ${u?.role === 'teacher' ? 'selected' : ''}>Teacher</option></select></div>
            <div class="col-sm-6"><label class="form-label" for="ufPw">${u ? 'New password' : 'Password *'}</label><input id="ufPw" name="password" type="text" class="form-control" ${u ? '' : 'required'} minlength="6" placeholder="${u ? 'Leave blank to keep' : 'Min. 6 characters'}"><div class="invalid-feedback">At least 6 characters.</div></div>
          </div>
          <div class="alert alert-danger d-none mt-3 mb-0" id="ufError"></div>
        </form>`,
        footer: `<button class="btn btn-soft" data-bs-dismiss="modal">${t('cancel')}</button><button class="btn btn-gradient" id="ufSave">${u ? 'Save changes' : 'Create user'}</button>`,
      });
      m.el.querySelector('#ufSave').addEventListener('click', () => {
        const f = m.el.querySelector('#userForm');
        const err = m.el.querySelector('#ufError');
        if (!f.checkValidity()) { f.classList.add('was-validated'); return; }
        const email = f.email.value.trim().toLowerCase();
        if (Store.all('users').some((x) => x.email.toLowerCase() === email && x.id !== u?.id)) { err.textContent = 'Another account already uses this email.'; err.classList.remove('d-none'); return; }
        if (u) {
          const patch = { name: f.name.value.trim(), email };
          if (f.password.value) patch.password = f.password.value;
          Store.update('users', u.id, patch);
          log(`${admin.name} updated the account of ${patch.name}`);
          toast('User updated.', 'success');
        } else {
          Store.insert('users', { id: uid('u'), name: f.name.value.trim(), email, password: f.password.value, role: f.role.value, active: true, createdAt: now() });
          log(`${admin.name} added ${f.role.value} ${f.name.value.trim()}`);
          toast('User created.', 'success');
        }
        m.close();
        render();
      });
    }

    function viewUser(u) {
      let body = `<div class="d-flex align-items-center gap-3 mb-4">${UI.avatar(u, '')}<div><h5 class="mb-0">${esc(u.name)}</h5><small class="text-muted-x">${esc(u.email)}</small></div><span class="ms-auto">${UI.roleBadge(u.role)}</span></div>
        <div class="row g-2 small mb-4"><div class="col-6"><span class="text-muted-x">Joined</span><br><strong>${fmtDate(u.createdAt)}</strong></div><div class="col-6"><span class="text-muted-x">Last sign-in</span><br><strong>${u.lastLogin ? fmtDateTime(u.lastLogin) : 'Never'}</strong></div></div>`;
      if (u.role === 'student') {
        const list = Store.where('enrollments', (e) => e.studentId === u.id);
        const res = Store.where('results', (r) => r.studentId === u.id);
        body += `<h6>Course enrollments (${list.length})</h6>${list.length ? `<ul class="list-x mb-4">${list.map((e) => { const c = Data.course(e.courseId); const p = Data.progress(e); return `<li><span class="grow"><span class="title small">${esc(c?.title || 'Deleted course')}</span>${UI.progress(p, p === 100 ? 'success' : '')}<small>Enrolled ${fmtDate(e.enrolledAt)}</small></span><strong class="small">${p}%</strong></li>`; }).join('')}</ul>` : '<p class="text-muted-x small">Not enrolled in any course.</p>'}
          <h6>Assessment attempts (${res.length})</h6><p class="small text-muted-x mb-0">Average score: <strong class="text-reset">${avg(res.map((r) => r.percent))}%</strong></p>`;
      } else if (u.role === 'teacher') {
        const list = Store.where('courses', (c) => c.teacherId === u.id);
        body += `<h6>Courses (${list.length})</h6>${list.length ? `<ul class="list-x">${list.map((c) => `<li>${UI.thumb(c, 'sm')}<span class="grow"><span class="title small">${esc(c.title)}</span><small>${Data.studentCount(c.id)} students · ${c.lessons.length} lessons</small></span></li>`).join('')}</ul>` : '<p class="text-muted-x small mb-0">No courses yet.</p>'}`;
      }
      UI.modal({ title: 'User details', body });
    }

    function deleteUser(u) {
      if (u.role === 'teacher' && Store.where('courses', (c) => c.teacherId === u.id).length) {
        toast('This teacher still owns courses. Reassign or delete those courses first.', 'warning');
        return;
      }
      if (!w.confirm(`Delete ${u.name}? All of their enrollments, results, submissions and feedback will also be removed.`)) return;
      Store.remove('users', u.id);
      ['enrollments', 'results', 'submissions', 'feedback'].forEach((c) => Store.removeWhere(c, (x) => x.studentId === u.id));
      const favs = Store.get('favourites', {}); delete favs[u.id]; Store.set('favourites', favs);
      log(`${admin.name} deleted the account of ${u.name}`);
      toast('User deleted.', 'success');
      render();
    }

    $$('[data-role]').forEach((b) => b.addEventListener('click', () => {
      state.role = b.dataset.role;
      $$('[data-role]').forEach((x) => x.classList.toggle('active', x === b));
      render();
    }));
    $('#userSearch').addEventListener('input', (e) => { state.q = e.target.value; render(); });
    $('#statusFilter').addEventListener('change', (e) => { state.status = e.target.value; render(); });
    $('#addUser').addEventListener('click', () => userForm());
    $('#exportUsers').addEventListener('click', () => {
      const rows = [['Name', 'Email', 'Role', 'Status', 'Joined', 'Courses']].concat(Store.all('users').map((u) => [u.name, u.email, u.role, u.active === false ? 'Inactive' : 'Active', fmtDate(u.createdAt), courseInfo(u)]));
      UI.csv('lms-users.csv', rows);
    });
    $('#userRows').addEventListener('click', (e) => {
      const b = e.target.closest('[data-view],[data-edit],[data-del]');
      if (!b) return;
      const u = Data.user(b.dataset.view || b.dataset.edit || b.dataset.del);
      if (!u) return;
      if (b.dataset.view) viewUser(u);
      else if (b.dataset.edit) userForm(u);
      else deleteUser(u);
    });
    $('#userRows').addEventListener('change', (e) => {
      const sw = e.target.closest('[data-status]');
      if (!sw) return;
      const u = Store.update('users', sw.dataset.status, { active: sw.checked });
      log(`${admin.name} ${sw.checked ? 'activated' : 'deactivated'} ${u.name}`);
      toast(`${u.name} is now ${sw.checked ? 'active' : 'inactive'}.`, sw.checked ? 'success' : 'warning');
      stats();
    });
    render();
    if (LMS.param('add')) userForm();
  });

  /* ---------- Page: reports (Admin + Teacher) ---------- */
  LMS.page('reports', (user) => {
    const page = $('#page');
    const isAdmin = user.role === 'admin';
    const courses = Data.coursesFor(user);
    const courseIds = courses.map((c) => c.id);
    const enr = Store.where('enrollments', (e) => courseIds.includes(e.courseId));
    const quizzes = Store.where('quizzes', (q) => courseIds.includes(q.courseId));
    const results = Store.where('results', (r) => quizzes.some((q) => q.id === r.quizId));
    const fb = Store.where('feedback', (f) => courseIds.includes(f.courseId));
    const completion = enr.length ? Math.round((enr.filter((e) => e.completed).length / enr.length) * 100) : 0;
    const quizAvg = avg(results.filter((r) => quizzes.find((q) => q.id === r.quizId)?.type === 'quiz').map((r) => r.percent));
    const examAvg = avg(results.filter((r) => quizzes.find((q) => q.id === r.quizId)?.type === 'exam').map((r) => r.percent));

    page.innerHTML = `
      <div class="page-head">
        <div><h2>${isAdmin ? 'Reports & statistics' : 'Student progress & results'}</h2><p class="text-muted-x">${isAdmin ? 'Portal-wide enrollment, progress and assessment insights.' : 'Track how students are doing in your courses.'}</p></div>
        <div class="d-flex gap-2">
          <button class="btn btn-soft" id="exportProgress"><i class="bi bi-download me-1"></i>Export progress</button>
          <button class="btn btn-soft" onclick="window.print()"><i class="bi bi-printer me-1"></i>Print</button>
        </div>
      </div>
      <div class="row g-3 mb-4">
        ${UI.stat('journal-check', 'Enrollments', enr.length, 'primary', `${courses.length} courses`)}
        ${UI.stat('trophy', 'Completion rate', `${completion}%`, 'success', `${enr.filter((e) => e.completed).length} completed`)}
        ${UI.stat('patch-question', 'Avg. quiz score', `${quizAvg}%`, 'secondary')}
        ${UI.stat('journal-text', 'Avg. exam score', `${examAvg}%`, 'warning', `${fb.length} reviews`)}
      </div>
      <div class="row g-4 mb-4">
        <div class="col-xl-8"><div class="card-x p-4 h-100"><div class="card-head"><h3>Enrollments & average progress by course</h3></div><div class="chart-box"><canvas id="chartCourses" aria-label="Enrollments by course chart" role="img"></canvas></div></div></div>
        <div class="col-xl-4"><div class="card-x p-4 h-100"><div class="card-head"><h3>${isAdmin ? 'Users by role' : 'Score distribution'}</h3></div><div class="chart-box sm"><canvas id="chartSide" role="img" aria-label="Distribution chart"></canvas></div></div></div>
        ${isAdmin ? '<div class="col-12"><div class="card-x p-4"><div class="card-head"><h3>Registrations — last 6 months</h3></div><div class="chart-box sm"><canvas id="chartReg" role="img" aria-label="Registrations chart"></canvas></div></div></div>' : ''}
      </div>
      <div class="card-x p-3 p-md-4 mb-4">
        <div class="card-head flex-wrap"><h3>Student progress</h3>
          <div class="d-flex gap-2"><select class="form-select form-select-sm w-auto" id="progCourse" aria-label="Filter by course">${UI.courseOptions(courses, '', 'All courses')}</select></div></div>
        <div class="table-wrap"><table class="table table-hover"><thead><tr><th>Student</th><th>Course</th><th style="min-width:160px">Progress</th><th>Lessons</th><th>Enrolled</th><th>Status</th></tr></thead><tbody id="progRows"></tbody></table></div>
      </div>
      <div class="card-x p-3 p-md-4">
        <div class="card-head flex-wrap"><h3>Quiz & exam results</h3>
          <select class="form-select form-select-sm w-auto" id="resType" aria-label="Filter by type"><option value="">Quizzes & exams</option><option value="quiz">Quizzes only</option><option value="exam">Exams only</option></select></div>
        <div class="table-wrap"><table class="table table-hover"><thead><tr><th>Student</th><th>Assessment</th><th>Type</th><th>Score</th><th>Result</th><th>Date</th></tr></thead><tbody id="resRows"></tbody></table></div>
      </div>`;

    function progressRows(courseId) {
      return enr.filter((e) => !courseId || e.courseId === courseId).map((e) => ({ e, s: Data.user(e.studentId), c: Data.course(e.courseId), p: Data.progress(e) }))
        .filter((x) => x.s && x.c).sort((a, b) => b.p - a.p);
    }
    function renderProgress() {
      const rows = progressRows($('#progCourse').value);
      $('#progRows').innerHTML = rows.length ? rows.map(({ e, s, c, p }) => `<tr>
        <td><div class="user-cell">${UI.avatar(s)}<div><strong>${esc(s.name)}</strong><small>${esc(s.email)}</small></div></div></td>
        <td class="small">${esc(c.title)}</td>
        <td><div class="d-flex align-items-center gap-2">${UI.progress(p, p === 100 ? 'success' : '')}<small class="fw-bold">${p}%</small></div></td>
        <td class="small">${(e.completedLessons || []).filter((id) => c.lessons.some((l) => l.id === id)).length}/${c.lessons.length}</td>
        <td class="small">${fmtDate(e.enrolledAt)}</td>
        <td>${p === 100 ? '<span class="badge badge-soft green">Completed</span>' : p > 0 ? '<span class="badge badge-soft">In progress</span>' : '<span class="badge badge-soft gray">Not started</span>'}</td></tr>`).join('')
        : `<tr><td colspan="6">${UI.empty('graph-down', 'No enrollments yet')}</td></tr>`;
    }
    function renderResults() {
      const type = $('#resType').value;
      const rows = results.map((r) => ({ r, q: quizzes.find((x) => x.id === r.quizId), s: Data.user(r.studentId) }))
        .filter((x) => x.q && x.s && (!type || x.q.type === type)).sort((a, b) => new Date(b.r.takenAt) - new Date(a.r.takenAt));
      $('#resRows').innerHTML = rows.length ? rows.map(({ r, q, s }) => `<tr>
        <td><div class="user-cell">${UI.avatar(s)}<div><strong>${esc(s.name)}</strong></div></div></td>
        <td class="small">${esc(q.title)}<br><small class="text-muted-x">${esc(Data.course(q.courseId)?.title || '')}</small></td>
        <td><span class="badge badge-soft ${q.type === 'exam' ? 'purple' : ''}">${q.type === 'exam' ? 'Exam' : 'Quiz'}</span></td>
        <td class="fw-bold">${r.score}/${r.total} <small class="text-muted-x">(${r.percent}%)</small></td>
        <td>${r.percent >= (q.passMark || 50) ? '<span class="badge badge-soft green">Pass</span>' : '<span class="badge badge-soft red">Fail</span>'}</td>
        <td class="small">${fmtDateTime(r.takenAt)}</td></tr>`).join('') : `<tr><td colspan="6">${UI.empty('clipboard-data', 'No attempts yet')}</td></tr>`;
    }
    $('#progCourse').addEventListener('change', renderProgress);
    $('#resType').addEventListener('change', renderResults);
    $('#exportProgress').addEventListener('click', () => {
      const rows = [['Student', 'Email', 'Course', 'Progress %', 'Enrolled', 'Status']].concat(progressRows('').map(({ e, s, c, p }) => [s.name, s.email, c.title, p, fmtDate(e.enrolledAt), p === 100 ? 'Completed' : p ? 'In progress' : 'Not started']));
      UI.csv('lms-student-progress.csv', rows);
    });
    renderProgress();
    renderResults();

    /* Charts (Chart.js) */
    if (!w.Chart) { $$('.chart-box').forEach((b) => { b.innerHTML = '<p class="text-muted-x small">Charts need an internet connection to load Chart.js.</p>'; }); return; }
    const charts = [];
    function drawCharts() {
      charts.forEach((c) => c.destroy());
      charts.length = 0;
      const css = getComputedStyle(d.documentElement);
      const text = css.getPropertyValue('--muted').trim();
      const grid = css.getPropertyValue('--border').trim();
      w.Chart.defaults.color = text;
      w.Chart.defaults.font.family = css.getPropertyValue('--font');
      const short = (s) => (s.length > 22 ? `${s.slice(0, 20)}…` : s);

      charts.push(new w.Chart($('#chartCourses'), {
        type: 'bar',
        data: {
          labels: courses.map((c) => short(c.title)),
          datasets: [
            { label: 'Students', data: courses.map((c) => enr.filter((e) => e.courseId === c.id).length), backgroundColor: '#3B82F6', borderRadius: 8, yAxisID: 'y' },
            { label: 'Avg. progress %', data: courses.map((c) => avg(enr.filter((e) => e.courseId === c.id).map((e) => Data.progress(e)))), backgroundColor: '#8B5CF6', borderRadius: 8, yAxisID: 'y1' },
          ],
        },
        options: {
          responsive: true, maintainAspectRatio: false,
          scales: { x: { grid: { display: false } }, y: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: grid }, title: { display: true, text: 'Students' } }, y1: { beginAtZero: true, max: 100, position: 'right', grid: { display: false }, title: { display: true, text: 'Progress %' } } },
          plugins: { legend: { position: 'bottom' } },
        },
      }));

      if (isAdmin) {
        const users = Store.all('users');
        charts.push(new w.Chart($('#chartSide'), {
          type: 'doughnut',
          data: { labels: ['Students', 'Teachers', 'Admins'], datasets: [{ data: ['student', 'teacher', 'admin'].map((r) => users.filter((u) => u.role === r).length), backgroundColor: ['#3B82F6', '#8B5CF6', '#F59E0B'], borderWidth: 0 }] },
          options: { responsive: true, maintainAspectRatio: false, cutout: '68%', plugins: { legend: { position: 'bottom' } } },
        }));
        const months = [...Array(6)].map((_, i) => { const dt = new Date(); dt.setDate(1); dt.setMonth(dt.getMonth() - (5 - i)); return dt; });
        const count = (role) => months.map((m) => users.filter((u) => u.role === role && new Date(u.createdAt).getMonth() === m.getMonth() && new Date(u.createdAt).getFullYear() === m.getFullYear()).length);
        charts.push(new w.Chart($('#chartReg'), {
          type: 'line',
          data: { labels: months.map((m) => m.toLocaleDateString(undefined, { month: 'short', year: '2-digit' })), datasets: [
            { label: 'Students', data: count('student'), borderColor: '#3B82F6', backgroundColor: 'rgba(59,130,246,.15)', fill: true, tension: .3, cubicInterpolationMode: 'monotone' },
            { label: 'Teachers', data: count('teacher'), borderColor: '#8B5CF6', backgroundColor: 'rgba(139,92,246,.12)', fill: true, tension: .3, cubicInterpolationMode: 'monotone' },
          ] },
          options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: grid } }, x: { grid: { display: false } } }, plugins: { legend: { position: 'bottom' } } },
        }));
      } else {
        const bands = [[0, 49], [50, 69], [70, 89], [90, 100]];
        charts.push(new w.Chart($('#chartSide'), {
          type: 'doughnut',
          data: { labels: ['Below 50%', '50–69%', '70–89%', '90–100%'], datasets: [{ data: bands.map(([a, b]) => results.filter((r) => r.percent >= a && r.percent <= b).length), backgroundColor: ['#EF4444', '#F59E0B', '#3B82F6', '#22C55E'], borderWidth: 0 }] },
          options: { responsive: true, maintainAspectRatio: false, cutout: '68%', plugins: { legend: { position: 'bottom' } } },
        }));
      }
    }
    drawCharts();
    w.addEventListener('themechange', drawCharts);
  });
})(window, document);
