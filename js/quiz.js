/* =============================================================
   LMS Portal — quiz.js
   Shared assessment engine used by quiz.html and exams.html.
     • Teacher – build / edit / delete quizzes and exams, view results
     • Admin   – overview of all assessments and results
     • Student – take quizzes (unlimited attempts) and exams
                 (single attempt, countdown timer, auto-submit)
   ============================================================= */
(function (w, d) {
  'use strict';
  const { Store, Data, UI, esc, toast, t, $, $$, param, fmtDate, fmtDateTime, uid, now, log } = LMS;
  const KEYS = ['A', 'B', 'C', 'D'];
  const fmtTime = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  function run(type, user) {
    const cfg = type === 'exam'
      ? { label: 'Exam', plural: t('nav.exams'), icon: 'journal-text', color: 'secondary' }
      : { label: 'Quiz', plural: t('nav.quizzes'), icon: 'patch-question', color: 'primary' };
    if (user.role === 'student') studentList(type, cfg, user);
    else staffList(type, cfg, user);
  }

  /* =========================================================
     Staff: list + builder + results
     ========================================================= */
  function staffList(type, cfg, user) {
    const page = $('#page');
    const courses = Data.coursesFor(user);
    const canEdit = user.role === 'teacher';

    page.innerHTML = `
      <div class="page-head"><div><h2>${cfg.plural}</h2><p class="text-muted-x">${type === 'exam' ? 'Timed examinations with automatic scoring.' : 'Practice quizzes with instant scoring.'}</p></div>
        ${canEdit ? `<button class="btn btn-gradient" id="newAssess" ${courses.length ? '' : 'disabled'}><i class="bi bi-plus-lg me-1"></i>Create ${cfg.label.toLowerCase()}</button>` : ''}</div>
      <div class="row g-3" id="assessList"></div>`;

    function render() {
      const list = Store.where('quizzes', (q) => q.type === type && courses.some((c) => c.id === q.courseId)).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      $('#assessList').innerHTML = list.length ? list.map((q) => {
        const res = Store.where('results', (r) => r.quizId === q.id);
        const avg = res.length ? Math.round(res.reduce((s, r) => s + r.percent, 0) / res.length) : 0;
        const pass = res.filter((r) => r.percent >= (q.passMark || 50)).length;
        return `<div class="col-md-6 col-xl-4"><div class="card-x assess-card fade-up">
          <div class="d-flex justify-content-between align-items-start"><span class="stat-icon ${cfg.color}" style="width:46px;height:46px;font-size:1.2rem"><i class="bi bi-${cfg.icon}"></i></span><span class="badge badge-soft gray">${esc(Data.course(q.courseId)?.category || '')}</span></div>
          <h3>${esc(q.title)}</h3><small class="text-muted-x">${esc(Data.course(q.courseId)?.title || '')}</small>
          <div class="assess-meta"><span><i class="bi bi-list-ol me-1"></i>${q.questions.length} questions</span>${q.duration ? `<span><i class="bi bi-stopwatch me-1"></i>${q.duration} min</span>` : ''}<span><i class="bi bi-flag me-1"></i>Pass ${q.passMark || 50}%</span>${q.scheduledAt ? `<span><i class="bi bi-calendar-event me-1"></i>${fmtDate(q.scheduledAt)}</span>` : ''}</div>
          <div class="d-flex justify-content-between small mb-3"><span class="text-muted-x">${res.length} attempts · ${pass} passed</span><strong>Avg ${avg}%</strong></div>
          <div class="actions">
            <button class="btn btn-soft btn-sm flex-grow-1" data-results="${q.id}"><i class="bi bi-bar-chart me-1"></i>Results</button>
            <button class="btn btn-soft btn-sm" data-preview="${q.id}" title="Preview" aria-label="Preview ${esc(q.title)}"><i class="bi bi-eye"></i></button>
            ${canEdit ? `<button class="btn btn-soft btn-sm" data-edit="${q.id}" title="Edit" aria-label="Edit ${esc(q.title)}"><i class="bi bi-pencil"></i></button><button class="btn btn-outline-danger btn-sm" data-del="${q.id}" title="Delete" aria-label="Delete ${esc(q.title)}"><i class="bi bi-trash"></i></button>` : ''}
          </div></div></div>`;
      }).join('') : `<div class="col-12"><div class="card-x">${UI.empty(cfg.icon, `No ${type === 'exam' ? 'exams' : 'quizzes'} yet`, canEdit ? `Create a ${cfg.label.toLowerCase()} for one of your courses.` : '')}</div></div>`;
    }

    function results(q) {
      const res = Store.where('results', (r) => r.quizId === q.id).sort((a, b) => b.percent - a.percent);
      UI.modal({
        title: `Results — ${q.title}`, size: 'modal-lg',
        body: res.length ? `<div class="table-wrap"><table class="table"><thead><tr><th>#</th><th>Student</th><th>Score</th><th>Time</th><th>Result</th><th>Date</th></tr></thead><tbody>
          ${res.map((r, i) => { const s = Data.user(r.studentId); return `<tr><td>${i + 1}</td><td><div class="user-cell">${UI.avatar(s)}<strong class="small">${esc(s?.name || 'Student')}</strong></div></td><td class="fw-bold">${r.score}/${r.total} <small class="text-muted-x">(${r.percent}%)</small></td><td class="small">${fmtTime(r.timeTaken || 0)}</td><td>${r.percent >= (q.passMark || 50) ? '<span class="badge badge-soft green">Pass</span>' : '<span class="badge badge-soft red">Fail</span>'}</td><td class="small">${fmtDateTime(r.takenAt)}</td></tr>`; }).join('')}
          </tbody></table></div>` : UI.empty('clipboard-data', 'No attempts yet'),
      });
    }

    function preview(q) {
      UI.modal({
        title: `Preview — ${q.title}`, size: 'modal-lg',
        body: q.questions.map((qq, i) => `<div class="review-item"><strong class="small d-block mb-2">${i + 1}. ${esc(qq.q)}</strong>${qq.options.map((o, j) => `<div class="small ${j === qq.answer ? 'text-success fw-bold' : 'text-muted-x'}"><span class="me-2">${KEYS[j]}.</span>${esc(o)} ${j === qq.answer ? '<i class="bi bi-check-circle-fill"></i>' : ''}</div>`).join('')}</div>`).join(''),
      });
    }

    function builder(q = null) {
      const m = UI.modal({
        title: q ? `Edit ${cfg.label.toLowerCase()}` : `Create ${cfg.label.toLowerCase()}`, size: 'modal-xl',
        body: `<form id="qbForm" novalidate>
          <div class="row g-3 mb-4">
            <div class="col-md-6"><label class="form-label" for="qbCourse">Course *</label><select id="qbCourse" name="course" class="form-select" required>${UI.courseOptions(courses, q?.courseId || '')}</select><div class="invalid-feedback">Select a course.</div></div>
            <div class="col-md-6"><label class="form-label" for="qbTitle">Title *</label><input id="qbTitle" name="title" class="form-control" required minlength="4" value="${esc(q?.title || '')}" placeholder="${cfg.label} title"><div class="invalid-feedback">Enter a title.</div></div>
            <div class="col-6 col-md-3"><label class="form-label" for="qbPass">Pass mark (%) *</label><input id="qbPass" name="pass" type="number" min="1" max="100" class="form-control" required value="${q?.passMark || (type === 'exam' ? 50 : 60)}"></div>
            ${type === 'exam' ? `<div class="col-6 col-md-3"><label class="form-label" for="qbDur">Duration (minutes) *</label><input id="qbDur" name="duration" type="number" min="1" max="300" class="form-control" required value="${q?.duration || 15}"></div>
            <div class="col-md-4"><label class="form-label" for="qbDate">Scheduled date</label><input id="qbDate" name="date" type="date" class="form-control" value="${q?.scheduledAt ? q.scheduledAt.slice(0, 10) : ''}"><small class="text-muted-x">Shown on students' calendar.</small></div>` : ''}
          </div>
          <div class="d-flex justify-content-between align-items-center mb-3"><h6 class="mb-0">Questions <span class="badge badge-soft" id="qCount"></span></h6><small class="text-muted-x">Select the radio button next to the correct answer.</small></div>
          <div id="qItems"></div>
          <button type="button" class="btn btn-soft w-100 mt-3" id="addQ"><i class="bi bi-plus-lg me-1"></i>Add question</button>
        </form>`,
        footer: `<button class="btn btn-soft" data-bs-dismiss="modal">${t('cancel')}</button><button class="btn btn-gradient" id="qbSave"><i class="bi bi-check2 me-1"></i>${q ? 'Save changes' : `Publish ${cfg.label.toLowerCase()}`}</button>`,
      });
      const wrap = m.el.querySelector('#qItems');
      let n = 0;
      const addQ = (qq = { q: '', options: ['', '', '', ''], answer: 0 }) => {
        const k = n++;
        const el = d.createElement('div');
        el.className = 'repeater-item question-item';
        el.innerHTML = `<div class="d-flex align-items-center gap-2 mb-2"><span class="repeater-index"></span><strong class="small">Question</strong><button type="button" class="btn btn-sm btn-outline-danger ms-auto" data-rmq aria-label="Remove question"><i class="bi bi-x-lg"></i></button></div>
          <textarea class="form-control mb-3" name="q" rows="2" required minlength="5" placeholder="Type the question…" aria-label="Question text">${esc(qq.q)}</textarea>
          ${qq.options.map((o, j) => `<div class="option-row"><input class="form-check-input" type="radio" name="ans${k}" value="${j}" ${qq.answer === j ? 'checked' : ''} aria-label="Mark option ${KEYS[j]} as correct"><span class="option-key">${KEYS[j]}</span><input class="form-control form-control-sm" name="opt" required value="${esc(o)}" placeholder="Option ${KEYS[j]}" aria-label="Option ${KEYS[j]}"></div>`).join('')}`;
        wrap.appendChild(el);
        renumber();
      };
      const renumber = () => { $$('.question-item', wrap).forEach((el, i) => { el.querySelector('.repeater-index').textContent = i + 1; }); m.el.querySelector('#qCount').textContent = wrap.children.length; };
      (q?.questions?.length ? q.questions : [undefined, undefined]).forEach((qq) => addQ(qq));
      m.el.querySelector('#addQ').addEventListener('click', () => { addQ(); wrap.lastElementChild.querySelector('textarea').focus(); });
      wrap.addEventListener('click', (e) => {
        if (!e.target.closest('[data-rmq]')) return;
        if (wrap.children.length <= 1) { toast('At least one question is required.', 'warning'); return; }
        e.target.closest('.question-item').remove(); renumber();
      });
      m.el.querySelector('#qbSave').addEventListener('click', () => {
        const f = m.el.querySelector('#qbForm');
        if (!f.checkValidity()) { f.classList.add('was-validated'); toast('Please complete all questions and options.', 'warning'); return; }
        const questions = $$('.question-item', wrap).map((el) => ({
          q: el.querySelector('[name=q]').value.trim(),
          options: $$('[name=opt]', el).map((i) => i.value.trim()),
          answer: Number(el.querySelector('input[type=radio]:checked')?.value ?? 0),
        }));
        const dupe = questions.findIndex((qq) => new Set(qq.options.map((o) => o.toLowerCase())).size < 4);
        if (dupe >= 0) { toast(`Question ${dupe + 1} has duplicate options.`, 'warning'); return; }
        const data = { type, courseId: f.course.value, title: f.title.value.trim(), passMark: Number(f.pass.value), questions };
        if (type === 'exam') { data.duration = Number(f.duration.value); data.scheduledAt = f.date.value ? new Date(`${f.date.value}T10:00:00`).toISOString() : null; }
        if (q) { Store.update('quizzes', q.id, data); toast(`${cfg.label} updated.`, 'success'); }
        else { Store.insert('quizzes', { id: uid(type === 'exam' ? 'ex' : 'qz'), ...data, createdBy: user.id, createdAt: now() }); log(`${user.name} created the ${type} "${data.title}"`); toast(`${cfg.label} published to enrolled students.`, 'success'); }
        m.close(); render();
      });
    }

    $('#newAssess')?.addEventListener('click', () => builder());
    $('#assessList').addEventListener('click', (e) => {
      const b = e.target.closest('[data-results],[data-preview],[data-edit],[data-del]');
      if (!b) return;
      const q = Store.find('quizzes', b.dataset.results || b.dataset.preview || b.dataset.edit || b.dataset.del);
      if (!q) return;
      if (b.dataset.results) results(q);
      else if (b.dataset.preview) preview(q);
      else if (b.dataset.edit) {
        if (Store.where('results', (r) => r.quizId === q.id).length && !w.confirm('Students have already attempted this. Editing questions may make earlier results inconsistent. Continue?')) return;
        builder(q);
      } else if (w.confirm(`Delete "${q.title}" and all its results?`)) {
        Store.remove('quizzes', q.id); Store.removeWhere('results', (r) => r.quizId === q.id);
        toast(`${cfg.label} deleted.`, 'success'); render();
      }
    });
    render();
    if (canEdit && param('new') && courses.length) builder();
  }

  /* =========================================================
     Student: list → player → result
     ========================================================= */
  function studentList(type, cfg, user) {
    const page = $('#page');
    const courses = Data.coursesFor(user);
    const list = Store.where('quizzes', (q) => q.type === type && courses.some((c) => c.id === q.courseId));
    const myResults = Store.where('results', (r) => r.studentId === user.id);

    page.innerHTML = `
      <div class="page-head"><div><h2>${cfg.plural}</h2><p class="text-muted-x">${type === 'exam' ? 'Each exam can be attempted once and is timed. It submits automatically when time runs out.' : 'Practise as many times as you like — your best score is saved.'}</p></div></div>
      <div class="row g-3">${list.length ? list.map((q) => {
        const att = myResults.filter((r) => r.quizId === q.id).sort((a, b) => b.percent - a.percent);
        const best = att[0];
        const locked = type === 'exam' && att.length > 0;
        return `<div class="col-md-6 col-xl-4"><div class="card-x assess-card fade-up">
          <div class="d-flex justify-content-between align-items-start"><span class="stat-icon ${cfg.color}" style="width:46px;height:46px;font-size:1.2rem"><i class="bi bi-${cfg.icon}"></i></span>
            ${best ? `<span class="badge badge-soft ${best.percent >= (q.passMark || 50) ? 'green' : 'red'}">${type === 'exam' ? 'Score' : 'Best'} ${best.percent}%</span>` : '<span class="badge badge-soft orange">Not attempted</span>'}</div>
          <h3>${esc(q.title)}</h3><small class="text-muted-x">${esc(Data.course(q.courseId)?.title || '')}</small>
          <div class="assess-meta"><span><i class="bi bi-list-ol me-1"></i>${q.questions.length} questions</span>${q.duration ? `<span><i class="bi bi-stopwatch me-1"></i>${q.duration} min</span>` : ''}<span><i class="bi bi-flag me-1"></i>Pass ${q.passMark || 50}%</span>${type === 'quiz' ? `<span><i class="bi bi-arrow-repeat me-1"></i>${att.length} attempts</span>` : ''}</div>
          <div class="actions">${locked
            ? `<button class="btn btn-soft btn-sm flex-grow-1" data-view="${best.id}"><i class="bi bi-eye me-1"></i>View result</button>`
            : `<button class="btn btn-gradient btn-sm flex-grow-1" data-start="${q.id}"><i class="bi bi-play-fill me-1"></i>${att.length ? 'Retake' : 'Start'} ${cfg.label.toLowerCase()}</button>${best ? `<button class="btn btn-soft btn-sm" data-view="${best.id}" aria-label="View best result"><i class="bi bi-eye"></i></button>` : ''}`}</div>
        </div></div>`;
      }).join('') : `<div class="col-12"><div class="card-x">${UI.empty(cfg.icon, `No ${type === 'exam' ? 'exams' : 'quizzes'} available`, courses.length ? 'Your teachers have not published any yet.' : 'Enroll in a course to access assessments.', courses.length ? '' : '<a href="courses.html" class="btn btn-gradient">Browse courses</a>')}</div></div>`}</div>`;

    page.onclick = (e) => {
      const s = e.target.closest('[data-start]');
      const v = e.target.closest('[data-view]');
      if (s) {
        const q = Store.find('quizzes', s.dataset.start);
        if (type === 'exam') confirmExam(q, cfg, user); else player(q, cfg, user);
      } else if (v) {
        const r = Store.find('results', v.dataset.view);
        resultView(Store.find('quizzes', r.quizId), r, cfg, user);
      }
    };
  }

  function confirmExam(q, cfg, user) {
    const m = UI.modal({
      title: 'Before you begin',
      body: `<h6>${esc(q.title)}</h6><ul class="small text-muted-x mb-0">
        <li>${q.questions.length} multiple-choice questions · ${q.duration} minutes</li>
        <li>You can attempt this exam <strong class="text-reset">only once</strong>.</li>
        <li>The exam submits automatically when the timer reaches 00:00.</li>
        <li>Leaving or refreshing the page will end your attempt.</li>
        <li>Pass mark: ${q.passMark || 50}%</li></ul>`,
      footer: `<button class="btn btn-soft" data-bs-dismiss="modal">${t('cancel')}</button><button class="btn btn-gradient" id="beginExam"><i class="bi bi-play-fill me-1"></i>Begin exam</button>`,
    });
    m.el.querySelector('#beginExam').addEventListener('click', () => { m.close(); player(q, cfg, user); });
  }

  function player(q, cfg, user) {
    const page = $('#page');
    page.onclick = null;
    const total = q.questions.length;
    const answers = new Array(total).fill(null);
    const started = Date.now();
    let cur = 0;
    let remaining = q.type === 'exam' ? q.duration * 60 : null;
    let timer = null;
    let finished = false;
    const guard = (e) => { e.preventDefault(); e.returnValue = ''; };
    if (q.type === 'exam') {
      w.addEventListener('beforeunload', guard);
      // Record a zero-score attempt now so an exam cannot be restarted by refreshing.
      Store.insert('results', { id: `pending_${q.id}_${user.id}`, quizId: q.id, studentId: user.id, score: 0, total, percent: 0, takenAt: now(), timeTaken: 0, answers: [], incomplete: true });
    }

    page.innerHTML = `
      <div class="quiz-shell">
        <div class="card-x p-3 p-md-4 mb-3"><div class="quiz-top">
          <div class="min-w-0"><small class="text-muted-x">${esc(Data.course(q.courseId)?.title || '')}</small><h2 class="h5 mb-0">${esc(q.title)}</h2></div>
          ${remaining !== null ? `<div class="timer" id="timer" role="timer" aria-live="off"><i class="bi bi-stopwatch"></i><span>${fmtTime(remaining)}</span></div>` : `<button class="btn btn-soft btn-sm" id="quitQuiz"><i class="bi bi-x-lg me-1"></i>Quit</button>`}
        </div>
        <div class="d-flex justify-content-between small mt-3 mb-1"><span id="qPos"></span><span id="qAnswered"></span></div>
        <div id="qBar"></div></div>
        <div class="card-x p-4 p-md-5 mb-3"><div id="qBody"></div>
          <div class="d-flex justify-content-between gap-2 mt-4">
            <button class="btn btn-soft" id="qPrev"><i class="bi bi-arrow-left me-1"></i>Previous</button>
            <button class="btn btn-gradient" id="qNext">Next<i class="bi bi-arrow-right ms-1"></i></button>
          </div></div>
        <div class="card-x p-3 p-md-4"><div class="d-flex flex-wrap justify-content-between align-items-center gap-3">
          <div class="q-palette" id="qPalette" aria-label="Question navigator"></div>
          <button class="btn btn-success fw-bold" id="qSubmit"><i class="bi bi-send-check me-1"></i>Submit ${cfg.label.toLowerCase()}</button>
        </div></div>
      </div>`;

    function show() {
      const qq = q.questions[cur];
      const done = answers.filter((a) => a !== null).length;
      $('#qPos').textContent = `Question ${cur + 1} of ${total}`;
      $('#qAnswered').textContent = `${done} answered`;
      $('#qBar').innerHTML = UI.progress(Math.round((done / total) * 100));
      $('#qBody').innerHTML = `<div class="question-text" id="qText">${cur + 1}. ${esc(qq.q)}</div>
        <div role="radiogroup" aria-labelledby="qText">${qq.options.map((o, j) => `<label class="option-item ${answers[cur] === j ? 'selected' : ''}"><input type="radio" name="opt" value="${j}" ${answers[cur] === j ? 'checked' : ''}><span class="option-key">${KEYS[j]}</span><span>${esc(o)}</span></label>`).join('')}</div>`;
      $('#qPrev').disabled = cur === 0;
      $('#qNext').classList.toggle('d-none', cur === total - 1);
      $('#qPalette').innerHTML = q.questions.map((_, i) => `<button type="button" class="${i === cur ? 'current' : answers[i] !== null ? 'answered' : ''}" data-goto="${i}" aria-label="Question ${i + 1}${answers[i] !== null ? ', answered' : ''}">${i + 1}</button>`).join('');
    }

    $('#qBody').addEventListener('change', (e) => {
      if (e.target.name !== 'opt') return;
      answers[cur] = Number(e.target.value);
      show();
    });
    $('#qPrev').addEventListener('click', () => { if (cur > 0) { cur--; show(); } });
    $('#qNext').addEventListener('click', () => { if (cur < total - 1) { cur++; show(); } });
    $('#qPalette').addEventListener('click', (e) => { const b = e.target.closest('[data-goto]'); if (b) { cur = Number(b.dataset.goto); show(); } });
    $('#qSubmit').addEventListener('click', () => {
      const left = answers.filter((a) => a === null).length;
      if (left && !w.confirm(`You have ${left} unanswered question${left > 1 ? 's' : ''}. Submit anyway?`)) return;
      finish(false);
    });
    $('#quitQuiz')?.addEventListener('click', () => { if (w.confirm('Quit this quiz? Your answers will not be saved.')) run(q.type, user); });

    if (remaining !== null) {
      timer = setInterval(() => {
        remaining--;
        const el = $('#timer');
        if (el) {
          el.querySelector('span').textContent = fmtTime(Math.max(0, remaining));
          el.classList.toggle('warn', remaining <= 120 && remaining > 30);
          el.classList.toggle('danger', remaining <= 30);
          if (remaining === 60) toast('1 minute remaining!', 'warning');
        }
        if (remaining <= 0) finish(true);
      }, 1000);
    }

    function finish(auto) {
      if (finished) return;
      finished = true;
      clearInterval(timer);
      w.removeEventListener('beforeunload', guard);
      const score = q.questions.reduce((s, qq, i) => s + (answers[i] === qq.answer ? 1 : 0), 0);
      const rec = { quizId: q.id, studentId: user.id, score, total, percent: Math.round((score / total) * 100), takenAt: now(), timeTaken: Math.round((Date.now() - started) / 1000), answers, autoSubmitted: auto };
      let r;
      if (q.type === 'exam') { Store.remove('results', `pending_${q.id}_${user.id}`); r = Store.insert('results', { id: uid('res'), ...rec }); }
      else r = Store.insert('results', { id: uid('res'), ...rec });
      log(`${user.name} completed the ${q.type} "${q.title}" (${rec.percent}%)`);
      if (auto) toast('Time is up! Your exam was submitted automatically.', 'warning');
      resultView(q, r, cfg, user);
    }
    show();
  }

  function resultView(q, r, cfg, user) {
    const page = $('#page');
    page.onclick = null;
    const passed = r.percent >= (q.passMark || 50);
    const col = passed ? 'var(--success)' : 'var(--danger)';
    const hasAnswers = Array.isArray(r.answers) && r.answers.length === q.questions.length;
    page.innerHTML = `
      <div class="quiz-shell">
        <div class="card-x p-4 p-md-5 text-center mb-4 fade-up">
          <div class="score-ring mb-3" style="--val:${r.percent};--col:${col}"><div><strong>${r.percent}%</strong><small class="text-muted-x">${r.score}/${r.total}</small></div></div>
          <h2 class="h4 mb-1">${passed ? '🎉 Congratulations, you passed!' : 'Keep practising — you can do it!'}</h2>
          <p class="text-muted-x mb-4">${esc(q.title)} · Pass mark ${q.passMark || 50}%${r.incomplete ? ' · Attempt was not completed' : ''}</p>
          <div class="row g-3 justify-content-center mb-4">
            <div class="col-4 col-md-3"><div class="stat-value text-success">${r.score}</div><div class="stat-label">Correct</div></div>
            <div class="col-4 col-md-3"><div class="stat-value text-danger">${r.total - r.score}</div><div class="stat-label">Incorrect</div></div>
            <div class="col-4 col-md-3"><div class="stat-value">${fmtTime(r.timeTaken || 0)}</div><div class="stat-label">Time taken</div></div>
          </div>
          <div class="d-flex flex-wrap gap-2 justify-content-center">
            <button class="btn btn-soft" id="backList"><i class="bi bi-arrow-left me-1"></i>All ${q.type === 'exam' ? 'exams' : 'quizzes'}</button>
            ${q.type === 'quiz' ? '<button class="btn btn-gradient" id="retake"><i class="bi bi-arrow-repeat me-1"></i>Retake quiz</button>' : ''}
          </div>
        </div>
        ${hasAnswers ? `<div class="card-x p-4"><h3 class="h5 mb-3">Answer review</h3>
          ${q.questions.map((qq, i) => { const ok = r.answers[i] === qq.answer; return `<div class="review-item ${ok ? 'correct' : 'wrong'}">
            <strong class="small d-block mb-2">${i + 1}. ${esc(qq.q)}</strong>
            <div class="small">Your answer: <span class="${ok ? 'text-success' : 'text-danger'} fw-semibold">${r.answers[i] === null ? 'Not answered' : `${KEYS[r.answers[i]]}. ${esc(qq.options[r.answers[i]])}`}</span></div>
            ${ok ? '' : `<div class="small">Correct answer: <span class="text-success fw-semibold">${KEYS[qq.answer]}. ${esc(qq.options[qq.answer])}</span></div>`}</div>`; }).join('')}</div>` : ''}
      </div>`;
    $('#backList').addEventListener('click', () => run(q.type, user));
    $('#retake')?.addEventListener('click', () => player(q, cfg, user));
    w.scrollTo({ top: 0, behavior: 'smooth' });
  }

  LMS.Assessment = { run };
  LMS.page('quiz', (user) => run('quiz', user));
})(window, document);
