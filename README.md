# 🎓 LMS Portal — Learning Management System

A complete, responsive **Learning Management System** built with **HTML5, CSS3, JavaScript and Bootstrap 5**. It needs no backend.
One website serves three roles (**Admin, Teacher and Student**), each with its own dashboard and features. All data lives in the browser through **LocalStorage**, and the demo login session uses **SessionStorage**.

> ⚠️ **Frontend-only demo.** Accounts, login and files are simulated in the browser. This is not secure authentication. See [Limitations](#-limitations).

---

## 🚀 Quick start

1. Download or clone the repository.
   ```bash
   git clone https://github.com/<your-username>/LMS-Portal.git
   cd LMS-Portal
   ```
2. Open `index.html` in Google Chrome. For the best results, use the **Live Server** extension in VS Code (right-click `index.html` → *Open with Live Server*).
3. Sign in with a demo account:

| Role | Email | Password |
|------|-------|----------|
| Admin | `admin@lms.com` | `admin123` |
| Teacher | `teacher@lms.com` | `teacher123` |
| Student | `student@lms.com` | `student123` |

More sample users: `rahul@lms.com` (teacher), and `karthik@`, `sneha@`, `arjun@`, `meera@lms.com` (students). Teachers use the password `teacher123` and students use `student123`.

> An internet connection is needed for the Bootstrap, Bootstrap Icons, Google Fonts and Chart.js CDNs, and for the YouTube lesson videos.
>
> **Run the site through a local server** (Live Server, `python -m http.server` or `npx live-server`). YouTube refuses to play embedded videos on pages opened straight from the file system (`file:///…`).

### 🎬 Real course videos

The sample courses use free tutorials published on YouTube by Programming with Mosh, Traversy Media, freeCodeCamp.org, Keith Galli, Corey Schafer, AJ&Smart, Simplilearn, Amazon Web Services and others. They play inside the lesson player through YouTube's privacy-enhanced embed (`youtube-nocookie.com`), and each lesson links to the original video. All rights to the videos stay with their creators.

To add your own video, paste any YouTube link (`youtube.com/watch?v=…`, `youtu.be/…` or `/shorts/…`) or a direct `.mp4`/`.webm` URL into a lesson in **Add Course**.

---

## ✨ Features (all 23 implemented)

| # | Feature | Where |
|---|---------|-------|
| 1 | Role-based login (Admin / Teacher / Student) | `login.html`, `js/auth.js` |
| 2 | Teacher & Student registration with validation and a password-strength meter | `register.html` |
| 3 | Course management: create, edit, delete (Admin + Teacher) | `create-course.html`, `courses.html` |
| 4 | Course search by name | `courses.html` |
| 5 | Course filters by category, plus sort options | `courses.html` |
| 6 | Course enrollment | `courses.html`, `course-details.html` |
| 7 | Video lessons with real YouTube tutorials, a playlist, mark-complete and local file preview | `video-lessons.html` |
| 8 | Study materials: upload, view, download (PDF / PPT / DOC) | `study-materials.html` |
| 9 | Interactive quizzes with instant scoring and answer review | `quiz.html` |
| 10 | Timed online exams with auto-submit and a single attempt | `exams.html` |
| 11 | Assignments: create, submit, grade, remarks | `assignments.html` |
| 12 | Progress tracking per course and lesson | dashboards, `reports.html` |
| 13 | Favourite courses | `courses.html` → *Favourites* tab |
| 14 | Role-specific dashboards with statistics | `*-dashboard.html` |
| 15 | Calendar of assignments and exams | `calendar.html` |
| 16 | Completion certificate preview and print / save as PDF | `certificates.html` |
| 17 | Student feedback with star ratings | `feedback.html` |
| 18 | Dark / light mode, remembered between visits | `js/theme.js` |
| 19 | Language switching: English, हिन्दी, తెలుగు | `js/language.js` |
| 20 | Responsive design for mobile, tablet and desktop | `css/responsive.css` |
| 21 | Reports with charts and CSV export | `reports.html` |
| 22 | User management: add, edit, activate / deactivate, delete | `manage-users.html` |
| 23 | Copy course details to the clipboard | course cards and detail page |

**Extras included:** course ratings and reviews, completion percentage, student leaderboard, recently viewed courses, course recommendations, notification panel, profile management, certificate printing, course-wise performance charts, activity log, and a "Reset demo data" action.

---

## 🧭 How to test each role

**Student** (`student@lms.com`)
1. **Courses** → search "Python" → enroll → favourite with ❤.
2. **Video Lessons** → play a lesson → *Mark as complete*. Complete every lesson to unlock a certificate.
3. **Quizzes** → take a quiz and review your answers. **Exams** → start a timed exam.
4. **Assignments** → submit a file. **Calendar** → see your deadlines.
5. **Certificates** → preview and print. **Feedback** → rate a course.

**Teacher** (`teacher@lms.com`)
1. **Add Course** → fill in the form, add lessons, pick an icon and colour, and watch the live preview.
2. **Study Materials** → drag and drop a PDF.
3. **Quizzes / Exams** → *Create* → add questions and mark the correct answers.
4. **Assignments** → create one → *Review* submissions → grade.
5. **Student Progress** → charts, progress table and results.

**Admin** (`admin@lms.com`)
1. **Dashboard** → statistics, enrollments, activity, platform health.
2. **Manage Users** → add, edit, deactivate or delete users, view enrollments, export CSV.
3. **Courses / Add Course** → manage any course and assign a teacher.
4. **Reports** → charts, progress and results, CSV export.

---

## 🗂️ Project structure

```
LMS-Portal/
├── index.html               Home page (hero, featured courses, features, roles)
├── login.html / register.html
├── admin-dashboard.html     teacher-dashboard.html   student-dashboard.html
├── courses.html             course-details.html      create-course.html
├── manage-users.html        reports.html
├── video-lessons.html       study-materials.html     assignments.html
├── quiz.html                exams.html               calendar.html
├── certificates.html        feedback.html
├── css/
│   ├── style.css            Design tokens, themes, layout, shared components
│   ├── admin.css            Tables, user management, report widgets
│   ├── teacher.css          Course / quiz builders, review UI
│   ├── student.css          Player, quiz player, calendar, certificate
│   └── responsive.css       Breakpoints and print rules
├── js/
│   ├── auth.js              Store (LocalStorage), Auth (SessionStorage), Data helpers, seed data, boot
│   ├── theme.js             Dark / light mode
│   ├── language.js          i18n dictionary and switching
│   ├── dashboard.js         App shell (sidebar, topbar, notifications) and UI widgets
│   ├── courses.js           Home, courses, course details, course builder
│   ├── admin.js             Admin dashboard, user management, reports
│   ├── teacher.js           Teacher dashboard
│   ├── student.js           Student dashboard, lessons, materials, certificates, feedback, calendar
│   ├── assignments.js       Assignments (all roles)
│   ├── quiz.js              Shared quiz / exam engine
│   └── exams.js             Exam mode (uses quiz.js)
├── assets/ (images, videos, documents, icons)
├── README.md
└── .gitignore
```

### Architecture

- **Multi-page app with shared modules.** Each page's `<body>` declares `data-page` and `data-roles`. `auth.js` boots every page in the same order: seed data → check the role (redirect if it is not allowed) → render the sidebar and topbar (`dashboard.js`) → run the page module → apply the language.
- **Data layer.** `LMS.Store` wraps LocalStorage collections: `users`, `courses`, `enrollments`, `quizzes`, `results`, `assignments`, `submissions`, `feedback`, `activity`, `favourites` and `recent`. All keys use the `lms_` prefix.
- **Security hygiene.** All user-generated text is HTML-escaped before rendering, which prevents XSS inside the demo.
- **Accessibility.** The site uses semantic landmarks, labelled controls, keyboard-friendly pickers, visible focus rings, a skip link, ARIA live regions and reduced-motion support.

---

## 🧪 Testing checklist

| Test | Steps | Expected |
|------|-------|----------|
| Login | Use a wrong password, or the right account with the wrong role | An error message appears |
| Registration | Leave fields empty, enter mismatched passwords, or reuse an existing email | Validation messages appear |
| Role guard | Open `manage-users.html` as a student | Redirected to the student dashboard |
| Courses | Create, edit, search, filter and delete | The list updates instantly |
| Enrollment | Enroll as a student | The course shows in *My learning* and its lessons unlock |
| Quiz | Answer and submit | The score and review are correct |
| Exam | Let the timer run out, then refresh | It auto-submits, and a second attempt is blocked |
| Assignment | Submit as a student, then grade as a teacher | The status changes to *Graded* |
| Theme / language | Toggle, then reload | The choice is kept |
| Responsive | DevTools → 375 px / 768 px / 1440 px | The layout adapts and the sidebar becomes a drawer |

To reset everything, sign in as **Admin → Dashboard → Reset demo data**, or clear the site's LocalStorage.

---

## ⚠️ Limitations

- Login is a client-side demo. Passwords are stored in plain text in LocalStorage.
- Data stays in one browser on one device and does not sync between users.
- Files are not uploaded to a server. Documents of 1.5 MB or less are kept in LocalStorage. Larger files and local videos keep only their names, so a sample video or placeholder document is used instead.
- Reports use the demo data in the browser.

A future backend version (for example REST API + database + real authentication) could remove these limitations.

---

## 🛠️ Tech stack

HTML5 · CSS3 (custom properties, Grid, Flexbox) · JavaScript (ES6+) · Bootstrap 5.3 · Bootstrap Icons · Chart.js · LocalStorage · SessionStorage · Git & GitHub

## 📄 License

Released for learning and portfolio use.
