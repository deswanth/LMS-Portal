/* =============================================================
   LMS Portal — student.js
   Learning pages:
     student-dashboard · video-lessons · study-materials
     certificates · feedback · calendar
   (video-lessons, study-materials, feedback and calendar adapt
    to Teacher / Admin roles where relevant.)
   ============================================================= */
(function (w, d) {
  'use strict';
  const { Store, Data, UI, esc, toast, t, $, $$, param, fmtDate, fmtSize, dueLabel, daysUntil, uid, now, log } = LMS;
  const avg = (arr) => (arr.length ? Math.round(arr.reduce((s, x) => s + x, 0) / arr.length) : 0);

  /* ---------- Page: student dashboard ---------- */
  LMS.page('student-dashboard', (user) => {
    const page = $('#page');
    const enr = Store.where('enrollments', (e) => e.studentId === user.id);
    const courses = Data.coursesFor(user);
    const results = Store.where('results', (r) => r.studentId === user.id);
    const completed = enr.filter((e) => e.completed);
    const subs = Store.where('submissions', (s) => s.studentId === user.id);
    const upcoming = Store.where('assignments', (a) => courses.some((c) => c.id === a.courseId) && !subs.some((s) => s.assignmentId === a.id))
      .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));
    const inProgress = enr.filter((e) => !e.completed).map((e) => ({ e, c: Data.course(e.courseId) })).filter((x) => x.c)
      .sort((a, b) => new Date(b.e.lastActive || b.e.enrolledAt) - new Date(a.e.lastActive || a.e.enrolledAt));

    // Recommendations: courses not enrolled, preferring categories already studied
    const cats = new Set(courses.map((c) => c.category));
    const recs = Store.all('courses').filter((c) => !Data.enrollment(user.id, c.id))
      .sort((a, b) => (cats.has(b.category) - cats.has(a.category)) || (Data.studentCount(b.id) - Data.studentCount(a.id))).slice(0, 3);
    const recent = Data.recent(user.id).map((id) => Data.course(id)).filter(Boolean).slice(0, 4);

    // Leaderboard: average assessment score per student
    const board = Store.where('users', (u) => u.role === 'student').map((s) => {
      const r = Store.where('results', (x) => x.studentId === s.id);
      return { s, score: avg(r.map((x) => x.percent)), n: r.length };
    }).filter((x) => x.n).sort((a, b) => b.score - a.score || b.n - a.n).slice(0, 5);

    const next = inProgress[0];
    page.innerHTML = `
      ${UI.welcome(`${t('hello')}, ${esc(user.name.split(' ')[0])}! 🎓`,
        next ? `Pick up where you left off in <strong>${esc(next.c.title)}</strong> — you are ${Data.progress(next.e)}% through.` : 'Explore the catalogue and enroll in your first course today.',
        next ? `<a href="video-lessons.html?course=${next.c.id}" class="btn btn-light fw-bold"><i class="bi bi-play-fill me-1"></i>Resume learning</a>` : '<a href="courses.html" class="btn btn-light fw-bold">Browse courses</a>')}
      <div class="row g-3 mb-4">
        ${UI.stat('collection-play', 'Enrolled courses', enr.length, 'primary')}
        ${UI.stat('trophy', 'Completed', completed.length, 'success', `${avg(enr.map((e) => Data.progress(e)))}% avg. progress`)}
        ${UI.stat('bullseye', 'Avg. score', `${avg(results.map((r) => r.percent))}%`, 'secondary', `${results.length} attempts`)}
        ${UI.stat('award', 'Certificates', completed.length, 'warning')}
      </div>
      <div class="row g-4">
        <div class="col-xl-8">
          <div class="card-x p-4 mb-4">
            <div class="card-head"><h3>Continue learning</h3><a href="courses.html?tab=enrolled">My learning</a></div>
            ${inProgress.length ? `<ul class="list-x">${inProgress.slice(0, 4).map(({ e, c }) => { const p = Data.progress(e); return `<li>${UI.thumb(c, 'sm')}<span class="grow"><a class="title text-reset" href="course-details.html?id=${c.id}">${esc(c.title)}</a><span class="d-flex align-items-center gap-2 mt-1">${UI.progress(p)}<small class="fw-bold text-reset">${p}%</small></span><small>${(e.completedLessons || []).length} of ${c.lessons.length} lessons</small></span><a class="btn btn-sm btn-gradient" href="video-lessons.html?course=${c.id}" aria-label="Continue ${esc(c.title)}"><i class="bi bi-play-fill"></i></a></li>`; }).join('')}</ul>`
              : UI.empty('rocket-takeoff', enr.length ? 'All courses completed!' : 'No courses yet', enr.length ? 'Great job — grab your certificates or start something new.' : 'Enroll in a course to start learning.', '<a href="courses.html" class="btn btn-gradient">Explore courses</a>')}
          </div>
          <div class="card-x p-4">
            <div class="card-head"><h3>Recommended for you</h3><a href="courses.html">Browse all</a></div>
            ${recs.length ? `<div class="row g-3">${recs.map((c) => `<div class="col-md-4"><a href="course-details.html?id=${c.id}" class="d-block text-reset h-100"><div class="course-card" style="box-shadow:none">${UI.thumb(c)}<div class="course-body"><span class="badge badge-soft align-self-start mb-2">${esc(c.category)}</span><strong class="small">${esc(c.title)}</strong><small class="text-muted-x mt-1">${c.lessons.length} lessons · ${Data.studentCount(c.id)} students</small></div></div></a></div>`).join('')}</div>`
              : '<p class="text-muted-x mb-0">You have enrolled in every course — impressive!</p>'}
          </div>
        </div>
        <div class="col-xl-4">
          <div class="card-x p-4 mb-4">
            <div class="card-head"><h3>Upcoming assignments</h3><a href="assignments.html">View all</a></div>
            ${upcoming.length ? `<ul class="list-x">${upcoming.slice(0, 4).map((a) => { const n = daysUntil(a.dueDate); return `<li><span class="stat-icon ${n < 0 ? 'danger' : n <= 3 ? 'warning' : 'primary'}" style="width:40px;height:40px;font-size:1rem"><i class="bi bi-clipboard-check"></i></span><span class="grow"><span class="title small">${esc(a.title)}</span><small class="${n < 0 ? 'text-danger' : ''}">${dueLabel(a.dueDate)}</small></span></li>`; }).join('')}</ul>`
              : UI.empty('check2-circle', 'Nothing due', 'You are all caught up.')}
          </div>
          <div class="card-x p-4 mb-4">
            <div class="card-head"><h3>Leaderboard</h3><small class="text-muted-x">Avg. score</small></div>
            ${board.length ? `<ul class="list-x">${board.map((b, i) => `<li><span class="rank r${i + 1}">${i + 1}</span>${UI.avatar(b.s)}<span class="grow"><span class="title small">${esc(b.s.name)}${b.s.id === user.id ? ' <span class="badge badge-soft">You</span>' : ''}</span><small>${b.n} attempts</small></span><strong>${b.score}%</strong></li>`).join('')}</ul>` : '<p class="text-muted-x small mb-0">No scores yet.</p>'}
          </div>
          <div class="card-x p-4">
            <div class="card-head"><h3>Recently viewed</h3></div>
            ${recent.length ? `<ul class="list-x">${recent.map((c) => `<li>${UI.thumb(c, 'sm')}<span class="grow"><a href="course-details.html?id=${c.id}" class="title small text-reset">${esc(c.title)}</a><small>${esc(c.category)}</small></span></li>`).join('')}</ul>` : '<p class="text-muted-x small mb-0">Courses you open will appear here.</p>'}
          </div>
        </div>
      </div>`;
  });

  /* ---------- Page: video lessons ---------- */
  LMS.page('video-lessons', (user) => {
    const page = $('#page');
    const courses = Data.coursesFor(user);
    const isStudent = user.role === 'student';
    if (!courses.length) {
      page.innerHTML = `<div class="card-x">${UI.empty('play-btn', isStudent ? 'No enrolled courses' : 'No courses yet', isStudent ? 'Enroll in a course to start watching lessons.' : 'Create a course to add video lessons.', `<a href="${isStudent ? 'courses.html' : 'create-course.html'}" class="btn btn-gradient">${isStudent ? 'Browse courses' : 'Create course'}</a>`)}</div>`;
      return;
    }
    let course = courses.find((c) => c.id === param('course')) || courses[0];
    let lessonId = param('lesson');

    function firstPending() {
      const e = isStudent ? Data.enrollment(user.id, course.id) : null;
      return (course.lessons.find((l) => !(e?.completedLessons || []).includes(l.id)) || course.lessons[0])?.id;
    }
    if (!course.lessons.some((l) => l.id === lessonId)) lessonId = firstPending();

    page.innerHTML = `
      <div class="page-head">
        <div><h2>${t('nav.lessons')}</h2><p class="text-muted-x">Watch lessons and track your progress.</p></div>
        <div style="min-width:260px"><label class="visually-hidden" for="courseSel">Course</label><select id="courseSel" class="form-select">${courses.map((c) => `<option value="${c.id}" ${c.id === course.id ? 'selected' : ''}>${esc(c.title)}</option>`).join('')}</select></div>
      </div>
      <div class="row g-4">
        <div class="col-xl-8">
          <div class="card-x p-3 p-md-4">
            <div class="player-wrap"><video id="player" controls playsinline preload="metadata"></video><iframe id="ytPlayer" class="d-none" title="Lesson video" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe></div>
            <div id="lessonInfo" class="mt-3"></div>
          </div>
          <div class="card-x p-4 mt-4">
            <h3 class="h6 mb-1"><i class="bi bi-laptop me-2 text-primary"></i>Play a video from your computer</h3>
            <p class="text-muted-x small">Demo feature: choose any local video file to preview it in the player. Nothing is uploaded.</p>
            <input type="file" class="form-control" id="localVideo" accept="video/*" aria-label="Choose a local video">
          </div>
        </div>
        <div class="col-xl-4">
          <div class="card-x p-4">
            <div class="card-head"><h3>Course playlist</h3><small class="text-muted-x" id="plCount"></small></div>
            <div id="plProgress" class="mb-3"></div>
            <div class="playlist" id="playlist" role="list"></div>
          </div>
        </div>
      </div>`;

    const player = $('#player');
    const yt = $('#ytPlayer');
    let localUrl = null;
    let autoplay = false;

    /** Shows either the YouTube embed or the HTML5 <video> element. */
    function load(src) {
      const id = !localUrl && LMS.youTubeId(src);
      if (id) {
        player.pause(); player.classList.add('d-none');
        yt.classList.remove('d-none');
        const url = `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1${autoplay ? '&autoplay=1' : ''}`;
        if (yt.dataset.id !== id) { yt.src = url; yt.dataset.id = id; }
      } else {
        if (yt.dataset.id) { yt.src = 'about:blank'; yt.dataset.id = ''; }
        yt.classList.add('d-none'); player.classList.remove('d-none');
        const s = localUrl || src;
        if (player.dataset.src !== s) { player.src = s; player.dataset.src = s; }
        if (autoplay) player.play().catch(() => {});
      }
      autoplay = false;
    }

    function render() {
      course = Data.course(course.id);
      const e = isStudent ? Data.enrollment(user.id, course.id) : null;
      const done = e?.completedLessons || [];
      const idx = course.lessons.findIndex((l) => l.id === lessonId);
      const lesson = course.lessons[idx];
      const pct = Data.progress(e);

      $('#plCount').textContent = `${course.lessons.length} lessons`;
      $('#plProgress').innerHTML = isStudent ? `<div class="d-flex justify-content-between small mb-1"><span class="text-muted-x">${done.length}/${course.lessons.length} completed</span><strong>${pct}%</strong></div>${UI.progress(pct, pct === 100 ? 'success' : '')}` : '<small class="text-muted-x">Preview mode — progress is tracked for students.</small>';
      $('#playlist').innerHTML = course.lessons.map((l, i) => `
        <button type="button" role="listitem" class="lesson-item ${l.id === lessonId ? 'active' : ''} ${done.includes(l.id) ? 'done' : ''}" data-lesson="${l.id}" ${l.id === lessonId ? 'aria-current="true"' : ''}>
          <span class="lesson-num">${done.includes(l.id) ? '<i class="bi bi-check-lg"></i>' : i + 1}</span>
          <span class="min-w-0 flex-grow-1"><span class="d-block fw-semibold small truncate">${esc(l.title)}</span><small class="text-muted-x"><i class="bi bi-play-circle me-1"></i>${esc(l.duration)}</small></span>
        </button>`).join('');

      if (!lesson) { $('#lessonInfo').innerHTML = UI.empty('camera-video-off', 'No lessons in this course yet'); player.removeAttribute('src'); return; }

      const src = lesson.videoUrl || LMS.SAMPLE_VIDEO;
      const ytId = LMS.youTubeId(src);
      load(src);
      const isDone = done.includes(lesson.id);
      $('#lessonInfo').innerHTML = `
        <div class="d-flex flex-wrap justify-content-between align-items-start gap-3">
          <div class="min-w-0"><span class="badge badge-soft mb-2">Lesson ${idx + 1} of ${course.lessons.length}</span><h3 class="h5 mb-1">${esc(lesson.title)}</h3>
            <small class="text-muted-x">${esc(course.title)} · ${ytId ? '<i class="bi bi-youtube text-danger me-1"></i>' : ''}${esc(lesson.duration)}</small>
            ${ytId ? `<a class="d-block small mt-1" href="https://www.youtube.com/watch?v=${ytId}" target="_blank" rel="noopener">Watch on YouTube <i class="bi bi-box-arrow-up-right"></i></a>` : ''}</div>
          <div class="d-flex gap-2">
            <button class="btn btn-soft" id="prevL" ${idx === 0 ? 'disabled' : ''} aria-label="Previous lesson"><i class="bi bi-chevron-left"></i></button>
            ${isStudent ? `<button class="btn ${isDone ? 'btn-soft' : 'btn-gradient'}" id="markDone" ${isDone ? 'disabled' : ''}><i class="bi bi-check2-circle me-1"></i>${isDone ? 'Completed' : 'Mark as complete'}</button>` : ''}
            <button class="btn btn-soft" id="nextL" ${idx === course.lessons.length - 1 ? 'disabled' : ''} aria-label="Next lesson"><i class="bi bi-chevron-right"></i></button>
          </div>
        </div>
        ${!lesson.videoUrl && lesson.videoName ? `<div class="alert alert-info small mt-3 mb-0"><i class="bi bi-info-circle me-1"></i>The teacher selected the local file <strong>${esc(lesson.videoName)}</strong>. Local files are not stored in this frontend demo, so a sample video is shown.</div>` : ''}
        ${localUrl ? '<div class="alert alert-secondary small mt-3 mb-0"><i class="bi bi-laptop me-1"></i>Playing your local file. <button class="btn btn-link btn-sm p-0 align-baseline" id="clearLocal">Back to lesson video</button></div>' : ''}`;

      $('#prevL')?.addEventListener('click', () => go(course.lessons[idx - 1].id));
      $('#nextL')?.addEventListener('click', () => go(course.lessons[idx + 1].id));
      $('#clearLocal')?.addEventListener('click', clearLocal);
      $('#markDone')?.addEventListener('click', () => {
        const res = Data.completeLesson(user.id, course.id, lesson.id);
        if (!res) return;
        if (res.justCompleted) toast('🎉 Course completed! Your certificate is ready.', 'success');
        else toast('Lesson marked as complete.', 'success');
        const nextL = course.lessons[idx + 1];
        if (nextL && !res.justCompleted) go(nextL.id); else render();
      });
      w.history.replaceState(null, '', `?course=${course.id}&lesson=${lesson.id}`);
    }
    function go(id) { clearLocal(false); lessonId = id; autoplay = true; render(); try { player.currentTime = 0; } catch (e) { /* not loaded yet */ } }
    function clearLocal(rerender = true) {
      if (!localUrl) return;
      URL.revokeObjectURL(localUrl); localUrl = null; player.dataset.src = ''; $('#localVideo').value = '';
      if (rerender) render();
    }

    $('#playlist').addEventListener('click', (e) => { const b = e.target.closest('[data-lesson]'); if (b) go(b.dataset.lesson); });
    $('#courseSel').addEventListener('change', (e) => { course = Data.course(e.target.value); lessonId = firstPending(); clearLocal(false); render(); });
    $('#localVideo').addEventListener('change', (e) => {
      const f = e.target.files[0];
      if (!f) return;
      if (localUrl) URL.revokeObjectURL(localUrl);
      localUrl = URL.createObjectURL(f);
      autoplay = true;
      render();
    });
    player.addEventListener('error', () => { if (!localUrl) toast('Video could not be loaded. Check your internet connection or the video URL.', 'warning'); });
    render();
  });

  /* ---------- Page: study materials ---------- */
  LMS.page('study-materials', (user) => {
    const page = $('#page');
    const courses = Data.coursesFor(user);
    const canUpload = user.role !== 'student';
    const state = { course: courses.some((c) => c.id === param('course')) ? param('course') : '', type: '', q: '' };
    if (!courses.length) {
      page.innerHTML = `<div class="card-x">${UI.empty('folder2-open', canUpload ? 'No courses yet' : 'No enrolled courses', canUpload ? 'Create a course before uploading materials.' : 'Enroll in a course to access its materials.', `<a href="${canUpload ? 'create-course.html' : 'courses.html'}" class="btn btn-gradient">${canUpload ? 'Create course' : 'Browse courses'}</a>`)}</div>`;
      return;
    }

    page.innerHTML = `
      <div class="page-head"><div><h2>${t('nav.materials')}</h2><p class="text-muted-x">${canUpload ? 'Upload PDF, PPT and DOC files for your courses.' : 'View and download learning documents for your courses.'}</p></div></div>
      ${canUpload ? `
      <div class="card-x p-4 mb-4">
        <div class="row g-3 align-items-end">
          <div class="col-md-5"><label class="form-label" for="upCourse">Upload to course *</label><select id="upCourse" class="form-select">${UI.courseOptions(courses, state.course || courses[0].id, 'Select a course')}</select></div>
          <div class="col-md-7"><small class="text-muted-x">Accepted: PDF, PPT/PPTX, DOC/DOCX, TXT. Files up to 1.5 MB are stored in the browser and can be opened later; larger files keep their details only (demo limitation).</small></div>
        </div>
        <label class="dropzone mt-3 d-block" id="dropzone" for="upFiles" tabindex="0">
          <i class="bi bi-cloud-arrow-up"></i><strong class="d-block">Drag & drop files here or click to browse</strong><small>You can select multiple files</small>
        </label>
        <input type="file" id="upFiles" class="d-none" multiple accept=".pdf,.ppt,.pptx,.doc,.docx,.txt,.odt,.odp,.rtf">
      </div>` : ''}
      <div class="card-x p-3 mb-4">
        <div class="row g-2">
          <div class="col-md-5"><div class="input-icon"><i class="bi bi-search"></i><input type="search" id="mSearch" class="form-control" placeholder="Search files…" aria-label="Search materials"></div></div>
          <div class="col-6 col-md-4"><select id="mCourse" class="form-select" aria-label="Filter by course">${UI.courseOptions(courses, state.course, 'All courses')}</select></div>
          <div class="col-6 col-md-3"><select id="mType" class="form-select" aria-label="Filter by type"><option value="">All types</option><option value="pdf">PDF</option><option value="ppt">Presentations</option><option value="doc">Documents</option><option value="other">Other</option></select></div>
        </div>
      </div>
      <div class="row g-3" id="mList"></div>`;

    function render() {
      const q = state.q.toLowerCase();
      const items = Data.coursesFor(user).filter((c) => !state.course || c.id === state.course)
        .flatMap((c) => (c.materials || []).map((m) => ({ m, c })))
        .filter(({ m }) => (!q || m.name.toLowerCase().includes(q)) && (!state.type || LMS.fileKind(m.name).cls === state.type))
        .sort((a, b) => new Date(b.m.uploadedAt) - new Date(a.m.uploadedAt));
      $('#mList').innerHTML = items.length ? items.map(({ m, c }) => {
        const k = LMS.fileKind(m.name);
        return `<div class="col-md-6 col-xl-4"><div class="card-x material-card fade-up">
          <span class="file-icon ${k.cls}"><i class="bi bi-${k.icon}"></i></span>
          <div class="min-w-0 flex-grow-1"><strong class="d-block small truncate" title="${esc(m.name)}">${esc(m.name)}</strong>
            <small class="text-muted-x d-block truncate">${esc(c.title)}</small>
            <small class="text-muted-x">${fmtSize(m.size)} · ${fmtDate(m.uploadedAt)}${m.dataUrl ? '' : ' · demo copy'}</small></div>
          <div class="dropdown">
            <button class="btn btn-sm btn-soft" data-bs-toggle="dropdown" aria-label="File actions for ${esc(m.name)}"><i class="bi bi-three-dots-vertical"></i></button>
            <ul class="dropdown-menu dropdown-menu-end">
              <li><button class="dropdown-item" data-open="${c.id}|${m.id}"><i class="bi bi-eye me-2"></i>View</button></li>
              <li><button class="dropdown-item" data-dl="${c.id}|${m.id}"><i class="bi bi-download me-2"></i>Download</button></li>
              ${canUpload && (user.role === 'admin' || c.teacherId === user.id) ? `<li><hr class="dropdown-divider"></li><li><button class="dropdown-item text-danger" data-rm="${c.id}|${m.id}"><i class="bi bi-trash me-2"></i>Delete</button></li>` : ''}
            </ul>
          </div>
        </div></div>`;
      }).join('') : `<div class="col-12"><div class="card-x">${UI.empty('folder-x', 'No materials found', canUpload ? 'Upload your first document above.' : 'Your teachers have not uploaded materials matching this filter yet.')}</div></div>`;
    }

    async function upload(files) {
      const cid = $('#upCourse').value;
      if (!cid) { toast('Select a course first.', 'warning'); return; }
      const allowed = ['pdf', 'ppt', 'pptx', 'doc', 'docx', 'txt', 'odt', 'odp', 'rtf'];
      let added = 0;
      for (const f of files) {
        if (!allowed.includes(LMS.fileExt(f.name))) { toast(`${f.name}: unsupported file type.`, 'warning'); continue; }
        const rec = { id: uid('mat'), name: f.name, size: f.size, uploadedAt: now() };
        if (f.size <= LMS.MAX_INLINE_FILE) { try { rec.dataUrl = await LMS.readAsDataURL(f); } catch (e) { /* keep metadata only */ } }
        const c = Data.course(cid);
        let ok = Store.update('courses', cid, { materials: [...(c.materials || []), rec] });
        if (!ok && rec.dataUrl) { delete rec.dataUrl; ok = Store.update('courses', cid, { materials: [...(c.materials || []), rec] }); }
        if (ok) added++;
      }
      if (added) { log(`${user.name} uploaded ${added} file(s) to "${Data.course(cid).title}"`); toast(`${added} file${added > 1 ? 's' : ''} uploaded.`, 'success'); }
      render();
    }

    const find = (key) => { const [cid, mid] = key.split('|'); const c = Data.course(cid); return { c, m: (c?.materials || []).find((x) => x.id === mid) }; };
    $('#mList').addEventListener('click', (e) => {
      const b = e.target.closest('[data-open],[data-dl],[data-rm]');
      if (!b) return;
      const { c, m } = find(b.dataset.open || b.dataset.dl || b.dataset.rm);
      if (!m) return;
      if (b.dataset.open) LMS.openFile(m);
      else if (b.dataset.dl) LMS.downloadFile(m);
      else if (w.confirm(`Delete "${m.name}"?`)) {
        Store.update('courses', c.id, { materials: c.materials.filter((x) => x.id !== m.id) });
        toast('File deleted.', 'success'); render();
      }
    });
    $('#mSearch').addEventListener('input', (e) => { state.q = e.target.value; render(); });
    $('#mCourse').addEventListener('change', (e) => { state.course = e.target.value; render(); });
    $('#mType').addEventListener('change', (e) => { state.type = e.target.value; render(); });
    if (canUpload) {
      const dz = $('#dropzone');
      $('#upFiles').addEventListener('change', (e) => { upload([...e.target.files]); e.target.value = ''; });
      dz.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('#upFiles').click(); } });
      ['dragenter', 'dragover'].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.add('drag'); }));
      ['dragleave', 'drop'].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.remove('drag'); }));
      dz.addEventListener('drop', (e) => upload([...e.dataTransfer.files]));
    }
    render();
  });

  /* ---------- Page: certificates ---------- */
  function certId(e) {
    let h = 0;
    for (const ch of e.id + e.studentId) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return `LMS-${new Date(e.completedAt || e.enrolledAt).getFullYear()}-${h.toString(36).toUpperCase().padStart(6, '0').slice(0, 6)}`;
  }
  function certHTML(user, c, e) {
    return `<div class="certificate">
      <div class="cert-brand">🎓 LMS PORTAL</div>
      <h2>Certificate of Completion</h2>
      <p class="mb-1" style="color:#475569">This is to certify that</p>
      <div class="cert-name">${esc(user.name)}</div>
      <p class="mb-1" style="color:#475569">has successfully completed the course</p>
      <div class="cert-course">${esc(c.title)}</div>
      <p class="small mt-2" style="color:#64748B">${c.lessons.length} lessons · ${esc(c.duration)} · ${esc(c.level)} level</p>
      <div class="cert-foot">
        <div class="cert-sign"><strong>${esc(Data.teacherName(c.teacherId))}</strong><br>Course Instructor</div>
        <div class="cert-seal"><i class="bi bi-award-fill"></i></div>
        <div class="cert-sign"><strong>${fmtDate(e.completedAt)}</strong><br>ID: ${certId(e)}</div>
      </div>
    </div>`;
  }
  function printCertificate(html) {
    const css = [...d.querySelectorAll('link[rel=stylesheet]')].map((l) => `<link rel="stylesheet" href="${l.href}">`).join('');
    const win = w.open('', '_blank');
    if (!win) { toast('Allow pop-ups to print the certificate.', 'warning'); return; }
    win.document.write(`<!DOCTYPE html><html data-theme="light" data-bs-theme="light"><head><meta charset="utf-8"><title>Certificate</title>${css}
      <style>body{background:#fff;padding:24px}@page{size:landscape;margin:12mm}</style></head><body>${html}
      <script>window.onload=function(){setTimeout(function(){window.print();},400);};<\/script></body></html>`);
    win.document.close();
  }

  LMS.page('certificates', (user) => {
    const page = $('#page');
    const enr = Store.where('enrollments', (e) => e.studentId === user.id).map((e) => ({ e, c: Data.course(e.courseId) })).filter((x) => x.c);
    const done = enr.filter((x) => x.e.completed);
    const pending = enr.filter((x) => !x.e.completed);

    page.innerHTML = `
      <div class="page-head"><div><h2>${t('nav.certificates')}</h2><p class="text-muted-x">Complete every lesson of a course to unlock its certificate.</p></div></div>
      <div class="row g-4 mb-4">${done.length ? done.map(({ e, c }) => `
        <div class="col-md-6 col-xl-4"><div class="card-x cert-card fade-up">
          <div class="cert-mini"><i class="bi bi-award-fill"></i><div class="fw-bold mt-2">${esc(c.title)}</div><small class="text-muted-x">Completed ${fmtDate(e.completedAt)}</small></div>
          <small class="text-muted-x mb-3">Certificate ID: <strong class="text-reset">${certId(e)}</strong></small>
          <div class="d-flex gap-2 mt-auto"><button class="btn btn-gradient btn-sm flex-grow-1" data-cert="${e.id}"><i class="bi bi-eye me-1"></i>Preview</button><button class="btn btn-soft btn-sm" data-print="${e.id}" aria-label="Print certificate"><i class="bi bi-printer"></i></button></div>
        </div></div>`).join('') : `<div class="col-12"><div class="card-x">${UI.empty('award', 'No certificates yet', 'Finish all lessons in a course to earn your first certificate.', '<a href="video-lessons.html" class="btn btn-gradient">Continue learning</a>')}</div></div>`}</div>
      ${pending.length ? `<div class="card-x p-4"><div class="card-head"><h3>In progress</h3></div><ul class="list-x">${pending.map(({ e, c }) => { const p = Data.progress(e); return `<li>${UI.thumb(c, 'sm')}<span class="grow"><span class="title small">${esc(c.title)}</span>${UI.progress(p)}<small>${100 - p}% to go</small></span><a href="video-lessons.html?course=${c.id}" class="btn btn-sm btn-soft">Continue</a></li>`; }).join('')}</ul></div>` : ''}`;

    page.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-cert],[data-print]');
      if (!b) return;
      const item = done.find((x) => x.e.id === (b.dataset.cert || b.dataset.print));
      const html = certHTML(user, item.c, item.e);
      if (b.dataset.print) { printCertificate(html); return; }
      const m = UI.modal({ title: 'Certificate preview', size: 'modal-xl', body: html, footer: `<button class="btn btn-soft" data-bs-dismiss="modal">Close</button><button class="btn btn-gradient" id="printCert"><i class="bi bi-printer me-1"></i>Print / Save as PDF</button>` });
      m.el.querySelector('#printCert').addEventListener('click', () => printCertificate(html));
    });
  });

  /* ---------- Page: feedback ---------- */
  LMS.page('feedback', (user) => {
    const page = $('#page');
    if (user.role === 'student') return studentFeedback(user, page);

    const courses = Data.coursesFor(user);
    const ids = courses.map((c) => c.id);
    const state = { course: '', rating: '' };
    page.innerHTML = `
      <div class="page-head"><div><h2>Student feedback</h2><p class="text-muted-x">${user.role === 'admin' ? 'Reviews submitted across all courses.' : 'Reviews submitted for your courses.'}</p></div></div>
      <div class="row g-3 mb-4" id="fbStats"></div>
      <div class="row g-4">
        <div class="col-xl-4"><div class="card-x p-4"><div class="card-head"><h3>Ratings by course</h3></div><ul class="list-x">${courses.map((c) => { const r = Data.rating(c.id); const n = Store.where('feedback', (f) => f.courseId === c.id).length; return `<li>${UI.thumb(c, 'sm')}<span class="grow"><span class="title small">${esc(c.title)}</span>${UI.stars(r)} <small>(${n})</small></span><strong>${r ? r.toFixed(1) : '—'}</strong></li>`; }).join('') || '<li class="text-muted-x">No courses.</li>'}</ul></div></div>
        <div class="col-xl-8"><div class="card-x p-4">
          <div class="card-head flex-wrap"><h3>All reviews</h3><div class="d-flex gap-2">
            <select class="form-select form-select-sm w-auto" id="fbCourse" aria-label="Filter by course">${UI.courseOptions(courses, '', 'All courses')}</select>
            <select class="form-select form-select-sm w-auto" id="fbRating" aria-label="Filter by rating"><option value="">All ratings</option>${[5, 4, 3, 2, 1].map((n) => `<option value="${n}">${n} stars</option>`).join('')}</select></div></div>
          <div id="fbList"></div></div></div>
      </div>`;
    function render() {
      const all = Store.where('feedback', (f) => ids.includes(f.courseId));
      const list = all.filter((f) => (!state.course || f.courseId === state.course) && (!state.rating || Number(f.rating) === Number(state.rating))).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      const avgR = all.length ? (all.reduce((s, f) => s + Number(f.rating), 0) / all.length).toFixed(1) : '—';
      $('#fbStats').innerHTML = UI.stat('chat-square-heart', 'Total reviews', all.length, 'primary') + UI.stat('star', 'Average rating', avgR, 'warning')
        + UI.stat('emoji-smile', 'Positive (4–5★)', all.filter((f) => f.rating >= 4).length, 'success') + UI.stat('emoji-frown', 'Needs attention (≤2★)', all.filter((f) => f.rating <= 2).length, 'danger');
      $('#fbList').innerHTML = list.length ? list.map((f) => { const s = Data.user(f.studentId); return `<div class="review-card"><div class="d-flex flex-wrap align-items-center gap-2 mb-2">${UI.avatar(s)}<div><strong class="small d-block">${esc(s?.name || 'Former student')}</strong><small class="text-muted-x">${esc(Data.course(f.courseId)?.title || '')} · ${fmtDate(f.createdAt)}</small></div><span class="ms-auto">${UI.stars(Number(f.rating))}</span></div><p class="mb-0 small">${esc(f.comment)}</p></div>`; }).join('') : UI.empty('chat-square', 'No reviews match this filter');
    }
    $('#fbCourse').addEventListener('change', (e) => { state.course = e.target.value; render(); });
    $('#fbRating').addEventListener('change', (e) => { state.rating = e.target.value; render(); });
    render();
  });

  function studentFeedback(user, page) {
    const courses = Data.coursesFor(user);
    page.innerHTML = `
      <div class="page-head"><div><h2>Course feedback</h2><p class="text-muted-x">Share your experience to help teachers improve their courses.</p></div></div>
      <div class="row g-4">
        <div class="col-lg-5"><div class="card-x p-4">
          <h3 class="h5 mb-3" id="fbFormTitle">Write a review</h3>
          ${courses.length ? `<form id="fbForm" novalidate>
            <div class="mb-3"><label class="form-label" for="fbC">Course *</label><select id="fbC" name="course" class="form-select" required>${UI.courseOptions(courses, param('course') || '')}</select><div class="invalid-feedback">Select a course.</div></div>
            <fieldset class="mb-3"><legend class="form-label">Your rating *</legend><div class="star-input">${[5, 4, 3, 2, 1].map((n) => `<input type="radio" name="rating" id="st${n}" value="${n}" ${n === 5 ? 'required' : ''}><label for="st${n}" title="${n} star${n > 1 ? 's' : ''}"><i class="bi bi-star-fill"></i><span class="visually-hidden">${n} stars</span></label>`).join('')}</div><div class="text-danger small d-none" id="ratingErr">Choose a rating.</div></fieldset>
            <div class="mb-3"><label class="form-label" for="fbT">Your review *</label><textarea id="fbT" name="comment" class="form-control" rows="4" required minlength="10" maxlength="500" placeholder="What did you like? What could be better?"></textarea><div class="invalid-feedback">Write at least 10 characters.</div></div>
            <button class="btn btn-gradient w-100" type="submit"><i class="bi bi-send me-1"></i>Submit feedback</button>
          </form>` : UI.empty('chat-square-heart', 'No enrolled courses', 'Enroll in a course to leave feedback.', '<a href="courses.html" class="btn btn-gradient">Browse courses</a>')}
        </div></div>
        <div class="col-lg-7"><div class="card-x p-4"><div class="card-head"><h3>My reviews</h3></div><div id="myFb"></div></div></div>
      </div>`;

    function render() {
      const mine = Store.where('feedback', (f) => f.studentId === user.id).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      $('#myFb').innerHTML = mine.length ? mine.map((f) => `<div class="review-card"><div class="d-flex align-items-start gap-2 mb-2"><div class="min-w-0"><strong class="small d-block">${esc(Data.course(f.courseId)?.title || 'Course')}</strong><small class="text-muted-x">${fmtDate(f.createdAt)}</small></div><span class="ms-auto">${UI.stars(Number(f.rating))}</span></div><p class="small mb-2">${esc(f.comment)}</p>
        <div class="d-flex gap-2"><button class="btn btn-sm btn-soft" data-edit="${f.id}"><i class="bi bi-pencil me-1"></i>Edit</button><button class="btn btn-sm btn-outline-danger" data-del="${f.id}"><i class="bi bi-trash me-1"></i>Delete</button></div></div>`).join('')
        : UI.empty('chat-square-text', 'No reviews yet', 'Your submitted reviews will appear here.');
    }
    const form = $('#fbForm');
    const fill = (f) => {
      form.course.value = f.courseId;
      form.querySelector(`#st${f.rating}`).checked = true;
      form.comment.value = f.comment;
      $('#fbFormTitle').textContent = 'Edit your review';
      form.scrollIntoView({ behavior: 'smooth', block: 'center' });
    };
    form?.course.addEventListener('change', () => {
      const ex = Store.all('feedback').find((f) => f.studentId === user.id && f.courseId === form.course.value);
      $('#fbFormTitle').textContent = ex ? 'Edit your review' : 'Write a review';
      if (ex) fill(ex);
    });
    form?.addEventListener('submit', (e) => {
      e.preventDefault();
      const hasRating = !!form.querySelector('[name=rating]:checked');
      $('#ratingErr').classList.toggle('d-none', hasRating);
      if (!form.checkValidity() || !hasRating) { form.classList.add('was-validated'); return; }
      const data = { courseId: form.course.value, studentId: user.id, rating: Number(form.querySelector('[name=rating]:checked').value), comment: form.comment.value.trim(), createdAt: now() };
      const ex = Store.all('feedback').find((f) => f.studentId === user.id && f.courseId === data.courseId);
      if (ex) Store.update('feedback', ex.id, data); else Store.insert('feedback', { id: uid('fb'), ...data });
      log(`${user.name} reviewed "${Data.course(data.courseId)?.title}" (${data.rating}★)`);
      toast(ex ? 'Your review was updated.' : 'Thank you for your feedback!', 'success');
      form.reset(); form.classList.remove('was-validated'); $('#fbFormTitle').textContent = 'Write a review';
      render();
    });
    $('#myFb').addEventListener('click', (e) => {
      const b = e.target.closest('[data-edit],[data-del]');
      if (!b) return;
      const f = Store.find('feedback', b.dataset.edit || b.dataset.del);
      if (b.dataset.edit && form) fill(f);
      else if (b.dataset.del && w.confirm('Delete this review?')) { Store.remove('feedback', f.id); toast('Review deleted.', 'success'); render(); }
    });
    render();
  }

  /* ---------- Page: calendar ---------- */
  LMS.page('calendar', (user) => {
    const page = $('#page');
    const courses = Data.coursesFor(user);
    const ids = courses.map((c) => c.id);
    const subs = Store.where('submissions', (s) => s.studentId === user.id);
    const events = [
      ...Store.where('assignments', (a) => ids.includes(a.courseId)).map((a) => {
        const submitted = user.role === 'student' && subs.some((s) => s.assignmentId === a.id);
        return { date: a.dueDate, title: a.title, kind: !submitted && daysUntil(a.dueDate) < 0 && user.role === 'student' ? 'overdue' : 'assignment', sub: `${Data.course(a.courseId)?.title} · ${submitted ? 'Submitted' : 'Assignment due'}`, href: 'assignments.html' };
      }),
      ...Store.where('quizzes', (q) => q.type === 'exam' && q.scheduledAt && ids.includes(q.courseId)).map((q) => ({ date: q.scheduledAt, title: q.title, kind: 'exam', sub: `${Data.course(q.courseId)?.title} · Exam · ${q.duration} min`, href: 'exams.html' })),
    ];
    const key = (dt) => `${dt.getFullYear()}-${dt.getMonth()}-${dt.getDate()}`;
    const byDay = events.reduce((m, ev) => { const k = key(new Date(ev.date)); (m[k] = m[k] || []).push(ev); return m; }, {});
    const view = new Date(); view.setDate(1);
    let selected = new Date();

    page.innerHTML = `
      <div class="page-head"><div><h2>${t('nav.calendar')}</h2><p class="text-muted-x">Upcoming assignment deadlines and scheduled exams.</p></div>
        <div class="d-flex gap-3 small align-items-center"><span><span class="cal-event assignment">●</span> Assignment</span><span><span class="cal-event exam">●</span> Exam</span>${user.role === 'student' ? '<span><span class="cal-event overdue">●</span> Overdue</span>' : ''}</div></div>
      <div class="row g-4">
        <div class="col-xl-8"><div class="card-x p-3 p-md-4">
          <div class="d-flex align-items-center justify-content-between mb-3">
            <button class="btn-icon" id="calPrev" aria-label="Previous month"><i class="bi bi-chevron-left"></i></button>
            <div class="text-center"><h3 class="h5 mb-0" id="calTitle" aria-live="polite"></h3><button class="btn btn-link btn-sm p-0" id="calToday">Today</button></div>
            <button class="btn-icon" id="calNext" aria-label="Next month"><i class="bi bi-chevron-right"></i></button>
          </div>
          <div class="cal-grid" id="calGrid"></div>
        </div></div>
        <div class="col-xl-4">
          <div class="card-x p-4 mb-4"><div class="card-head"><h3 id="dayTitle"></h3></div><div id="dayEvents"></div></div>
          <div class="card-x p-4"><div class="card-head"><h3>Next 30 days</h3></div><ul class="list-x" id="upList"></ul></div>
        </div>
      </div>`;

    const evItem = (ev) => `<li><span class="stat-icon ${ev.kind === 'exam' ? 'secondary' : ev.kind === 'overdue' ? 'danger' : 'warning'}" style="width:40px;height:40px;font-size:1rem"><i class="bi bi-${ev.kind === 'exam' ? 'journal-text' : 'clipboard-check'}"></i></span><span class="grow"><a class="title small text-reset" href="${ev.href}">${esc(ev.title)}</a><small class="d-block truncate">${esc(ev.sub)}</small><small>${fmtDate(ev.date)}</small></span></li>`;

    function render() {
      const y = view.getFullYear(); const mth = view.getMonth();
      $('#calTitle').textContent = view.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
      const start = new Date(y, mth, 1 - new Date(y, mth, 1).getDay());
      const todayK = key(new Date());
      let html = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((dw) => `<div class="cal-dow">${dw}</div>`).join('');
      for (let i = 0; i < 42; i++) {
        const dt = new Date(start); dt.setDate(start.getDate() + i);
        const k = key(dt); const evs = byDay[k] || [];
        html += `<button type="button" class="cal-day ${dt.getMonth() !== mth ? 'muted' : ''} ${k === todayK ? 'today' : ''} ${k === key(selected) ? 'selected' : ''}" data-day="${dt.toISOString()}" aria-label="${dt.toDateString()}${evs.length ? `, ${evs.length} event${evs.length > 1 ? 's' : ''}` : ''}">
          <span class="cal-num">${dt.getDate()}</span>${evs.slice(0, 2).map((ev) => `<span class="cal-event ${ev.kind}" title="${esc(ev.title)}">${esc(ev.title)}</span>`).join('')}${evs.length > 2 ? `<small class="text-muted-x">+${evs.length - 2} more</small>` : ''}</button>`;
      }
      $('#calGrid').innerHTML = html;
      const evs = byDay[key(selected)] || [];
      $('#dayTitle').textContent = selected.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });
      $('#dayEvents').innerHTML = evs.length ? `<ul class="list-x">${evs.map(evItem).join('')}</ul>` : '<p class="text-muted-x small mb-0">No events on this day.</p>';
    }
    const up = events.filter((ev) => daysUntil(ev.date) >= 0 && daysUntil(ev.date) <= 30).sort((a, b) => new Date(a.date) - new Date(b.date));
    $('#upList').innerHTML = up.length ? up.map(evItem).join('') : '<li class="text-muted-x small">Nothing scheduled.</li>';

    $('#calPrev').addEventListener('click', () => { view.setMonth(view.getMonth() - 1); render(); });
    $('#calNext').addEventListener('click', () => { view.setMonth(view.getMonth() + 1); render(); });
    $('#calToday').addEventListener('click', () => { const n = new Date(); view.setFullYear(n.getFullYear(), n.getMonth(), 1); selected = n; render(); });
    $('#calGrid').addEventListener('click', (e) => { const b = e.target.closest('[data-day]'); if (!b) return; selected = new Date(b.dataset.day); if (selected.getMonth() !== view.getMonth()) view.setFullYear(selected.getFullYear(), selected.getMonth(), 1); render(); });
    render();
  });
})(window, document);
