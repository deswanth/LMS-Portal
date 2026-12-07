/* =============================================================
   LMS Portal — dashboard.js
   Shared application shell and UI widgets:
     • LMS.layout(user)  – role-based sidebar, topbar, notifications
     • LMS.UI            – stat cards, empty states, modals, stars,
                           progress bars, course thumbnails, CSV export
   ============================================================= */
(function (w, d) {
  'use strict';
  const { Store, Data, esc, initials, t, $, timeAgo, dueLabel, daysUntil } = LMS;

  /* ---------- Navigation per role ---------- */
  const NAV = {
    admin: [
      ['admin-dashboard.html', 'speedometer2', 'nav.dashboard'],
      ['manage-users.html', 'people', 'nav.users'],
      ['courses.html', 'collection-play', 'nav.courses'],
      ['create-course.html', 'plus-square', 'nav.addCourse'],
      ['reports.html', 'bar-chart-line', 'nav.reports'],
      ['quiz.html', 'patch-question', 'nav.quizzes'],
      ['exams.html', 'journal-text', 'nav.exams'],
      ['feedback.html', 'chat-square-heart', 'nav.feedback'],
    ],
    teacher: [
      ['teacher-dashboard.html', 'speedometer2', 'nav.dashboard'],
      ['courses.html', 'collection-play', 'nav.courses'],
      ['create-course.html', 'plus-square', 'nav.addCourse'],
      ['video-lessons.html', 'play-btn', 'nav.lessons'],
      ['study-materials.html', 'folder2-open', 'nav.materials'],
      ['quiz.html', 'patch-question', 'nav.quizzes'],
      ['exams.html', 'journal-text', 'nav.exams'],
      ['assignments.html', 'clipboard-check', 'nav.assignments'],
      ['calendar.html', 'calendar3', 'nav.calendar'],
      ['reports.html', 'graph-up-arrow', 'nav.progress'],
      ['feedback.html', 'chat-square-heart', 'nav.feedback'],
    ],
    student: [
      ['student-dashboard.html', 'speedometer2', 'nav.dashboard'],
      ['courses.html', 'collection-play', 'nav.courses'],
      ['video-lessons.html', 'play-btn', 'nav.lessons'],
      ['study-materials.html', 'folder2-open', 'nav.materials'],
      ['quiz.html', 'patch-question', 'nav.quizzes'],
      ['exams.html', 'journal-text', 'nav.exams'],
      ['assignments.html', 'clipboard-check', 'nav.assignments'],
      ['calendar.html', 'calendar3', 'nav.calendar'],
      ['certificates.html', 'award', 'nav.certificates'],
      ['feedback.html', 'chat-square-heart', 'nav.feedback'],
    ],
  };

  function greeting() {
    const h = new Date().getHours();
    return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  }

  /* ---------- Notifications per role ---------- */
  function notifications(user) {
    const items = [];
    if (user.role === 'student') {
      const courseIds = Data.coursesFor(user).map((c) => c.id);
      const subs = Store.where('submissions', (s) => s.studentId === user.id);
      Store.where('assignments', (a) => courseIds.includes(a.courseId))
        .filter((a) => !subs.some((s) => s.assignmentId === a.id) && daysUntil(a.dueDate) <= 7)
        .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
        .forEach((a) => items.push({ icon: daysUntil(a.dueDate) < 0 ? 'exclamation-octagon' : 'clipboard-check', title: a.title, sub: dueLabel(a.dueDate), href: 'assignments.html' }));
      subs.filter((s) => s.grade !== null && s.grade !== undefined).slice(-3).forEach((s) => {
        const a = Store.find('assignments', s.assignmentId);
        if (a) items.push({ icon: 'patch-check', title: `Graded: ${a.title}`, sub: `${s.grade}/${a.maxMarks} marks`, href: 'assignments.html' });
      });
    } else if (user.role === 'teacher') {
      const courseIds = Data.coursesFor(user).map((c) => c.id);
      const asg = Store.where('assignments', (a) => courseIds.includes(a.courseId));
      Store.where('submissions', (s) => (s.grade === null || s.grade === undefined) && asg.some((a) => a.id === s.assignmentId)).forEach((s) => {
        const a = asg.find((x) => x.id === s.assignmentId);
        items.push({ icon: 'inbox', title: `${Data.user(s.studentId)?.name || 'A student'} submitted`, sub: a.title, href: 'assignments.html' });
      });
      Store.where('feedback', (f) => courseIds.includes(f.courseId)).slice(-3).forEach((f) => items.push({ icon: 'star', title: `New ${f.rating}★ review`, sub: Data.course(f.courseId)?.title, href: 'feedback.html' }));
    } else {
      Store.all('activity').slice(0, 6).forEach((a) => items.push({ icon: 'activity', title: a.text, sub: timeAgo(a.at), href: 'reports.html' }));
    }
    return items;
  }

  /* ---------- App shell ---------- */
  LMS.layout = function layout(user) {
    const pageFile = w.location.pathname.split('/').pop() || 'index.html';
    const side = $('#sidebar');
    const top = $('#topbar');
    const nav = NAV[user.role] || [];
    const roleLabel = t(`role.${user.role}`, user.role);

    side.innerHTML = `
      <a class="brand" href="index.html" aria-label="LMS Portal home">
        <span class="brand-logo"><i class="bi bi-mortarboard-fill"></i></span>
        <span>LMS Portal<small>${esc(roleLabel)} workspace</small></span>
      </a>
      <div class="side-label">${t('nav.menu')}</div>
      <nav class="side-nav">
        ${nav.map(([href, icon, key]) => `<a href="${href}" class="side-link ${href === pageFile ? 'active' : ''}" ${href === pageFile ? 'aria-current="page"' : ''}><i class="bi bi-${icon}"></i><span>${t(key)}</span></a>`).join('')}
      </nav>
      <div class="side-footer">
        <div class="side-user">
          <span class="avatar avatar-${user.role}">${esc(initials(user.name))}</span>
          <div class="min-w-0"><strong class="truncate">${esc(user.name)}</strong><small>${esc(roleLabel)}</small></div>
        </div>
        <button type="button" class="btn btn-sm btn-outline-danger w-100 mt-3" data-logout><i class="bi bi-box-arrow-right me-1"></i>${t('nav.logout')}</button>
      </div>`;

    const notes = notifications(user);
    const title = d.body.dataset.title || d.title.split('|')[0].trim();
    top.innerHTML = `
      <button class="btn-icon d-lg-none" id="sidebarToggle" aria-label="Open menu" aria-controls="sidebar" aria-expanded="false"><i class="bi bi-list"></i></button>
      <div class="topbar-title">
        <h1>${esc(title)}</h1>
        <small class="text-muted-x">${greeting()}, ${esc(user.name.split(' ')[0])} 👋</small>
      </div>
      <div class="topbar-actions">
        <select class="form-select form-select-sm lang-select" data-lang-select aria-label="Interface language"></select>
        <button class="btn-icon" type="button" data-theme-toggle aria-label="Toggle theme"></button>
        <div class="dropdown">
          <button class="btn-icon" type="button" data-bs-toggle="dropdown" aria-expanded="false" aria-label="Notifications (${notes.length})">
            <i class="bi bi-bell"></i>${notes.length ? `<span class="notif-dot">${notes.length > 9 ? '9+' : notes.length}</span>` : ''}
          </button>
          <div class="dropdown-menu dropdown-menu-end notif-menu">
            <div class="d-flex justify-content-between align-items-center px-2 py-1 mb-1"><strong>Notifications</strong><span class="badge-soft badge">${notes.length}</span></div>
            ${notes.length ? notes.map((n) => `<a class="notif-item" href="${n.href}"><span class="notif-icon"><i class="bi bi-${n.icon}"></i></span><span class="min-w-0"><span class="d-block fw-semibold small">${esc(n.title)}</span><small class="text-muted-x">${esc(n.sub || '')}</small></span></a>`).join('')
              : '<p class="text-muted-x small text-center py-3 mb-0">You are all caught up 🎉</p>'}
          </div>
        </div>
        <div class="dropdown">
          <button class="user-chip" type="button" data-bs-toggle="dropdown" aria-expanded="false" aria-label="Account menu">
            <span class="avatar avatar-sm avatar-${user.role}">${esc(initials(user.name))}</span>
            <span class="user-name small fw-semibold">${esc(user.name.split(' ')[0])}</span>
            <i class="bi bi-chevron-down small text-muted-x"></i>
          </button>
          <ul class="dropdown-menu dropdown-menu-end">
            <li class="px-2 py-1"><strong class="d-block">${esc(user.name)}</strong><small class="text-muted-x">${esc(user.email)}</small></li>
            <li><hr class="dropdown-divider"></li>
            <li><a class="dropdown-item" href="${LMS.Auth.home(user.role)}"><i class="bi bi-speedometer2 me-2"></i>${t('nav.dashboard')}</a></li>
            <li><button class="dropdown-item" type="button" id="profileBtn"><i class="bi bi-person-gear me-2"></i>Profile settings</button></li>
            <li><a class="dropdown-item" href="index.html"><i class="bi bi-house me-2"></i>${t('nav.home')}</a></li>
            <li><hr class="dropdown-divider"></li>
            <li><button class="dropdown-item text-danger" type="button" data-logout><i class="bi bi-box-arrow-right me-2"></i>${t('nav.logout')}</button></li>
          </ul>
        </div>
      </div>`;

    // Mobile drawer
    const overlay = d.createElement('div');
    overlay.className = 'sidebar-overlay';
    d.body.appendChild(overlay);
    const toggleBtn = $('#sidebarToggle');
    const setOpen = (open) => { d.body.classList.toggle('sidebar-open', open); toggleBtn.setAttribute('aria-expanded', String(open)); };
    toggleBtn.addEventListener('click', () => setOpen(!d.body.classList.contains('sidebar-open')));
    overlay.addEventListener('click', () => setOpen(false));
    d.addEventListener('keydown', (e) => { if (e.key === 'Escape') setOpen(false); });

    $('#profileBtn').addEventListener('click', () => profileModal(user));

    // Footer
    const main = $('.main');
    if (main && !$('.app-footer')) {
      const f = d.createElement('footer');
      f.className = 'app-footer';
      f.innerHTML = `© ${new Date().getFullYear()} LMS Portal · Frontend demo — data is stored in this browser only.`;
      main.appendChild(f);
    }
  };

  /* ---------- Profile management ---------- */
  function profileModal(user) {
    const m = UI.modal({
      title: 'Profile settings',
      body: `<form id="profileForm" novalidate>
        <div class="text-center mb-3"><span class="avatar avatar-${user.role}" style="width:72px;height:72px;font-size:1.4rem;border-radius:20px">${esc(initials(user.name))}</span></div>
        <div class="mb-3"><label class="form-label" for="pfName">Full name</label><input id="pfName" class="form-control" name="name" value="${esc(user.name)}" required minlength="3"><div class="invalid-feedback">Enter at least 3 characters.</div></div>
        <div class="mb-3"><label class="form-label" for="pfEmail">Email</label><input id="pfEmail" class="form-control" value="${esc(user.email)}" disabled></div>
        <div class="mb-1"><label class="form-label" for="pfPw">New password <span class="text-muted-x fw-normal">(optional)</span></label><input id="pfPw" type="password" class="form-control" name="password" minlength="6" autocomplete="new-password"><div class="invalid-feedback">Use at least 6 characters.</div></div>
      </form>`,
      footer: `<button class="btn btn-soft" data-bs-dismiss="modal">${t('cancel')}</button><button class="btn btn-gradient" id="pfSave">${t('save')}</button>`,
    });
    m.el.querySelector('#pfSave').addEventListener('click', () => {
      const f = m.el.querySelector('#profileForm');
      if (!f.checkValidity()) { f.classList.add('was-validated'); return; }
      const patch = { name: f.name.value.trim() };
      if (f.password.value) patch.password = f.password.value;
      Store.update('users', user.id, patch);
      LMS.flash('Profile updated successfully.', 'success');
      w.location.reload();
    });
  }

  /* ---------- Reusable UI widgets ---------- */
  const UI = {
    stat(icon, label, value, color = 'primary', sub = '') {
      return `<div class="col-6 col-xl-3"><div class="card-x stat-card fade-up">
        <div class="stat-icon ${color}"><i class="bi bi-${icon}"></i></div>
        <div class="min-w-0"><div class="stat-value">${value}</div><div class="stat-label">${esc(label)}</div>${sub ? `<small class="text-muted-x">${sub}</small>` : ''}</div>
      </div></div>`;
    },
    empty(icon, title, text = '', action = '') {
      return `<div class="empty-state"><i class="bi bi-${icon}"></i><h4>${esc(title)}</h4>${text ? `<p class="mb-3">${esc(text)}</p>` : ''}${action}</div>`;
    },
    welcome(title, text, action = '') {
      return `<section class="welcome-banner fade-up"><div class="d-flex flex-wrap justify-content-between align-items-center gap-3">
        <div><h2>${title}</h2><p>${text}</p></div>${action}</div></section>`;
    },
    progress(pct, cls = '') {
      return `<div class="progress progress-x ${cls}" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="Progress ${pct}%"><div class="progress-bar" style="width:${pct}%"></div></div>`;
    },
    stars(r) {
      let s = '';
      for (let i = 1; i <= 5; i++) s += `<i class="bi bi-star${r >= i ? '-fill' : r >= i - 0.5 ? '-half' : ''}"></i>`;
      return `<span class="stars" title="${r ? r.toFixed(1) : 'No'} rating" aria-label="Rated ${r.toFixed(1)} out of 5">${s}</span>`;
    },
    thumb(c, cls = '') {
      const [c1, c2] = c.color || ['#3B82F6', '#8B5CF6'];
      return `<div class="course-thumb ${cls}" style="--c1:${esc(c1)};--c2:${esc(c2)}" aria-hidden="true"><i class="bi bi-${esc(c.icon || 'book')}"></i></div>`;
    },
    avatar(u, cls = 'avatar-sm') {
      return `<span class="avatar ${cls} avatar-${u?.role || 'student'}">${esc(initials(u?.name))}</span>`;
    },
    roleBadge(role) {
      const map = { admin: 'red', teacher: 'purple', student: '' };
      return `<span class="badge badge-soft ${map[role] || ''}">${esc(t(`role.${role}`, role))}</span>`;
    },
    /** Creates a Bootstrap modal on the fly and removes it when hidden. */
    modal({ title, body, footer = '', size = '' }) {
      const el = d.createElement('div');
      el.className = 'modal fade';
      el.tabIndex = -1;
      el.setAttribute('aria-labelledby', 'dynModalTitle');
      el.innerHTML = `<div class="modal-dialog modal-dialog-centered modal-dialog-scrollable ${size}"><div class="modal-content">
        <div class="modal-header"><h5 class="modal-title" id="dynModalTitle">${esc(title)}</h5><button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button></div>
        <div class="modal-body">${body}</div>${footer ? `<div class="modal-footer">${footer}</div>` : ''}</div></div>`;
      d.body.appendChild(el);
      const instance = new w.bootstrap.Modal(el);
      el.addEventListener('hidden.bs.modal', () => { instance.dispose(); el.remove(); });
      instance.show();
      return { el, instance, close: () => instance.hide() };
    },
    /** Downloads rows (array of arrays) as a CSV file. */
    csv(filename, rows) {
      const text = rows.map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
      const url = URL.createObjectURL(new Blob(['﻿' + text], { type: 'text/csv;charset=utf-8' }));
      const a = d.createElement('a');
      a.href = url; a.download = filename; d.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    },
    courseOptions(courses, selected = '', placeholder = 'Select a course') {
      return `<option value="">${esc(placeholder)}</option>` + courses.map((c) => `<option value="${c.id}" ${c.id === selected ? 'selected' : ''}>${esc(c.title)}</option>`).join('');
    },
  };

  LMS.UI = UI;
})(window, document);
