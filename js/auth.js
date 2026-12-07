/* =============================================================
   LMS Portal — auth.js
   Core layer loaded first on every page:
     • Utils  – escaping, dates, toasts, files, flash messages
     • Store  – LocalStorage collections (demo database)
     • Auth   – demo login / registration / role guard (SessionStorage)
     • Data   – shared domain helpers (enrollment, progress, favourites)
     • Seed   – demonstration data
     • Boot   – page bootstrapping (guard → layout → page module)
   NOTE: Frontend-only demo. Passwords are stored in plain text in the
   browser and this is NOT secure authentication.
   ============================================================= */
(function (w, d) {
  'use strict';

  const PREFIX = 'lms_';
  const SESSION_KEY = 'lms_session';
  const FLASH_KEY = 'lms_flash';
  const SEED_VERSION = '1.1.0'; // bump to re-seed browsers with new sample data
  const SAMPLE_VIDEO = 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4';
  const MAX_INLINE_FILE = 1.5 * 1024 * 1024; // files ≤ 1.5 MB are kept in LocalStorage

  /* ---------------------------------------------------------
     1. Utilities
     --------------------------------------------------------- */
  const $ = (sel, root = d) => root.querySelector(sel);
  const $$ = (sel, root = d) => Array.from(root.querySelectorAll(sel));
  const uid = (p = 'id') => `${p}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const cap = (s) => String(s || '').charAt(0).toUpperCase() + String(s || '').slice(1);
  const param = (k) => new URLSearchParams(w.location.search).get(k);
  const now = () => new Date().toISOString();
  const daysFrom = (n, hour = 10) => { const t = new Date(); t.setDate(t.getDate() + n); t.setHours(hour, 0, 0, 0); return t.toISOString(); };
  const fmtDate = (iso) => (iso ? new Date(iso).toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' }) : '—');
  const fmtDateTime = (iso) => (iso ? new Date(iso).toLocaleString(undefined, { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—');
  const fmtSize = (b) => (!b ? '—' : b >= 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);
  const initials = (n) => String(n || '?').trim().split(/\s+/).map((p) => p[0]).slice(0, 2).join('').toUpperCase();
  const daysUntil = (iso) => { const a = new Date(); a.setHours(0, 0, 0, 0); const b = new Date(iso); b.setHours(0, 0, 0, 0); return Math.round((b - a) / 86400000); };
  const dueLabel = (iso) => {
    const n = daysUntil(iso);
    if (n < 0) return `${Math.abs(n)} day${Math.abs(n) > 1 ? 's' : ''} overdue`;
    if (n === 0) return 'Due today';
    if (n === 1) return 'Due tomorrow';
    return `Due in ${n} days`;
  };
  function timeAgo(iso) {
    const s = Math.floor((Date.now() - new Date(iso)) / 1000);
    const units = [['year', 31536000], ['month', 2592000], ['day', 86400], ['hour', 3600], ['minute', 60]];
    for (const [u, sec] of units) { const v = Math.floor(s / sec); if (v >= 1) return `${v} ${u}${v > 1 ? 's' : ''} ago`; }
    return 'just now';
  }
  /** Returns the 11-character YouTube video id from any YouTube link, or null. */
  const youTubeId = (url) => {
    const m = String(url || '').match(/(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/);
    return m ? m[1] : null;
  };
  const fileExt = (name) => (String(name).split('.').pop() || '').toLowerCase();
  function fileKind(name) {
    const e = fileExt(name);
    if (e === 'pdf') return { cls: 'pdf', icon: 'file-earmark-pdf' };
    if (['ppt', 'pptx', 'key', 'odp'].includes(e)) return { cls: 'ppt', icon: 'file-earmark-slides' };
    if (['doc', 'docx', 'odt', 'rtf', 'txt'].includes(e)) return { cls: 'doc', icon: 'file-earmark-word' };
    return { cls: 'other', icon: 'file-earmark' };
  }

  /* Toast notifications (Bootstrap) */
  function toast(msg, type = 'primary') {
    let wrap = $('#toastWrap');
    if (!wrap) {
      wrap = d.createElement('div');
      wrap.id = 'toastWrap';
      wrap.className = 'toast-container position-fixed bottom-0 end-0 p-3';
      wrap.setAttribute('aria-live', 'polite');
      d.body.appendChild(wrap);
    }
    const icons = { success: 'check-circle-fill', danger: 'x-circle-fill', warning: 'exclamation-triangle-fill', primary: 'info-circle-fill' };
    const el = d.createElement('div');
    el.className = `toast align-items-center toast-${type}`;
    el.setAttribute('role', 'status');
    el.innerHTML = `<div class="d-flex"><div class="toast-body"><i class="bi bi-${icons[type] || icons.primary} me-2"></i>${esc(msg)}</div>
      <button type="button" class="btn-close me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button></div>`;
    wrap.appendChild(el);
    if (w.bootstrap) {
      const t = new w.bootstrap.Toast(el, { delay: 3200 });
      el.addEventListener('hidden.bs.toast', () => el.remove());
      t.show();
    } else setTimeout(() => el.remove(), 3200);
  }

  /* One-time message shown on the next page load */
  const flash = (msg, type = 'success') => sessionStorage.setItem(FLASH_KEY, JSON.stringify({ msg, type }));

  /* Files */
  const readAsDataURL = (file) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file); });
  function dataUrlToBlob(u) {
    const [head, body] = u.split(',');
    const mime = (head.match(/:(.*?);/) || [])[1] || 'application/octet-stream';
    const bin = atob(body);
    const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return new Blob([arr], { type: mime });
  }
  function fileBlob(m) {
    if (m.dataUrl) return dataUrlToBlob(m.dataUrl);
    return new Blob([`LMS Portal — Demo document\n\nFile: ${m.name}\nSize: ${fmtSize(m.size)}\n\nThis is a placeholder generated by the frontend demo.\nThe original file is not stored because it was larger than 1.5 MB\nor was part of the sample data. In a backend version the real file\nwould be downloaded from the server.`], { type: 'text/plain' });
  }
  function openFile(m) {
    const url = URL.createObjectURL(fileBlob(m));
    w.open(url, '_blank', 'noopener');
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
  function downloadFile(m) {
    const url = URL.createObjectURL(fileBlob(m));
    const a = d.createElement('a');
    a.href = url;
    a.download = m.dataUrl ? m.name : `${m.name.replace(/\.[^.]+$/, '')}-demo.txt`;
    d.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }
  function copyText(text) {
    const fallback = () => {
      const ta = d.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      d.body.appendChild(ta); ta.select();
      let ok = false; try { ok = d.execCommand('copy'); } catch (e) { ok = false; }
      ta.remove();
      return ok ? Promise.resolve() : Promise.reject(new Error('copy failed'));
    };
    if (navigator.clipboard && w.isSecureContext) return navigator.clipboard.writeText(text).catch(fallback);
    return fallback();
  }

  /* ---------------------------------------------------------
     2. Store — LocalStorage collections
     --------------------------------------------------------- */
  const Store = {
    get(key, fallback = []) {
      try { const v = localStorage.getItem(PREFIX + key); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; }
    },
    set(key, val) {
      try { localStorage.setItem(PREFIX + key, JSON.stringify(val)); return true; } catch (e) {
        toast('Browser storage is full. Remove some files and try again.', 'danger');
        return false;
      }
    },
    all(c) { return this.get(c, []); },
    find(c, id) { return this.all(c).find((x) => x.id === id) || null; },
    where(c, fn) { return this.all(c).filter(fn); },
    insert(c, item) {
      const list = this.all(c);
      const rec = { id: item.id || uid(c.slice(0, 3)), ...item };
      list.push(rec);
      return this.set(c, list) ? rec : null;
    },
    update(c, id, patch) {
      const list = this.all(c);
      const i = list.findIndex((x) => x.id === id);
      if (i < 0) return null;
      list[i] = { ...list[i], ...patch };
      return this.set(c, list) ? list[i] : null;
    },
    remove(c, id) { this.set(c, this.all(c).filter((x) => x.id !== id)); },
    removeWhere(c, fn) { this.set(c, this.all(c).filter((x) => !fn(x))); },
  };

  function log(text) {
    const s = Auth.session();
    const list = Store.all('activity');
    list.unshift({ id: uid('act'), text, userId: s?.userId || null, at: now() });
    Store.set('activity', list.slice(0, 60));
  }

  /* ---------------------------------------------------------
     3. Auth — demo login, registration and role guard
     --------------------------------------------------------- */
  const HOME = { admin: 'admin-dashboard.html', teacher: 'teacher-dashboard.html', student: 'student-dashboard.html' };

  const Auth = {
    session() { try { return JSON.parse(sessionStorage.getItem(SESSION_KEY)); } catch (e) { return null; } },
    user() { const s = this.session(); return s ? Store.find('users', s.userId) : null; },
    home: (role) => HOME[role] || 'login.html',

    login(email, password, role) {
      const mail = String(email).trim().toLowerCase();
      const u = Store.all('users').find((x) => x.email.toLowerCase() === mail);
      if (!u || u.password !== password) return { ok: false, msg: 'Invalid email or password. Please try again.' };
      if (u.role !== role) return { ok: false, msg: `This account is registered as ${cap(u.role)}. Please select the correct role.` };
      if (u.active === false) return { ok: false, msg: 'This account has been deactivated. Please contact the administrator.' };
      sessionStorage.setItem(SESSION_KEY, JSON.stringify({ userId: u.id, role: u.role, at: Date.now() }));
      Store.update('users', u.id, { lastLogin: now() });
      log(`${u.name} signed in as ${u.role}`);
      return { ok: true, user: u };
    },

    register({ name, email, password, role }) {
      if (!['teacher', 'student'].includes(role)) return { ok: false, msg: 'Only Teacher and Student accounts can be registered.' };
      const mail = String(email).trim().toLowerCase();
      if (Store.all('users').some((x) => x.email.toLowerCase() === mail)) return { ok: false, msg: 'An account with this email already exists.' };
      const u = Store.insert('users', { id: uid('u'), name: String(name).trim(), email: mail, password, role, active: true, createdAt: now() });
      if (!u) return { ok: false, msg: 'Could not save the account.' };
      log(`New ${role} registered: ${u.name}`);
      return { ok: true, user: u };
    },

    logout() {
      const u = this.user();
      if (u) log(`${u.name} signed out`);
      sessionStorage.removeItem(SESSION_KEY);
      flash('You have been signed out.', 'primary');
      w.location.href = 'login.html';
    },

    /** Redirects away when the user is not signed in or lacks the role. */
    require(roles) {
      const u = this.user();
      if (!u || u.active === false) {
        sessionStorage.removeItem(SESSION_KEY);
        const here = w.location.pathname.split('/').pop() + w.location.search;
        w.location.replace(`login.html?next=${encodeURIComponent(here)}`);
        return null;
      }
      if (roles && !roles.includes(u.role)) {
        flash('You do not have access to that page.', 'warning');
        w.location.replace(this.home(u.role));
        return null;
      }
      return u;
    },
  };

  /* ---------------------------------------------------------
     4. Data — shared domain helpers
     --------------------------------------------------------- */
  const Data = {
    user: (id) => Store.find('users', id),
    course: (id) => Store.find('courses', id),
    teacherName: (id) => Store.find('users', id)?.name || 'Unassigned',
    enrollment: (sid, cid) => Store.all('enrollments').find((e) => e.studentId === sid && e.courseId === cid) || null,
    studentCount: (cid) => Store.where('enrollments', (e) => e.courseId === cid).length,

    progress(enr) {
      if (!enr) return 0;
      const c = Store.find('courses', enr.courseId);
      const lessons = c?.lessons || [];
      if (!lessons.length) return 0;
      const done = (enr.completedLessons || []).filter((id) => lessons.some((l) => l.id === id)).length;
      return Math.round((done / lessons.length) * 100);
    },
    rating(cid) {
      const f = Store.where('feedback', (x) => x.courseId === cid);
      return f.length ? f.reduce((s, x) => s + Number(x.rating), 0) / f.length : 0;
    },
    /** Courses relevant to a user: all (admin), own (teacher) or enrolled (student). */
    coursesFor(u) {
      const all = Store.all('courses');
      if (!u || u.role === 'admin') return all;
      if (u.role === 'teacher') return all.filter((c) => c.teacherId === u.id);
      const ids = Store.where('enrollments', (e) => e.studentId === u.id).map((e) => e.courseId);
      return all.filter((c) => ids.includes(c.id));
    },
    enroll(sid, cid) {
      if (this.enrollment(sid, cid)) return false;
      Store.insert('enrollments', { id: uid('enr'), studentId: sid, courseId: cid, enrolledAt: now(), completedLessons: [], completed: false });
      log(`${this.user(sid)?.name} enrolled in "${this.course(cid)?.title}"`);
      return true;
    },
    completeLesson(sid, cid, lid) {
      const e = this.enrollment(sid, cid);
      const c = this.course(cid);
      if (!e || !c) return null;
      const set = new Set(e.completedLessons || []);
      set.add(lid);
      const valid = [...set].filter((id) => c.lessons.some((l) => l.id === id));
      const completed = c.lessons.length > 0 && valid.length >= c.lessons.length;
      const justCompleted = completed && !e.completed;
      Store.update('enrollments', e.id, { completedLessons: valid, completed, completedAt: justCompleted ? now() : e.completedAt || null, lastLessonId: lid, lastActive: now() });
      if (justCompleted) log(`${this.user(sid)?.name} completed "${c.title}"`);
      return { progress: Math.round((valid.length / c.lessons.length) * 100), justCompleted };
    },
    favourites: (userId) => (Store.get('favourites', {})[userId] || []),
    toggleFav(userId, cid) {
      const map = Store.get('favourites', {});
      const list = new Set(map[userId] || []);
      const on = !list.has(cid);
      on ? list.add(cid) : list.delete(cid);
      map[userId] = [...list];
      Store.set('favourites', map);
      return on;
    },
    recent: (userId) => (Store.get('recent', {})[userId] || []),
    addRecent(userId, cid) {
      const map = Store.get('recent', {});
      map[userId] = [cid, ...(map[userId] || []).filter((x) => x !== cid)].slice(0, 6);
      Store.set('recent', map);
    },
    /** Removes a course and everything that depends on it. */
    deleteCourse(cid) {
      const quizIds = Store.where('quizzes', (q) => q.courseId === cid).map((q) => q.id);
      const asgIds = Store.where('assignments', (a) => a.courseId === cid).map((a) => a.id);
      Store.remove('courses', cid);
      Store.removeWhere('enrollments', (e) => e.courseId === cid);
      Store.removeWhere('quizzes', (q) => q.courseId === cid);
      Store.removeWhere('results', (r) => quizIds.includes(r.quizId));
      Store.removeWhere('assignments', (a) => a.courseId === cid);
      Store.removeWhere('submissions', (s) => asgIds.includes(s.assignmentId));
      Store.removeWhere('feedback', (f) => f.courseId === cid);
    },
  };

  /* ---------------------------------------------------------
     5. Seed — demonstration data (runs once per browser)
     --------------------------------------------------------- */
  function seed(force = false) {
    if (!force && localStorage.getItem(PREFIX + 'seed') === SEED_VERSION) return;

    const users = [
      { id: 'u_admin', name: 'Portal Admin', email: 'admin@lms.com', password: 'admin123', role: 'admin', active: true, createdAt: daysFrom(-200) },
      { id: 'u_t1', name: 'Priya Sharma', email: 'teacher@lms.com', password: 'teacher123', role: 'teacher', active: true, createdAt: daysFrom(-170), bio: 'Senior front-end engineer and instructor.' },
      { id: 'u_t2', name: 'Rahul Verma', email: 'rahul@lms.com', password: 'teacher123', role: 'teacher', active: true, createdAt: daysFrom(-140), bio: 'Data scientist and cloud architect.' },
      { id: 'u_s1', name: 'Ananya Reddy', email: 'student@lms.com', password: 'student123', role: 'student', active: true, createdAt: daysFrom(-120) },
      { id: 'u_s2', name: 'Karthik Rao', email: 'karthik@lms.com', password: 'student123', role: 'student', active: true, createdAt: daysFrom(-95) },
      { id: 'u_s3', name: 'Sneha Patel', email: 'sneha@lms.com', password: 'student123', role: 'student', active: true, createdAt: daysFrom(-60) },
      { id: 'u_s4', name: 'Arjun Nair', email: 'arjun@lms.com', password: 'student123', role: 'student', active: true, createdAt: daysFrom(-30) },
      { id: 'u_s5', name: 'Meera Iyer', email: 'meera@lms.com', password: 'student123', role: 'student', active: true, createdAt: daysFrom(-8) },
    ];

    // Real, free tutorial videos from YouTube (title, YouTube video id, channel)
    const YT = (id) => `https://www.youtube.com/watch?v=${id}`;
    const L = (cid, list) => list.map(([title, id, channel], i) => ({ id: `${cid}_l${i + 1}`, title, duration: channel, videoUrl: YT(id), source: 'YouTube' }));
    const M = (cid, files) => files.map(([name, size], i) => ({ id: `${cid}_m${i + 1}`, name, size, uploadedAt: daysFrom(-20 + i) }));

    const courses = [
      {
        id: 'c1', title: 'Modern Web Development with HTML & CSS', category: 'Web Development', level: 'Beginner', duration: '8 hours',
        teacherId: 'u_t1', icon: 'code-slash', color: ['#3B82F6', '#8B5CF6'], createdAt: daysFrom(-150),
        description: 'Build beautiful, accessible websites from scratch. Learn semantic HTML5, modern CSS, the box model, Flexbox and Grid, and best practices used by professional front-end developers.',
        lessons: L('c1', [
          ['HTML Crash Course for Beginners', 'qz0aGYrrlhU', 'Programming with Mosh'],
          ['CSS Crash Course for Absolute Beginners', 'yfoY53QXEnI', 'Traversy Media'],
          ['Flexbox Crash Course', '3YW65K6LcIA', 'Traversy Media'],
          ['CSS Grid Layout Crash Course', 'jV8B24rSN5o', 'Traversy Media'],
        ]),
        materials: M('c1', [['HTML5-Cheat-Sheet.pdf', 245760], ['CSS-Box-Model-Slides.pptx', 1258291]]),
      },
      {
        id: 'c2', title: 'JavaScript Essentials', category: 'Programming', level: 'Beginner', duration: '10 hours',
        teacherId: 'u_t1', icon: 'braces', color: ['#F59E0B', '#EF4444'], createdAt: daysFrom(-130),
        description: 'Master the language of the web. Variables, functions, arrays, objects, DOM manipulation, events and browser storage — everything you need to make web pages interactive.',
        lessons: L('c2', [
          ['JavaScript Basics for Beginners', 'W6NZfCO5SIk', 'Programming with Mosh'],
          ['JavaScript Crash Course', 'hdI2bqOjy3c', 'Traversy Media'],
          ['Modern JavaScript (ES6) in 1 Hour', 'NCwa_xi0Uuc', 'Programming with Mosh'],
          ['DOM Manipulation – Full Course', '5fb2aPlgoys', 'freeCodeCamp.org'],
        ]),
        materials: M('c2', [['JavaScript-Notes.pdf', 512000], ['DOM-Exercises.docx', 87040]]),
      },
      {
        id: 'c3', title: 'Python for Data Science', category: 'Data Science', level: 'Intermediate', duration: '12 hours',
        teacherId: 'u_t2', icon: 'bar-chart-line', color: ['#22C55E', '#0EA5E9'], createdAt: daysFrom(-110),
        description: 'Analyse and visualise real-world data with Python. Covers NumPy arrays, data wrangling with Pandas and clear visual storytelling using Matplotlib.',
        lessons: L('c3', [
          ['Python Full Course for Beginners', '_uQrJ0TkZlc', 'Programming with Mosh'],
          ['NumPy Tutorial for Beginners', 'QUT1VHiLmmI', 'freeCodeCamp.org'],
          ['Complete Pandas Data Science Tutorial', 'vmEHCJofslg', 'Keith Galli'],
          ['Matplotlib: Creating Your First Plots', 'UO98lJQ3QGI', 'Corey Schafer'],
        ]),
        materials: M('c3', [['Pandas-Quick-Reference.pdf', 389120]]),
      },
      {
        id: 'c4', title: 'UI/UX Design Principles', category: 'Design', level: 'Beginner', duration: '6 hours',
        teacherId: 'u_t2', icon: 'palette', color: ['#EC4899', '#8B5CF6'], createdAt: daysFrom(-90),
        description: 'Learn how great digital products are designed. Explore user research, wireframing, visual hierarchy, colour, typography and usability testing.',
        lessons: L('c4', [
          ['Get Started with Figma UI Design', 'FTFaQWZBqQ8', 'AJ&Smart'],
          ['UI/UX Design: Wireframe, Mockup & Design', 'c9Wg6Cb_YlU', 'freeCodeCamp.org'],
          ['Figma Tutorial for UI Design', 'jwCmIBJ8Jtc', 'freeCodeCamp.org'],
        ]),
        materials: M('c4', [['Design-Checklist.pdf', 156672]]),
      },
      {
        id: 'c5', title: 'Bootstrap 5 Responsive Layouts', category: 'Web Development', level: 'Intermediate', duration: '5 hours',
        teacherId: 'u_t1', icon: 'grid-1x2', color: ['#06B6D4', '#3B82F6'], createdAt: daysFrom(-45),
        description: 'Create mobile-first, responsive interfaces quickly with Bootstrap 5 — the grid system, utilities, components and customisation.',
        lessons: L('c5', [
          ['Bootstrap 5 Crash Course – Build & Deploy', '4sosXZsdy-s', 'Traversy Media'],
          ['Bootstrap Framework – Full Course', '-qfEOE4vtxE', 'freeCodeCamp.org'],
        ]),
        materials: M('c5', [['Bootstrap-Grid-Guide.pdf', 204800]]),
      },
      {
        id: 'c6', title: 'Cloud Computing Fundamentals', category: 'Cloud Computing', level: 'Beginner', duration: '7 hours',
        teacherId: 'u_t2', icon: 'cloud', color: ['#14B8A6', '#22C55E'], createdAt: daysFrom(-20),
        description: 'Understand how the cloud works: service models (IaaS, PaaS, SaaS), deployment models, virtualisation, storage, security and cost management.',
        lessons: L('c6', [
          ['Cloud Computing in 6 Minutes', 'M988_fsOSWo', 'Simplilearn'],
          ['IaaS, PaaS & SaaS Explained', '36zducUX16w', 'Ecourse Review'],
          ['What is AWS?', 'a9__D53WsUs', 'Amazon Web Services'],
          ['AWS Cloud Practitioner – Full Course', 'SOTamWNgDKc', 'freeCodeCamp.org'],
        ]),
        materials: M('c6', [['Cloud-Service-Models.pptx', 942080]]),
      },
    ];

    const Q = (q, options, answer) => ({ q, options, answer });
    const quizzes = [
      {
        id: 'q1', type: 'quiz', courseId: 'c1', title: 'HTML & CSS Basics Quiz', createdBy: 'u_t1', createdAt: daysFrom(-40), passMark: 60,
        questions: [
          Q('What does HTML stand for?', ['Hyper Text Markup Language', 'High Tech Modern Language', 'Hyperlink and Text Management Language', 'Home Tool Markup Language'], 0),
          Q('Which CSS property changes the text colour?', ['font-color', 'text-color', 'color', 'foreground'], 2),
          Q('Which HTML element is used for the largest heading?', ['<head>', '<h6>', '<heading>', '<h1>'], 3),
          Q('Which CSS layout module is one-dimensional?', ['Grid', 'Flexbox', 'Float', 'Table'], 1),
          Q('Which attribute provides alternative text for an image?', ['title', 'alt', 'src', 'longdesc'], 1),
        ],
      },
      {
        id: 'q2', type: 'quiz', courseId: 'c2', title: 'JavaScript Fundamentals Quiz', createdBy: 'u_t1', createdAt: daysFrom(-30), passMark: 60,
        questions: [
          Q('Which keyword declares a block-scoped variable?', ['var', 'let', 'define', 'static'], 1),
          Q('What does typeof null return?', ['"null"', '"undefined"', '"object"', '"number"'], 2),
          Q('Which method adds an item to the end of an array?', ['push()', 'pop()', 'shift()', 'slice()'], 0),
          Q('What does the === operator compare?', ['Value only', 'Type only', 'Value and type', 'Memory reference only'], 2),
          Q('Which browser storage keeps data with no expiry date?', ['sessionStorage', 'localStorage', 'Session cookies', 'History API'], 1),
        ],
      },
      {
        id: 'q3', type: 'quiz', courseId: 'c4', title: 'UX Foundations Check', createdBy: 'u_t2', createdAt: daysFrom(-15), passMark: 60,
        questions: [
          Q('A low-fidelity layout sketch is called a…', ['Mockup', 'Wireframe', 'Style guide', 'Persona'], 1),
          Q('Which principle guides the user’s eye to what matters most?', ['Visual hierarchy', 'Skeuomorphism', 'Minification', 'Caching'], 0),
          Q('Usability testing is mainly used to…', ['Write code faster', 'Observe real users completing tasks', 'Choose a logo', 'Increase server speed'], 1),
        ],
      },
      {
        id: 'e1', type: 'exam', courseId: 'c1', title: 'Web Development Mid-Term Exam', createdBy: 'u_t1', createdAt: daysFrom(-10), passMark: 50, duration: 10, scheduledAt: daysFrom(5, 11),
        questions: [
          Q('Which tag links an external CSS file?', ['<style>', '<css>', '<link>', '<script>'], 2),
          Q('What is the default value of the CSS position property?', ['relative', 'static', 'absolute', 'fixed'], 1),
          Q('Which unit is relative to the root font size?', ['em', 'px', 'rem', 'vh'], 2),
          Q('Which HTML5 element represents a block of navigation links?', ['<nav>', '<navigate>', '<menu>', '<links>'], 0),
          Q('Media queries are primarily used for…', ['Animations', 'Responsive design', 'SEO', 'Form validation'], 1),
          Q('Which declaration creates a flex container?', ['display: flex', 'flex: 1', 'position: flex', 'float: flex'], 0),
        ],
      },
      {
        id: 'e2', type: 'exam', courseId: 'c3', title: 'Python Data Science Final Exam', createdBy: 'u_t2', createdAt: daysFrom(-5), passMark: 50, duration: 8, scheduledAt: daysFrom(9, 14),
        questions: [
          Q('Which library provides the DataFrame structure?', ['NumPy', 'Pandas', 'Matplotlib', 'Requests'], 1),
          Q('What is the output of len([1, 2, 3])?', ['2', '3', '4', 'Error'], 1),
          Q('Which keyword defines a function in Python?', ['func', 'def', 'function', 'fn'], 1),
          Q('Which of these types is immutable?', ['list', 'dict', 'tuple', 'set'], 2),
          Q('Matplotlib is mainly used for…', ['Web servers', 'Data visualisation', 'Databases', 'Unit testing'], 1),
        ],
      },
    ];

    const assignments = [
      { id: 'a1', courseId: 'c1', title: 'Build a Personal Portfolio Page', description: 'Create a single-page portfolio using semantic HTML5 and CSS Flexbox. Include a header, about section, projects grid and contact form.', dueDate: daysFrom(3, 23), maxMarks: 100, createdBy: 'u_t1', createdAt: daysFrom(-7) },
      { id: 'a2', courseId: 'c2', title: 'To-Do List with LocalStorage', description: 'Build a to-do app that can add, complete and delete tasks. Persist tasks in localStorage so they survive a page refresh.', dueDate: daysFrom(7, 23), maxMarks: 100, createdBy: 'u_t1', createdAt: daysFrom(-5) },
      { id: 'a3', courseId: 'c3', title: 'Exploratory Data Analysis Report', description: 'Pick any public dataset, clean it with Pandas and present three insights with Matplotlib charts.', dueDate: daysFrom(12, 23), maxMarks: 50, createdBy: 'u_t2', createdAt: daysFrom(-3) },
      { id: 'a4', courseId: 'c1', title: 'CSS Box Model Worksheet', description: 'Answer the worksheet questions on margin, border, padding and box-sizing. Upload a PDF of your answers.', dueDate: daysFrom(-2, 23), maxMarks: 20, createdBy: 'u_t1', createdAt: daysFrom(-14) },
      { id: 'a5', courseId: 'c4', title: 'Wireframe a Mobile App', description: 'Design low-fidelity wireframes for a 3-screen food ordering app. Export as PDF or image.', dueDate: daysFrom(16, 23), maxMarks: 40, createdBy: 'u_t2', createdAt: daysFrom(-1) },
    ];

    const E = (id, sid, cid, done, enrolledDaysAgo, completed = false) => ({
      id, studentId: sid, courseId: cid, enrolledAt: daysFrom(-enrolledDaysAgo), completedLessons: done.map((n) => `${cid}_l${n}`),
      completed, completedAt: completed ? daysFrom(-3) : null, lastActive: daysFrom(-1),
    });
    const enrollments = [
      E('en1', 'u_s1', 'c1', [1, 2], 40), E('en2', 'u_s1', 'c2', [1, 2, 3, 4], 35, true), E('en3', 'u_s1', 'c4', [], 6),
      E('en4', 'u_s2', 'c1', [1, 2, 3], 30), E('en5', 'u_s2', 'c3', [1], 20), E('en6', 'u_s3', 'c2', [1, 2], 25),
      E('en7', 'u_s3', 'c4', [1, 2, 3], 18, true), E('en8', 'u_s4', 'c1', [1], 12), E('en9', 'u_s4', 'c5', [1], 10),
      E('en10', 'u_s5', 'c6', [1], 5), E('en11', 'u_s2', 'c2', [1, 2, 3], 22), E('en12', 'u_s5', 'c1', [], 4),
    ];

    const R = (id, quizId, sid, score, total, daysAgo, timeTaken = 180) => ({ id, quizId, studentId: sid, score, total, percent: Math.round((score / total) * 100), takenAt: daysFrom(-daysAgo, 15), timeTaken, answers: [] });
    const results = [
      R('r1', 'q1', 'u_s1', 4, 5, 10), R('r2', 'q1', 'u_s2', 3, 5, 9), R('r3', 'q2', 'u_s1', 5, 5, 6), R('r4', 'q2', 'u_s3', 3, 5, 5),
      R('r5', 'q1', 'u_s4', 2, 5, 4), R('r6', 'q3', 'u_s3', 3, 3, 3), R('r7', 'q2', 'u_s2', 4, 5, 2), R('r8', 'q1', 'u_s5', 4, 5, 1),
    ];

    const submissions = [
      { id: 's1', assignmentId: 'a4', studentId: 'u_s2', fileName: 'box-model-answers.pdf', fileSize: 182000, note: 'Completed all questions.', submittedAt: daysFrom(-4), grade: 18, remarks: 'Excellent work — clear explanations.' },
      { id: 's2', assignmentId: 'a4', studentId: 'u_s1', fileName: 'worksheet-ananya.pdf', fileSize: 240000, note: '', submittedAt: daysFrom(-3), grade: null, remarks: '' },
      { id: 's3', assignmentId: 'a1', studentId: 'u_s2', fileName: 'portfolio.zip', fileSize: 980000, note: 'Live demo link in README.', submittedAt: daysFrom(-1), grade: null, remarks: '' },
    ];

    const feedback = [
      { id: 'f1', courseId: 'c2', studentId: 'u_s1', rating: 5, comment: 'Brilliant course! The DOM lessons finally made JavaScript click for me.', createdAt: daysFrom(-3) },
      { id: 'f2', courseId: 'c4', studentId: 'u_s3', rating: 4, comment: 'Very practical and easy to follow. Would love more case studies.', createdAt: daysFrom(-2) },
      { id: 'f3', courseId: 'c1', studentId: 'u_s2', rating: 5, comment: 'Clear explanations and great pacing. Flexbox vs Grid lesson is gold.', createdAt: daysFrom(-6) },
      { id: 'f4', courseId: 'c1', studentId: 'u_s4', rating: 4, comment: 'Good intro course for beginners.', createdAt: daysFrom(-1) },
    ];

    const activity = [
      { id: 'act1', text: 'Meera Iyer registered as a student', at: daysFrom(-8, 9) },
      { id: 'act2', text: 'Rahul Verma created the course "Cloud Computing Fundamentals"', at: daysFrom(-20, 11) },
      { id: 'act3', text: 'Sneha Patel completed "UI/UX Design Principles"', at: daysFrom(-3, 16) },
      { id: 'act4', text: 'Ananya Reddy completed "JavaScript Essentials"', at: daysFrom(-3, 12) },
      { id: 'act5', text: 'Karthik Rao submitted "Build a Personal Portfolio Page"', at: daysFrom(-1, 18) },
    ].sort((a, b) => new Date(b.at) - new Date(a.at));

    const data = { users, courses, quizzes, assignments, enrollments, results, submissions, feedback, activity, favourites: { u_s1: ['c3', 'c5'] }, recent: { u_s1: ['c3', 'c1'] } };
    Object.entries(data).forEach(([k, v]) => Store.set(k, v));
    localStorage.setItem(PREFIX + 'seed', SEED_VERSION);
  }

  function resetDemo() {
    Object.keys(localStorage).filter((k) => k.startsWith(PREFIX) && !['lms_theme', 'lms_lang'].includes(k)).forEach((k) => localStorage.removeItem(k));
    seed(true);
  }

  /* ---------------------------------------------------------
     6. Public page modules: login & register
     --------------------------------------------------------- */
  const pages = {};
  const page = (name, fn) => { pages[name] = fn; };

  page('login', () => {
    const form = $('#loginForm');
    const err = $('#loginError');
    const current = Auth.user();
    if (current) {
      const box = $('#alreadyIn');
      box.classList.remove('d-none');
      box.querySelector('a').href = Auth.home(current.role);
      box.querySelector('strong').textContent = current.name;
    }
    if (param('email')) form.email.value = param('email');
    const role = param('role');
    if (role && form.querySelector(`input[name=role][value="${role}"]`)) form.querySelector(`input[name=role][value="${role}"]`).checked = true;

    $$('[data-demo]').forEach((b) => b.addEventListener('click', () => {
      const [r, email, pw] = b.dataset.demo.split('|');
      form.querySelector(`input[name=role][value="${r}"]`).checked = true;
      form.email.value = email;
      form.password.value = pw;
      form.classList.remove('was-validated');
      err.classList.add('d-none');
    }));
    $('#togglePw')?.addEventListener('click', (e) => {
      const show = form.password.type === 'password';
      form.password.type = show ? 'text' : 'password';
      e.currentTarget.innerHTML = `<i class="bi bi-eye${show ? '-slash' : ''}"></i>`;
      e.currentTarget.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      err.classList.add('d-none');
      if (!form.checkValidity()) { form.classList.add('was-validated'); return; }
      const res = Auth.login(form.email.value, form.password.value, form.role.value);
      if (!res.ok) { err.textContent = res.msg; err.classList.remove('d-none'); return; }
      flash(`Welcome back, ${res.user.name.split(' ')[0]}!`, 'success');
      const next = param('next');
      w.location.href = next && /^[\w-]+\.html(\?[\w=&%-]*)?$/.test(next) ? next : Auth.home(res.user.role);
    });
  });

  page('register', () => {
    const form = $('#registerForm');
    const err = $('#registerError');
    const meter = $('#pwMeter span');
    const hint = $('#pwHint');
    const role = param('role');
    if (role && form.querySelector(`input[name=role][value="${role}"]`)) form.querySelector(`input[name=role][value="${role}"]`).checked = true;

    const score = (pw) => [/.{8,}/, /[A-Z]/, /[a-z]/, /\d/, /[^A-Za-z0-9]/].reduce((s, r) => s + (r.test(pw) ? 1 : 0), 0);
    form.password.addEventListener('input', () => {
      const s = form.password.value ? score(form.password.value) : 0;
      const levels = [['0%', 'transparent', ''], ['20%', '#EF4444', 'Very weak'], ['40%', '#F97316', 'Weak'], ['60%', '#F59E0B', 'Fair'], ['80%', '#22C55E', 'Strong'], ['100%', '#16A34A', 'Very strong']];
      const [wd, col, label] = levels[s];
      meter.style.width = wd; meter.style.background = col;
      hint.textContent = label ? `Password strength: ${label}` : 'Use 8+ characters with letters, numbers and symbols.';
    });
    form.addEventListener('input', () => {
      form.confirm.setCustomValidity(form.confirm.value && form.confirm.value !== form.password.value ? 'Passwords do not match' : '');
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      err.classList.add('d-none');
      form.confirm.setCustomValidity(form.confirm.value !== form.password.value ? 'Passwords do not match' : '');
      if (!form.checkValidity()) { form.classList.add('was-validated'); return; }
      const res = Auth.register({ name: form.name.value, email: form.email.value, password: form.password.value, role: form.role.value });
      if (!res.ok) { err.textContent = res.msg; err.classList.remove('d-none'); return; }
      flash('Registration successful! Please sign in with your new account.', 'success');
      w.location.href = `login.html?email=${encodeURIComponent(res.user.email)}&role=${res.user.role}`;
    });
  });

  /* ---------------------------------------------------------
     7. Public API & boot sequence
     --------------------------------------------------------- */
  const LMS = {
    Store, Auth, Data, page, pages, log, seed, resetDemo, flash, toast,
    $, $$, uid, esc, cap, param, now, daysFrom, daysUntil, dueLabel, fmtDate, fmtDateTime, fmtSize, timeAgo, initials,
    fileExt, fileKind, youTubeId, readAsDataURL, openFile, downloadFile, copyText,
    SAMPLE_VIDEO, MAX_INLINE_FILE,
    t: (k, fb) => fb || k, // replaced by language.js
    user: null,
  };
  w.LMS = LMS;

  d.addEventListener('DOMContentLoaded', () => {
    seed();
    const body = d.body;
    let user = null;
    if (body.dataset.roles) {
      user = Auth.require(body.dataset.roles.split(','));
      if (!user) return;
    } else {
      user = Auth.user();
    }
    LMS.user = user;

    if (body.dataset.roles && typeof LMS.layout === 'function') LMS.layout(user);
    const fn = pages[body.dataset.page];
    if (fn) {
      try { fn(user); } catch (e) { console.error(e); toast('Something went wrong while loading this page.', 'danger'); }
    }
    if (LMS.i18n) LMS.i18n.apply();
    if (w.LMSTheme) w.LMSTheme.bind();
    d.addEventListener('click', (e) => {
      const out = e.target.closest('[data-logout]');
      if (out) { e.preventDefault(); Auth.logout(); }
    });
    body.classList.add('is-ready');

    const f = sessionStorage.getItem(FLASH_KEY);
    if (f) { sessionStorage.removeItem(FLASH_KEY); try { const { msg, type } = JSON.parse(f); toast(msg, type); } catch (e) { /* ignore */ } }
  });
})(window, document);
