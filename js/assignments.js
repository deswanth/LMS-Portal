/* =============================================================
   LMS Portal — assignments.js
   Teacher: create assignments, review submissions, grade.
   Admin:   read-only overview of all assignments.
   Student: view assignments, submit / resubmit, see grades.
   ============================================================= */
(function (w, d) {
  'use strict';
  const { Store, Data, UI, esc, toast, t, $, $$, fmtDate, fmtDateTime, fmtSize, dueLabel, daysUntil, uid, now, log } = LMS;

  LMS.page('assignments', (user) => (user.role === 'student' ? studentView(user) : staffView(user)));

  const isGraded = (s) => s && s.grade !== null && s.grade !== undefined && s.grade !== '';

  /* ---------- Teacher / Admin ---------- */
  function staffView(user) {
    const page = $('#page');
    const courses = Data.coursesFor(user);
    const canCreate = user.role === 'teacher';
    const minDate = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

    page.innerHTML = `
      <div class="page-head"><div><h2>${t('nav.assignments')}</h2><p class="text-muted-x">${canCreate ? 'Create assignments and review student submissions.' : 'Overview of assignments across all courses.'}</p></div></div>
      <div class="row g-4">
        ${canCreate ? `<div class="col-xl-4"><div class="card-x p-4 preview-sticky">
          <h3 class="h5 mb-3" id="asgFormTitle"><i class="bi bi-clipboard-plus me-2 text-primary"></i>New assignment</h3>
          ${courses.length ? `<form id="asgForm" novalidate>
            <input type="hidden" name="asgId">
            <div class="mb-3"><label class="form-label" for="aCourse">Course *</label><select id="aCourse" name="course" class="form-select" required>${UI.courseOptions(courses)}</select><div class="invalid-feedback">Select a course.</div></div>
            <div class="mb-3"><label class="form-label" for="aTitle">Title *</label><input id="aTitle" name="title" class="form-control" required minlength="4" maxlength="100" placeholder="e.g. Build a landing page"><div class="invalid-feedback">Enter at least 4 characters.</div></div>
            <div class="row g-3 mb-3">
              <div class="col-7"><label class="form-label" for="aDue">Due date *</label><input id="aDue" name="due" type="date" class="form-control" required min="${minDate}"><div class="invalid-feedback">Choose today or a future date.</div></div>
              <div class="col-5"><label class="form-label" for="aMarks">Max marks *</label><input id="aMarks" name="marks" type="number" class="form-control" required min="1" max="1000" value="100"><div class="invalid-feedback">1–1000</div></div>
            </div>
            <div class="mb-3"><label class="form-label" for="aDesc">Instructions *</label><textarea id="aDesc" name="desc" rows="4" class="form-control" required minlength="15" placeholder="Describe the task, deliverables and format…"></textarea><div class="invalid-feedback">Write at least 15 characters.</div></div>
            <div class="d-flex gap-2"><button class="btn btn-gradient flex-grow-1" type="submit"><i class="bi bi-check2 me-1"></i><span id="asgSubmitLabel">Create assignment</span></button><button class="btn btn-soft d-none" type="button" id="asgCancel">${t('cancel')}</button></div>
          </form>` : UI.empty('collection', 'No courses', 'Create a course first.', '<a class="btn btn-gradient" href="create-course.html">Create course</a>')}
        </div></div>` : ''}
        <div class="${canCreate ? 'col-xl-8' : 'col-12'}">
          <div class="card-x p-3 p-md-4">
            <div class="card-head flex-wrap"><h3>All assignments</h3><select id="aFilter" class="form-select form-select-sm w-auto" aria-label="Filter by course">${UI.courseOptions(courses, '', 'All courses')}</select></div>
            <div id="asgList"></div>
          </div>
        </div>
      </div>`;

    function render() {
      const filter = $('#aFilter').value;
      const list = Store.where('assignments', (a) => courses.some((c) => c.id === a.courseId) && (!filter || a.courseId === filter)).sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));
      $('#asgList').innerHTML = list.length ? `<div class="table-wrap"><table class="table table-hover">
        <thead><tr><th>Assignment</th><th>Due</th><th class="text-center">Submissions</th><th>Status</th><th class="text-end">Actions</th></tr></thead>
        <tbody>${list.map((a) => {
          const subs = Store.where('submissions', (s) => s.assignmentId === a.id);
          const enrolled = Data.studentCount(a.courseId);
          const ungraded = subs.filter((s) => !isGraded(s)).length;
          const open = daysUntil(a.dueDate) >= 0;
          const own = user.role === 'admin' || Data.course(a.courseId)?.teacherId === user.id;
          return `<tr>
            <td><strong class="d-block">${esc(a.title)}</strong><small class="text-muted-x">${esc(Data.course(a.courseId)?.title || '')} · ${a.maxMarks} marks</small></td>
            <td class="small text-nowrap">${fmtDate(a.dueDate)}<br><small class="${open ? 'text-muted-x' : 'text-danger'}">${dueLabel(a.dueDate)}</small></td>
            <td class="text-center"><strong>${subs.length}</strong><small class="text-muted-x">/${enrolled}</small>${ungraded ? `<br><span class="badge badge-soft orange">${ungraded} to grade</span>` : ''}</td>
            <td>${open ? '<span class="badge badge-soft green">Open</span>' : '<span class="badge badge-soft gray">Closed</span>'}</td>
            <td><div class="table-actions">
              <button class="btn btn-soft" data-review="${a.id}" title="Review submissions" aria-label="Review submissions for ${esc(a.title)}"><i class="bi bi-inbox"></i></button>
              ${canCreate && own ? `<button class="btn btn-soft" data-edit="${a.id}" title="Edit" aria-label="Edit ${esc(a.title)}"><i class="bi bi-pencil"></i></button>
              <button class="btn btn-outline-danger" data-del="${a.id}" title="Delete" aria-label="Delete ${esc(a.title)}"><i class="bi bi-trash"></i></button>` : ''}
            </div></td></tr>`;
        }).join('')}</tbody></table></div>` : UI.empty('clipboard', 'No assignments yet', canCreate ? 'Use the form to create your first assignment.' : '');
    }

    function review(a) {
      const subs = Store.where('submissions', (s) => s.assignmentId === a.id).sort((x, y) => new Date(y.submittedAt) - new Date(x.submittedAt));
      const enrolled = Store.where('enrollments', (e) => e.courseId === a.courseId).map((e) => e.studentId);
      const missing = enrolled.filter((sid) => !subs.some((s) => s.studentId === sid));
      const canGrade = user.role === 'teacher';
      const m = UI.modal({
        title: `Submissions — ${a.title}`,
        size: 'modal-lg',
        body: `<p class="small text-muted-x">${esc(a.description)}</p>
          ${subs.length ? subs.map((s) => {
            const st = Data.user(s.studentId);
            const late = new Date(s.submittedAt) > new Date(a.dueDate);
            return `<div class="submission-item" data-sub="${s.id}">
              <div class="d-flex flex-wrap align-items-center gap-2 mb-2">${UI.avatar(st)}<div><strong class="small d-block">${esc(st?.name || 'Student')}</strong><small class="text-muted-x">Submitted ${fmtDateTime(s.submittedAt)}</small></div>
                ${late ? '<span class="badge badge-soft red">Late</span>' : '<span class="badge badge-soft green">On time</span>'}
                <span class="ms-auto file-chip"><i class="bi bi-paperclip"></i>${esc(s.fileName)} · ${fmtSize(s.fileSize)}</span></div>
              ${s.note ? `<p class="small mb-2"><i class="bi bi-chat-left-text me-1 text-muted-x"></i>${esc(s.note)}</p>` : ''}
              ${canGrade ? `<div class="row g-2 align-items-end">
                <div class="col-sm-3"><label class="form-label small mb-1">Marks / ${a.maxMarks}</label><input type="number" class="form-control form-control-sm" name="grade" min="0" max="${a.maxMarks}" value="${isGraded(s) ? s.grade : ''}"></div>
                <div class="col-sm-6"><label class="form-label small mb-1">Remarks</label><input class="form-control form-control-sm" name="remarks" maxlength="200" value="${esc(s.remarks || '')}" placeholder="Feedback for the student"></div>
                <div class="col-sm-3"><button class="btn btn-gradient btn-sm w-100" data-save="${s.id}">${isGraded(s) ? 'Update' : 'Save grade'}</button></div></div>`
                : `<small class="text-muted-x">Grade: <strong class="text-reset">${isGraded(s) ? `${s.grade}/${a.maxMarks}` : 'Not graded'}</strong></small>`}
            </div>`;
          }).join('') : UI.empty('inbox', 'No submissions yet')}
          ${missing.length ? `<h6 class="mt-4">Not submitted (${missing.length})</h6><div class="d-flex flex-wrap gap-2">${missing.map((sid) => `<span class="file-chip">${esc(Data.user(sid)?.name || 'Student')}</span>`).join('')}</div>` : ''}`,
      });
      m.el.addEventListener('click', (e) => {
        const b = e.target.closest('[data-save]');
        if (!b) return;
        const box = b.closest('[data-sub]');
        const g = box.querySelector('[name=grade]');
        const val = Number(g.value);
        if (g.value === '' || Number.isNaN(val) || val < 0 || val > a.maxMarks) { g.classList.add('is-invalid'); toast(`Enter marks between 0 and ${a.maxMarks}.`, 'warning'); return; }
        g.classList.remove('is-invalid');
        const s = Store.update('submissions', b.dataset.save, { grade: val, remarks: box.querySelector('[name=remarks]').value.trim(), gradedAt: now() });
        log(`${user.name} graded ${Data.user(s.studentId)?.name}'s "${a.title}" (${val}/${a.maxMarks})`);
        b.textContent = 'Update';
        toast('Grade saved.', 'success');
        render();
      });
    }

    const form = $('#asgForm');
    const resetForm = () => {
      form.reset(); form.asgId.value = ''; form.classList.remove('was-validated');
      $('#asgFormTitle').innerHTML = '<i class="bi bi-clipboard-plus me-2 text-primary"></i>New assignment';
      $('#asgSubmitLabel').textContent = 'Create assignment';
      $('#asgCancel').classList.add('d-none');
      form.due.min = minDate;
    };
    form?.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!form.checkValidity()) { form.classList.add('was-validated'); return; }
      const data = { courseId: form.course.value, title: form.title.value.trim(), description: form.desc.value.trim(), dueDate: new Date(`${form.due.value}T23:59:00`).toISOString(), maxMarks: Number(form.marks.value) };
      if (form.asgId.value) { Store.update('assignments', form.asgId.value, data); toast('Assignment updated.', 'success'); }
      else { Store.insert('assignments', { id: uid('asg'), ...data, createdBy: user.id, createdAt: now() }); log(`${user.name} created the assignment "${data.title}"`); toast('Assignment created and visible to enrolled students.', 'success'); }
      resetForm(); render();
    });
    $('#asgCancel')?.addEventListener('click', resetForm);

    $('#asgList').addEventListener('click', (e) => {
      const b = e.target.closest('[data-review],[data-edit],[data-del]');
      if (!b) return;
      const a = Store.find('assignments', b.dataset.review || b.dataset.edit || b.dataset.del);
      if (!a) return;
      if (b.dataset.review) review(a);
      else if (b.dataset.edit) {
        form.asgId.value = a.id; form.course.value = a.courseId; form.title.value = a.title; form.desc.value = a.description; form.marks.value = a.maxMarks;
        form.due.removeAttribute('min'); form.due.value = a.dueDate.slice(0, 10);
        $('#asgFormTitle').innerHTML = '<i class="bi bi-pencil-square me-2 text-primary"></i>Edit assignment';
        $('#asgSubmitLabel').textContent = 'Save changes';
        $('#asgCancel').classList.remove('d-none');
        form.title.focus();
      } else if (w.confirm(`Delete "${a.title}" and all its submissions?`)) {
        Store.remove('assignments', a.id);
        Store.removeWhere('submissions', (s) => s.assignmentId === a.id);
        toast('Assignment deleted.', 'success'); render();
      }
    });
    $('#aFilter').addEventListener('change', render);
    render();
  }

  /* ---------- Student ---------- */
  function studentView(user) {
    const page = $('#page');
    const courses = Data.coursesFor(user);
    let tab = 'all';

    page.innerHTML = `
      <div class="page-head"><div><h2>${t('nav.assignments')}</h2><p class="text-muted-x">Submit your work before the deadline and check your grades.</p></div></div>
      <div class="row g-3 mb-4" id="asgStats"></div>
      <div class="card-x p-3 mb-4"><ul class="nav nav-pills pills-x" role="tablist">
        ${[['all', 'All'], ['pending', 'Pending'], ['submitted', 'Submitted'], ['graded', 'Graded'], ['overdue', 'Overdue']].map(([k, l]) => `<li class="nav-item"><button class="nav-link ${k === tab ? 'active' : ''}" data-tab="${k}" role="tab">${l}</button></li>`).join('')}
      </ul></div>
      <div class="row g-3" id="asgCards"></div>`;

    function status(a, s) {
      if (isGraded(s)) return 'graded';
      if (s) return 'submitted';
      return daysUntil(a.dueDate) < 0 ? 'overdue' : 'pending';
    }
    const badge = { pending: '<span class="badge badge-soft orange">Pending</span>', submitted: '<span class="badge badge-soft">Submitted</span>', graded: '<span class="badge badge-soft green">Graded</span>', overdue: '<span class="badge badge-soft red">Overdue</span>' };

    function render() {
      const subs = Store.where('submissions', (s) => s.studentId === user.id);
      const items = Store.where('assignments', (a) => courses.some((c) => c.id === a.courseId))
        .map((a) => { const s = subs.find((x) => x.assignmentId === a.id); return { a, s, st: status(a, s) }; })
        .sort((x, y) => new Date(x.a.dueDate) - new Date(y.a.dueDate));
      const count = (k) => items.filter((i) => i.st === k).length;
      $('#asgStats').innerHTML = UI.stat('hourglass-split', 'Pending', count('pending'), 'warning') + UI.stat('send-check', 'Submitted', count('submitted'), 'primary')
        + UI.stat('patch-check', 'Graded', count('graded'), 'success') + UI.stat('exclamation-octagon', 'Overdue', count('overdue'), 'danger');
      const list = items.filter((i) => tab === 'all' || i.st === tab);
      $('#asgCards').innerHTML = list.length ? list.map(({ a, s, st }) => `
        <div class="col-lg-6"><div class="card-x p-4 h-100 d-flex flex-column fade-up">
          <div class="d-flex justify-content-between gap-2 mb-2"><span class="badge badge-soft purple">${esc(Data.course(a.courseId)?.title || '')}</span>${badge[st]}</div>
          <h3 class="h6 mb-2">${esc(a.title)}</h3>
          <p class="small text-muted-x mb-3">${esc(a.description)}</p>
          <div class="d-flex flex-wrap gap-3 small mb-3"><span><i class="bi bi-calendar-event me-1"></i>${fmtDate(a.dueDate)}</span><span class="${st === 'overdue' ? 'text-danger' : 'text-muted-x'}"><i class="bi bi-clock me-1"></i>${dueLabel(a.dueDate)}</span><span class="text-muted-x"><i class="bi bi-award me-1"></i>${a.maxMarks} marks</span></div>
          ${s ? `<div class="submission-item mb-3"><span class="file-chip"><i class="bi bi-paperclip"></i>${esc(s.fileName)}</span> <small class="text-muted-x ms-1">${fmtDateTime(s.submittedAt)}</small>
            ${isGraded(s) ? `<div class="mt-2"><strong class="text-success">${s.grade}/${a.maxMarks}</strong>${s.remarks ? `<small class="d-block text-muted-x mt-1"><i class="bi bi-chat-quote me-1"></i>${esc(s.remarks)}</small>` : ''}</div>` : ''}</div>` : ''}
          <div class="mt-auto">${st === 'graded' ? '' : `<button class="btn ${s ? 'btn-soft' : 'btn-gradient'} btn-sm" data-submit="${a.id}"><i class="bi bi-upload me-1"></i>${s ? 'Resubmit' : st === 'overdue' ? 'Submit late' : 'Submit assignment'}</button>`}</div>
        </div></div>`).join('') : `<div class="col-12"><div class="card-x">${UI.empty('clipboard-check', 'Nothing here', courses.length ? 'No assignments in this category.' : 'Enroll in a course to receive assignments.')}</div></div>`;
    }

    function submit(a) {
      const existing = Store.all('submissions').find((s) => s.assignmentId === a.id && s.studentId === user.id);
      const m = UI.modal({
        title: `Submit — ${a.title}`,
        body: `<form id="subForm" novalidate>
          <p class="small text-muted-x">${esc(a.description)}</p>
          <div class="alert ${daysUntil(a.dueDate) < 0 ? 'alert-danger' : 'alert-info'} small py-2"><i class="bi bi-clock me-1"></i>${fmtDate(a.dueDate)} — ${dueLabel(a.dueDate)}</div>
          <div class="mb-3"><label class="form-label" for="subFile">Your file *</label><input id="subFile" name="file" type="file" class="form-control" required><div class="invalid-feedback">Please choose a file to submit.</div>
            <small class="text-muted-x">Demo: the file stays on your device — its name and size are recorded.</small></div>
          <div><label class="form-label" for="subNote">Note to teacher</label><textarea id="subNote" name="note" rows="3" class="form-control" maxlength="300" placeholder="Optional">${esc(existing?.note || '')}</textarea></div>
        </form>`,
        footer: `<button class="btn btn-soft" data-bs-dismiss="modal">${t('cancel')}</button><button class="btn btn-gradient" id="subSave"><i class="bi bi-send me-1"></i>Submit</button>`,
      });
      m.el.querySelector('#subSave').addEventListener('click', () => {
        const f = m.el.querySelector('#subForm');
        if (!f.checkValidity()) { f.classList.add('was-validated'); return; }
        const file = f.file.files[0];
        const data = { assignmentId: a.id, studentId: user.id, fileName: file.name, fileSize: file.size, note: f.note.value.trim(), submittedAt: now(), grade: null, remarks: '' };
        if (existing) Store.update('submissions', existing.id, data); else Store.insert('submissions', { id: uid('sub'), ...data });
        log(`${user.name} submitted "${a.title}"`);
        toast('Assignment submitted successfully!', 'success');
        m.close(); render();
      });
    }

    $$('[data-tab]').forEach((b) => b.addEventListener('click', () => { tab = b.dataset.tab; $$('[data-tab]').forEach((x) => x.classList.toggle('active', x === b)); render(); }));
    $('#asgCards').addEventListener('click', (e) => { const b = e.target.closest('[data-submit]'); if (b) submit(Store.find('assignments', b.dataset.submit)); });
    render();
  }
})(window, document);
