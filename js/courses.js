/* =============================================================
   LMS Portal — courses.js
   Pages: home (featured courses), courses (browse / search /
   filter / enroll / favourite / copy), course-details and
   create-course (create & edit, Admin + Teacher).
   ============================================================= */
(function (w, d) {
  'use strict';
  const { Store, Data, UI, esc, toast, t, $, $$, param, fmtDate, copyText, uid, now, log } = LMS;

  const CATEGORIES = ['Web Development', 'Programming', 'Data Science', 'Design', 'Business', 'Cloud Computing', 'Mobile Development', 'Cyber Security'];
  const LEVELS = ['Beginner', 'Intermediate', 'Advanced'];
  const ICONS = ['code-slash', 'braces', 'bar-chart-line', 'palette', 'briefcase', 'cloud', 'cpu', 'phone', 'shield-lock', 'grid-1x2', 'database', 'camera-reels', 'translate', 'calculator'];
  const COLORS = [['#3B82F6', '#8B5CF6'], ['#06B6D4', '#3B82F6'], ['#22C55E', '#0EA5E9'], ['#F59E0B', '#EF4444'], ['#EC4899', '#8B5CF6'], ['#14B8A6', '#22C55E'], ['#6366F1', '#A855F7'], ['#F97316', '#EAB308']];

  const categories = () => [...new Set([...CATEGORIES, ...Store.all('courses').map((c) => c.category)])].sort();

  /* ---------- Course card ---------- */
  function card(c, user) {
    const isStudent = user?.role === 'student';
    const enr = isStudent ? Data.enrollment(user.id, c.id) : null;
    const pct = Data.progress(enr);
    const fav = isStudent && Data.favourites(user.id).includes(c.id);
    const canEdit = user && (user.role === 'admin' || (user.role === 'teacher' && c.teacherId === user.id));
    const link = user ? `course-details.html?id=${c.id}` : 'login.html';

    let actions;
    if (!user) actions = `<a href="login.html?next=${encodeURIComponent(`course-details.html?id=${c.id}`)}" class="btn btn-gradient btn-sm flex-grow-1">Sign in to enroll</a>`;
    else if (isStudent) {
      actions = enr
        ? `<a href="video-lessons.html?course=${c.id}" class="btn btn-gradient btn-sm flex-grow-1"><i class="bi bi-play-fill"></i> ${pct === 100 ? 'Review' : t('continue')}</a>`
        : `<button type="button" class="btn btn-gradient btn-sm flex-grow-1" data-enroll="${c.id}"><i class="bi bi-plus-lg"></i> ${t('enroll')}</button>`;
    } else if (canEdit) {
      actions = `<a href="create-course.html?id=${c.id}" class="btn btn-soft btn-sm flex-grow-1"><i class="bi bi-pencil"></i> ${t('edit')}</a>
        <button type="button" class="btn btn-outline-danger btn-sm" data-delete="${c.id}" aria-label="Delete ${esc(c.title)}" title="Delete"><i class="bi bi-trash"></i></button>`;
    } else actions = `<a href="${link}" class="btn btn-soft btn-sm flex-grow-1">${t('viewDetails')}</a>`;

    return `<article class="course-card fade-up">
      <a href="${link}" class="course-thumb-link" tabindex="-1" aria-hidden="true">${UI.thumb(c)}<span class="badge badge-level">${esc(c.level)}</span></a>
      <div class="course-body">
        <div class="d-flex justify-content-between align-items-center mb-2">
          <span class="badge badge-soft">${esc(c.category)}</span>
          ${isStudent ? `<button type="button" class="btn-fav ${fav ? 'active' : ''}" data-fav="${c.id}" aria-pressed="${fav}" aria-label="${fav ? 'Remove from' : 'Add to'} favourites"><i class="bi bi-heart${fav ? '-fill' : ''}"></i></button>` : ''}
        </div>
        <h3 class="course-title"><a href="${link}">${esc(c.title)}</a></h3>
        <p class="course-teacher"><i class="bi bi-person-video3 me-1"></i>${esc(Data.teacherName(c.teacherId))}</p>
        <div class="course-meta">
          <span><i class="bi bi-collection-play"></i> ${c.lessons.length} lessons</span>
          <span><i class="bi bi-clock"></i> ${esc(c.duration)}</span>
          <span><i class="bi bi-people"></i> ${Data.studentCount(c.id)}</span>
          ${UI.stars(Data.rating(c.id))}
        </div>
        ${enr ? `<div class="mt-3"><div class="d-flex justify-content-between small mb-1"><span class="text-muted-x">Progress</span><strong>${pct}%</strong></div>${UI.progress(pct, pct === 100 ? 'success' : '')}</div>` : ''}
        <div class="course-actions">${actions}
          ${user ? `<button type="button" class="btn btn-outline-secondary btn-sm" data-copy="${c.id}" title="Copy course details" aria-label="Copy course details"><i class="bi bi-clipboard"></i></button>` : ''}
        </div>
      </div>
    </article>`;
  }

  function copyDetails(id) {
    const c = Data.course(id);
    if (!c) return;
    const base = w.location.href.replace(/[^/]*$/, '');
    const text = [
      `📘 ${c.title}`,
      `Category: ${c.category} · Level: ${c.level}`,
      `Instructor: ${Data.teacherName(c.teacherId)}`,
      `Duration: ${c.duration} · Lessons: ${c.lessons.length}`,
      '',
      c.description,
      '',
      `Lessons:\n${c.lessons.map((l, i) => `  ${i + 1}. ${l.title} (${l.duration})`).join('\n')}`,
      '',
      `Link: ${base}course-details.html?id=${c.id}`,
    ].join('\n');
    copyText(text).then(() => toast('Course details copied to clipboard.', 'success')).catch(() => toast('Copy failed — your browser blocked clipboard access.', 'danger'));
  }

  function deleteCourse(id, done) {
    const c = Data.course(id);
    if (!c) return;
    if (!w.confirm(`Delete "${c.title}"?\n\nThis also removes its enrollments, quizzes, exams, assignments and feedback. This cannot be undone.`)) return;
    Data.deleteCourse(id);
    log(`${LMS.user.name} deleted the course "${c.title}"`);
    toast('Course deleted.', 'success');
    done();
  }

  /** Delegated click handling for course card actions. */
  function bindActions(root, user, refresh) {
    root.addEventListener('click', (e) => {
      const b = e.target.closest('[data-enroll],[data-fav],[data-copy],[data-delete]');
      if (!b) return;
      e.preventDefault();
      if (b.dataset.enroll) {
        Data.enroll(user.id, b.dataset.enroll);
        toast('Enrolled successfully! Your course is ready in Video Lessons.', 'success');
        refresh();
      } else if (b.dataset.fav) {
        const on = Data.toggleFav(user.id, b.dataset.fav);
        toast(on ? 'Added to favourites.' : 'Removed from favourites.', on ? 'success' : 'primary');
        refresh();
      } else if (b.dataset.copy) copyDetails(b.dataset.copy);
      else if (b.dataset.delete) deleteCourse(b.dataset.delete, refresh);
    });
  }

  /* ---------- Page: home (index.html) ---------- */
  LMS.page('home', (user) => {
    const courses = Store.all('courses');
    const users = Store.all('users');
    const stats = {
      courses: courses.length,
      students: users.filter((u) => u.role === 'student').length,
      teachers: users.filter((u) => u.role === 'teacher').length,
      lessons: courses.reduce((s, c) => s + c.lessons.length, 0),
    };
    $$('[data-stat]').forEach((el) => {
      const target = stats[el.dataset.stat] || 0;
      let n = 0;
      const step = Math.max(1, Math.ceil(target / 30));
      const tick = () => { n = Math.min(target, n + step); el.textContent = n; if (n < target) requestAnimationFrame(tick); };
      tick();
    });

    const grid = $('#featured');
    const render = () => {
      const top = [...Store.all('courses')].sort((a, b) => Data.studentCount(b.id) - Data.studentCount(a.id)).slice(0, 6);
      grid.innerHTML = top.map((c) => `<div class="col-md-6 col-lg-4">${card(c, user)}</div>`).join('');
    };
    render();
    if (user) bindActions(grid, user, render);

    // Navbar state when already signed in
    if (user) {
      $$('[data-guest]').forEach((el) => el.classList.add('d-none'));
      $$('[data-auth]').forEach((el) => { el.classList.remove('d-none'); if (el.tagName === 'A') el.href = LMS.Auth.home(user.role); });
    }

    $('#heroSearch')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const q = e.target.q.value.trim();
      const dest = `courses.html${q ? `?q=${encodeURIComponent(q)}` : ''}`;
      w.location.href = user ? dest : `login.html?next=${encodeURIComponent(dest)}`;
    });
  });

  /* ---------- Page: courses ---------- */
  LMS.page('courses', (user) => {
    const page = $('#page');
    const tabs = user.role === 'student'
      ? [['all', 'All courses'], ['enrolled', 'My learning'], ['fav', 'Favourites']]
      : user.role === 'teacher' ? [['mine', 'My courses'], ['all', 'All courses']] : [['all', 'All courses']];
    const state = { q: param('q') || '', cat: param('cat') || '', sort: 'new', tab: tabs.some((x) => x[0] === param('tab')) ? param('tab') : tabs[0][0] };

    page.innerHTML = `
      <div class="page-head">
        <div><h2>${t('nav.courses')}</h2><p class="text-muted-x">Browse the catalogue, search by name and filter by category.</p></div>
        ${user.role !== 'student' ? `<a href="create-course.html" class="btn btn-gradient"><i class="bi bi-plus-lg me-1"></i>${t('nav.addCourse')}</a>` : ''}
      </div>
      <div class="card-x p-3 mb-4">
        <div class="row g-2 align-items-center">
          <div class="col-lg-5"><label class="visually-hidden" for="q">Search courses</label><div class="input-icon"><i class="bi bi-search"></i><input type="search" id="q" class="form-control" placeholder="${esc(t('searchCourses'))}" value="${esc(state.q)}" autocomplete="off"></div></div>
          <div class="col-6 col-lg-3"><label class="visually-hidden" for="cat">Category</label><select id="cat" class="form-select"><option value="">${t('allCategories')}</option>${categories().map((c) => `<option ${c === state.cat ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></div>
          <div class="col-6 col-lg-2"><label class="visually-hidden" for="sort">Sort by</label><select id="sort" class="form-select"><option value="new">Newest</option><option value="popular">Most popular</option><option value="rating">Top rated</option><option value="az">Title A–Z</option></select></div>
          <div class="col-lg-2 text-lg-end small text-muted-x" id="count" aria-live="polite"></div>
        </div>
        <ul class="nav nav-pills pills-x mt-3" role="tablist">
          ${tabs.map(([k, label]) => `<li class="nav-item" role="presentation"><button type="button" class="nav-link ${k === state.tab ? 'active' : ''}" data-tab="${k}" role="tab" aria-selected="${k === state.tab}">${label}</button></li>`).join('')}
        </ul>
      </div>
      <div class="row g-4" id="grid"></div>`;

    const grid = $('#grid');
    function render() {
      const favs = user.role === 'student' ? Data.favourites(user.id) : [];
      const q = state.q.toLowerCase();
      let list = Store.all('courses').filter((c) => (!q || c.title.toLowerCase().includes(q)) && (!state.cat || c.category === state.cat));
      if (state.tab === 'enrolled') list = list.filter((c) => Data.enrollment(user.id, c.id));
      if (state.tab === 'fav') list = list.filter((c) => favs.includes(c.id));
      if (state.tab === 'mine') list = list.filter((c) => c.teacherId === user.id);
      const sorters = {
        new: (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
        popular: (a, b) => Data.studentCount(b.id) - Data.studentCount(a.id),
        rating: (a, b) => Data.rating(b.id) - Data.rating(a.id),
        az: (a, b) => a.title.localeCompare(b.title),
      };
      list.sort(sorters[state.sort]);
      $('#count').textContent = `${list.length} course${list.length === 1 ? '' : 's'} found`;
      grid.innerHTML = list.length
        ? list.map((c) => `<div class="col-sm-6 col-xl-4">${card(c, user)}</div>`).join('')
        : `<div class="col-12"><div class="card-x">${UI.empty('search', 'No courses found', state.tab === 'fav' ? 'Tap the heart on any course to save it here.' : 'Try a different search term or category.')}</div></div>`;
    }

    $('#q').addEventListener('input', (e) => { state.q = e.target.value; render(); });
    $('#cat').addEventListener('change', (e) => { state.cat = e.target.value; render(); });
    $('#sort').addEventListener('change', (e) => { state.sort = e.target.value; render(); });
    $$('[data-tab]').forEach((b) => b.addEventListener('click', () => {
      state.tab = b.dataset.tab;
      $$('[data-tab]').forEach((x) => { x.classList.toggle('active', x === b); x.setAttribute('aria-selected', String(x === b)); });
      render();
    }));
    bindActions(grid, user, render);
    render();
  });

  /* ---------- Page: course details ---------- */
  LMS.page('course-details', (user) => {
    const page = $('#page');
    const render = () => {
      const c = Data.course(param('id'));
      if (!c) {
        page.innerHTML = `<div class="card-x">${UI.empty('emoji-frown', 'Course not found', 'It may have been removed.', '<a href="courses.html" class="btn btn-gradient">Browse courses</a>')}</div>`;
        return;
      }
      const isStudent = user.role === 'student';
      const enr = isStudent ? Data.enrollment(user.id, c.id) : null;
      const pct = Data.progress(enr);
      const canEdit = user.role === 'admin' || c.teacherId === user.id;
      const fav = isStudent && Data.favourites(user.id).includes(c.id);
      const rating = Data.rating(c.id);
      const reviews = Store.where('feedback', (f) => f.courseId === c.id).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      const assessments = Store.where('quizzes', (q) => q.courseId === c.id);
      const canWatch = !isStudent || enr;
      if (isStudent) Data.addRecent(user.id, c.id);

      let actions = '';
      if (isStudent) {
        actions = enr
          ? `<a href="video-lessons.html?course=${c.id}" class="btn btn-light fw-bold"><i class="bi bi-play-fill me-1"></i>${pct === 100 ? 'Review course' : 'Continue learning'}</a>`
          : `<button class="btn btn-light fw-bold" data-enroll="${c.id}"><i class="bi bi-plus-lg me-1"></i>Enroll now — free</button>`;
        actions += `<button class="btn btn-outline-light" data-fav="${c.id}" aria-pressed="${fav}"><i class="bi bi-heart${fav ? '-fill' : ''} me-1"></i>${fav ? 'Favourited' : 'Favourite'}</button>`;
      } else if (canEdit) {
        actions = `<a href="create-course.html?id=${c.id}" class="btn btn-light fw-bold"><i class="bi bi-pencil me-1"></i>Edit course</a>
          <a href="study-materials.html?course=${c.id}" class="btn btn-outline-light"><i class="bi bi-folder-plus me-1"></i>Materials</a>`;
      }
      actions += `<button class="btn btn-outline-light" data-copy="${c.id}"><i class="bi bi-clipboard me-1"></i>Copy details</button>`;

      const students = !isStudent ? Store.where('enrollments', (e) => e.courseId === c.id) : [];

      page.innerHTML = `
        <a href="courses.html" class="back-link"><i class="bi bi-arrow-left"></i> Back to courses</a>
        <section class="welcome-banner" style="background:linear-gradient(135deg, ${esc(c.color?.[0] || '#3B82F6')}, ${esc(c.color?.[1] || '#8B5CF6')})">
          <div class="row g-4 align-items-center position-relative" style="z-index:1">
            <div class="col-lg-8">
              <div class="d-flex flex-wrap gap-2 mb-2"><span class="badge bg-light text-dark">${esc(c.category)}</span><span class="badge bg-dark bg-opacity-25">${esc(c.level)}</span></div>
              <h2 class="mb-2">${esc(c.title)}</h2>
              <p class="mb-3">${esc(c.description)}</p>
              <div class="d-flex flex-wrap gap-3 small mb-4">
                <span><i class="bi bi-person-video3 me-1"></i>${esc(Data.teacherName(c.teacherId))}</span>
                <span><i class="bi bi-collection-play me-1"></i>${c.lessons.length} lessons</span>
                <span><i class="bi bi-clock me-1"></i>${esc(c.duration)}</span>
                <span><i class="bi bi-people me-1"></i>${Data.studentCount(c.id)} students</span>
                <span><i class="bi bi-star-fill me-1"></i>${rating ? rating.toFixed(1) : 'New'} (${reviews.length} reviews)</span>
              </div>
              <div class="d-flex flex-wrap gap-2" id="detailActions">${actions}</div>
            </div>
            <div class="col-lg-4 d-none d-lg-block text-center" style="font-size:7rem;opacity:.9"><i class="bi bi-${esc(c.icon || 'book')}"></i></div>
          </div>
        </section>

        <div class="row g-4">
          <div class="col-lg-8">
            <div class="card-x p-4 mb-4">
              <div class="card-head"><h3><i class="bi bi-list-ol me-2 text-primary"></i>Course content</h3><small class="text-muted-x">${c.lessons.length} lessons · ${esc(c.duration)}</small></div>
              <ul class="list-x">
                ${c.lessons.map((l, i) => {
                  const done = enr && (enr.completedLessons || []).includes(l.id);
                  const inner = `<span class="lesson-num">${done ? '<i class="bi bi-check-lg text-success"></i>' : i + 1}</span>
                    <span class="grow"><span class="title">${esc(l.title)}</span><small><i class="bi bi-${LMS.youTubeId(l.videoUrl) ? 'youtube' : 'play-circle'} me-1"></i>${esc(l.duration)}</small></span>
                    <i class="bi bi-${canWatch ? 'chevron-right' : 'lock'} text-muted-x"></i>`;
                  return `<li>${canWatch ? `<a class="d-flex align-items-center gap-3 w-100 text-reset" href="video-lessons.html?course=${c.id}&lesson=${l.id}">${inner}</a>` : `<span class="d-flex align-items-center gap-3 w-100" title="Enroll to unlock">${inner}</span>`}</li>`;
                }).join('') || '<li class="text-muted-x">No lessons added yet.</li>'}
              </ul>
            </div>
            <div class="card-x p-4">
              <div class="card-head"><h3><i class="bi bi-chat-quote me-2 text-primary"></i>Student reviews</h3>${isStudent && enr ? '<a href="feedback.html">Write a review</a>' : ''}</div>
              ${reviews.length ? reviews.map((f) => { const s = Data.user(f.studentId); return `<div class="review-card"><div class="d-flex align-items-center gap-2 mb-2">${UI.avatar(s)}<div><strong class="small d-block">${esc(s?.name || 'Former student')}</strong><small class="text-muted-x">${fmtDate(f.createdAt)}</small></div><span class="ms-auto">${UI.stars(Number(f.rating))}</span></div><p class="mb-0 small">${esc(f.comment)}</p></div>`; }).join('')
                : UI.empty('chat-square-text', 'No reviews yet', 'Be the first to share your experience.')}
            </div>
          </div>

          <div class="col-lg-4">
            ${enr ? `<div class="card-x p-4 mb-4"><h3 class="h6 mb-3">Your progress</h3><div class="d-flex justify-content-between mb-2"><span class="text-muted-x small">${(enr.completedLessons || []).length} of ${c.lessons.length} lessons</span><strong>${pct}%</strong></div>${UI.progress(pct, pct === 100 ? 'success' : '')}
              ${pct === 100 ? '<a href="certificates.html" class="btn btn-soft w-100 mt-3"><i class="bi bi-award me-1 text-warning"></i>View certificate</a>' : `<small class="text-muted-x d-block mt-2">Enrolled ${fmtDate(enr.enrolledAt)}</small>`}</div>` : ''}
            ${!isStudent ? `<div class="card-x p-4 mb-4"><div class="card-head"><h3>Enrolled students</h3><span class="badge badge-soft">${students.length}</span></div>
              ${students.length ? `<ul class="list-x">${students.map((e) => { const s = Data.user(e.studentId); const p = Data.progress(e); return `<li>${UI.avatar(s)}<span class="grow"><span class="title small">${esc(s?.name || 'Unknown')}</span>${UI.progress(p)}</span><strong class="small">${p}%</strong></li>`; }).join('')}</ul>` : '<p class="text-muted-x small mb-0">No students enrolled yet.</p>'}</div>` : ''}
            <div class="card-x p-4 mb-4"><div class="card-head"><h3>Study materials</h3><span class="badge badge-soft">${(c.materials || []).length}</span></div>
              ${(c.materials || []).length ? `<ul class="list-x">${c.materials.map((m) => { const k = LMS.fileKind(m.name); return `<li><span class="file-icon ${k.cls}" style="width:38px;height:38px;font-size:1.1rem"><i class="bi bi-${k.icon}"></i></span><span class="grow"><span class="title small">${esc(m.name)}</span><small>${LMS.fmtSize(m.size)}</small></span></li>`; }).join('')}</ul>
                ${canWatch ? `<a href="study-materials.html?course=${c.id}" class="btn btn-soft btn-sm w-100 mt-2">Open materials</a>` : '<small class="text-muted-x">Enroll to access materials.</small>'}` : '<p class="text-muted-x small mb-0">No materials uploaded yet.</p>'}
            </div>
            <div class="card-x p-4"><div class="card-head"><h3>Quizzes & exams</h3><span class="badge badge-soft">${assessments.length}</span></div>
              ${assessments.length ? `<ul class="list-x">${assessments.map((q) => `<li><span class="stat-icon ${q.type === 'exam' ? 'secondary' : 'primary'}" style="width:38px;height:38px;font-size:1rem"><i class="bi bi-${q.type === 'exam' ? 'journal-text' : 'patch-question'}"></i></span><span class="grow"><a class="title small text-reset" href="${q.type === 'exam' ? 'exams' : 'quiz'}.html">${esc(q.title)}</a><small>${q.questions.length} questions${q.duration ? ` · ${q.duration} min` : ''}</small></span></li>`).join('')}</ul>` : '<p class="text-muted-x small mb-0">No assessments yet.</p>'}
            </div>
          </div>
        </div>`;
    };
    render();
    bindActions(page, user, render);
  });

  /* ---------- Page: create / edit course ---------- */
  LMS.page('create-course', (user) => {
    const page = $('#page');
    const editId = param('id');
    const existing = editId ? Data.course(editId) : null;
    if (editId && (!existing || (user.role === 'teacher' && existing.teacherId !== user.id))) {
      page.innerHTML = `<div class="card-x">${UI.empty('shield-lock', 'Course unavailable', 'This course does not exist or you do not have permission to edit it.', '<a href="courses.html" class="btn btn-gradient">Back to courses</a>')}</div>`;
      return;
    }
    const c = existing || { title: '', category: '', level: 'Beginner', duration: '', description: '', icon: ICONS[0], color: COLORS[0], teacherId: user.role === 'teacher' ? user.id : '', lessons: [] };
    const teachers = Store.where('users', (u) => u.role === 'teacher' && u.active !== false);
    const colorKey = (col) => (col || []).join(',');

    page.innerHTML = `
      <a href="${existing ? `course-details.html?id=${existing.id}` : 'courses.html'}" class="back-link"><i class="bi bi-arrow-left"></i> Back</a>
      <div class="page-head"><div><h2>${existing ? 'Edit course' : 'Create a new course'}</h2><p class="text-muted-x">${existing ? 'Update course information and lessons.' : 'Fill in the details below. You can add study materials, quizzes and assignments after saving.'}</p></div></div>
      <form id="courseForm" novalidate>
        <div class="row g-4">
          <div class="col-xl-8">
            <section class="card-x builder-section">
              <h3><i class="bi bi-info-circle"></i> Basic information</h3>
              <div class="row g-3 mt-1">
                <div class="col-12"><label class="form-label" for="cTitle">Course title *</label><input id="cTitle" name="title" class="form-control" required minlength="5" maxlength="90" value="${esc(c.title)}" placeholder="e.g. Advanced CSS Animations"><div class="invalid-feedback">Enter a title of at least 5 characters.</div></div>
                <div class="col-md-6"><label class="form-label" for="cCat">Category *</label><input id="cCat" name="category" class="form-control" list="catList" required value="${esc(c.category)}" placeholder="Choose or type a category"><datalist id="catList">${categories().map((x) => `<option value="${esc(x)}">`).join('')}</datalist><div class="invalid-feedback">Category is required.</div></div>
                <div class="col-md-3"><label class="form-label" for="cLevel">Level</label><select id="cLevel" name="level" class="form-select">${LEVELS.map((l) => `<option ${l === c.level ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
                <div class="col-md-3"><label class="form-label" for="cDur">Duration *</label><input id="cDur" name="duration" class="form-control" required value="${esc(c.duration)}" placeholder="e.g. 6 hours"><div class="invalid-feedback">Required.</div></div>
                ${user.role === 'admin' ? `<div class="col-12"><label class="form-label" for="cTeacher">Assigned teacher *</label><select id="cTeacher" name="teacherId" class="form-select" required><option value="">Select a teacher</option>${teachers.map((tc) => `<option value="${tc.id}" ${tc.id === c.teacherId ? 'selected' : ''}>${esc(tc.name)} — ${esc(tc.email)}</option>`).join('')}</select><div class="invalid-feedback">Select a teacher.</div></div>` : ''}
                <div class="col-12"><label class="form-label" for="cDesc">Description *</label><textarea id="cDesc" name="description" class="form-control" rows="4" required minlength="30" maxlength="600" placeholder="What will students learn?">${esc(c.description)}</textarea><div class="invalid-feedback">Write at least 30 characters.</div><small class="text-muted-x d-block text-end" id="descCount"></small></div>
              </div>
            </section>

            <section class="card-x builder-section">
              <div class="d-flex justify-content-between align-items-center"><h3 class="mb-0"><i class="bi bi-camera-video"></i> Video lessons</h3><button type="button" class="btn btn-soft btn-sm" id="addLesson"><i class="bi bi-plus-lg me-1"></i>Add lesson</button></div>
              <p class="text-muted-x small mt-2 mb-3">Paste a YouTube link (e.g. https://www.youtube.com/watch?v=…) or a direct .mp4/.webm URL, or select a local file for the demo. Local files are not uploaded — only the file name is saved, and a sample video plays in its place.</p>
              <div id="lessons"></div>
            </section>
          </div>

          <div class="col-xl-4">
            <div class="preview-sticky">
              <section class="card-x builder-section">
                <h3><i class="bi bi-brush"></i> Appearance</h3>
                <label class="form-label mt-2">Icon</label>
                <div class="icon-picker mb-3" role="radiogroup" aria-label="Course icon">${ICONS.map((ic, i) => `<input type="radio" name="icon" id="ic${i}" value="${ic}" ${ic === c.icon ? 'checked' : ''}><label for="ic${i}" title="${ic}"><i class="bi bi-${ic}"></i></label>`).join('')}</div>
                <label class="form-label">Colour theme</label>
                <div class="color-picker" role="radiogroup" aria-label="Course colour">${COLORS.map((col, i) => `<input type="radio" name="color" id="col${i}" value="${col.join(',')}" ${colorKey(col) === colorKey(c.color) ? 'checked' : ''}><label for="col${i}" style="background:linear-gradient(135deg,${col[0]},${col[1]})" title="Theme ${i + 1}"></label>`).join('')}</div>
              </section>
              <section class="card-x builder-section">
                <h3><i class="bi bi-eye"></i> Live preview</h3>
                <div id="preview" class="mt-3"></div>
              </section>
              <div class="d-grid gap-2 mt-4">
                <button type="submit" class="btn btn-gradient btn-lg"><i class="bi bi-check2-circle me-1"></i>${existing ? 'Save changes' : 'Publish course'}</button>
                <a href="courses.html" class="btn btn-soft">${t('cancel')}</a>
              </div>
            </div>
          </div>
        </div>
      </form>`;

    const form = $('#courseForm');
    const lessonsEl = $('#lessons');

    function lessonRow(l = {}) {
      const id = l.id || uid('les');
      const row = d.createElement('div');
      row.className = 'repeater-item';
      row.dataset.id = id;
      row.dataset.videoName = l.videoName || '';
      row.innerHTML = `
        <div class="d-flex align-items-center gap-2 mb-3"><span class="repeater-index"></span><strong class="small">Lesson</strong>
          <div class="ms-auto d-flex gap-1">
            <button type="button" class="btn btn-sm btn-outline-secondary" data-move="-1" aria-label="Move up"><i class="bi bi-arrow-up"></i></button>
            <button type="button" class="btn btn-sm btn-outline-secondary" data-move="1" aria-label="Move down"><i class="bi bi-arrow-down"></i></button>
            <button type="button" class="btn btn-sm btn-outline-danger" data-remove aria-label="Remove lesson"><i class="bi bi-x-lg"></i></button>
          </div></div>
        <div class="row g-2">
          <div class="col-md-8"><input class="form-control" name="lTitle" required minlength="3" placeholder="Lesson title" value="${esc(l.title || '')}" aria-label="Lesson title"><div class="invalid-feedback">Lesson title is required.</div></div>
          <div class="col-md-4"><input class="form-control" name="lDur" placeholder="Duration or channel (e.g. 12 min)" value="${esc(l.duration || '')}" aria-label="Lesson duration"></div>
          <div class="col-md-7"><input class="form-control" name="lUrl" type="url" placeholder="YouTube link or .mp4 URL" value="${esc(l.videoUrl && l.videoUrl !== LMS.SAMPLE_VIDEO ? l.videoUrl : '')}" aria-label="Video URL"></div>
          <div class="col-md-5"><input class="form-control" name="lFile" type="file" accept="video/*" aria-label="Select local video file"></div>
          <div class="col-12"><small class="text-muted-x" data-file-label>${l.videoName ? `<i class="bi bi-film me-1"></i>${esc(l.videoName)}` : 'No local file selected'}</small></div>
        </div>`;
      row.querySelector('[name=lFile]').addEventListener('change', (e) => {
        const f = e.target.files[0];
        if (!f) return;
        row.dataset.videoName = f.name;
        row.querySelector('[data-file-label]').innerHTML = `<i class="bi bi-film me-1"></i>${esc(f.name)} · ${LMS.fmtSize(f.size)} (demo: file name saved)`;
      });
      lessonsEl.appendChild(row);
      renumber();
    }
    function renumber() {
      $$('.repeater-item', lessonsEl).forEach((r, i) => { r.querySelector('.repeater-index').textContent = i + 1; });
      if (!lessonsEl.children.length) lessonsEl.innerHTML = '';
      updatePreview();
    }
    lessonsEl.addEventListener('click', (e) => {
      const row = e.target.closest('.repeater-item');
      if (!row) return;
      if (e.target.closest('[data-remove]')) {
        if (lessonsEl.children.length === 1) { toast('A course needs at least one lesson.', 'warning'); return; }
        row.remove(); renumber();
      }
      const mv = e.target.closest('[data-move]');
      if (mv) {
        const dir = Number(mv.dataset.move);
        const sib = dir < 0 ? row.previousElementSibling : row.nextElementSibling;
        if (sib) { dir < 0 ? lessonsEl.insertBefore(row, sib) : lessonsEl.insertBefore(sib, row); renumber(); }
      }
    });
    $('#addLesson').addEventListener('click', () => { lessonRow(); lessonsEl.lastElementChild.querySelector('input').focus(); });
    (c.lessons.length ? c.lessons : [{}]).forEach(lessonRow);

    function collect() {
      const color = (form.querySelector('[name=color]:checked')?.value || COLORS[0].join(',')).split(',');
      return {
        title: form.title.value.trim(), category: form.category.value.trim(), level: form.level.value, duration: form.duration.value.trim(),
        description: form.description.value.trim(), icon: form.querySelector('[name=icon]:checked')?.value || ICONS[0], color,
        teacherId: user.role === 'admin' ? form.teacherId.value : (existing ? existing.teacherId : user.id),
        lessons: $$('.repeater-item', lessonsEl).map((r) => ({
          id: r.dataset.id,
          title: r.querySelector('[name=lTitle]').value.trim(),
          duration: r.querySelector('[name=lDur]').value.trim() || '10 min',
          videoUrl: r.querySelector('[name=lUrl]').value.trim(),
          videoName: r.dataset.videoName || '',
        })),
      };
    }
    function updatePreview() {
      const data = collect();
      const fake = { ...c, ...data, id: existing?.id || 'preview', title: data.title || 'Your course title', category: data.category || 'Category', duration: data.duration || '—', lessons: data.lessons };
      $('#preview').innerHTML = `<div class="course-card" style="box-shadow:none">${UI.thumb(fake)}<div class="course-body"><span class="badge badge-soft align-self-start mb-2">${esc(fake.category)}</span><h3 class="course-title">${esc(fake.title)}</h3><p class="course-teacher mb-2"><i class="bi bi-person-video3 me-1"></i>${esc(Data.teacherName(data.teacherId) || user.name)}</p><div class="course-meta"><span><i class="bi bi-collection-play"></i> ${fake.lessons.length} lessons</span><span><i class="bi bi-bar-chart"></i> ${esc(fake.level)}</span><span><i class="bi bi-clock"></i> ${esc(fake.duration)}</span></div></div></div>`;
      $('#descCount').textContent = `${form.description.value.length}/600`;
    }
    form.addEventListener('input', updatePreview);
    form.addEventListener('change', updatePreview);
    updatePreview();

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!form.checkValidity()) {
        form.classList.add('was-validated');
        form.querySelector(':invalid')?.focus();
        toast('Please complete the highlighted fields.', 'warning');
        return;
      }
      const data = collect();
      data.lessons = data.lessons.map((l) => ({ ...l, videoUrl: l.videoUrl || (l.videoName ? '' : LMS.SAMPLE_VIDEO) }));
      let saved;
      if (existing) {
        saved = Store.update('courses', existing.id, data);
        log(`${user.name} updated the course "${data.title}"`);
      } else {
        saved = Store.insert('courses', { ...data, id: uid('c'), materials: [], createdAt: now() });
        log(`${user.name} created the course "${data.title}"`);
      }
      if (!saved) return;
      LMS.flash(existing ? 'Course updated successfully.' : 'Course published successfully!', 'success');
      w.location.href = `course-details.html?id=${saved.id}`;
    });
  });

  LMS.Courses = { card, copyDetails, bindActions, categories };
})(window, document);
