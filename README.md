# 🎓 Learning Management System (LMS Portal) – Frontend Project

A professional, fully responsive **Learning Management System** developed using **HTML5, CSS3, JavaScript and Bootstrap 5**.
One website brings **Admin, Teacher and Student** modules together. Each role gets its own login, dashboard and features: course management, video lessons, study materials, quizzes, timed exams, assignments, progress tracking and completion certificates.
It is designed as a **placement-level frontend demonstration** of role-based application design, DOM manipulation and browser storage.

🌐 **Live Demo:** [https://deswanth.github.io/LMS-Portal/](https://deswanth.github.io/LMS-Portal/)

---

## 🔑 Demo Login Credentials

| Role | Email | Password |
|------|-------|----------|
| 🛡️ Admin | `admin@lms.com` | `admin123` |
| 👩‍🏫 Teacher | `teacher@lms.com` | `teacher123` |
| 🎓 Student | `student@lms.com` | `student123` |

> 💡 The login page also has one-click buttons that fill in these credentials.

---

## 🚀 Live Features

### 🛡️ Admin Module
✔ Secure demo admin login (predefined account)
✔ Admin dashboard with live statistics
✔ Manage students and teachers (add, edit, activate / deactivate, delete)
✔ Add, edit and delete courses, and assign teachers
✔ Monitor course enrollments and student progress
✔ Reports and charts (Chart.js) with CSV export
✔ Recent activity log for the whole website

### 👩‍🏫 Teacher Module
✔ Teacher registration and login
✔ Teacher dashboard (courses, students, pending reviews)
✔ Create and manage courses with a live preview
✔ Add video lessons (YouTube links or .mp4)
✔ Upload study materials (PDF, PPT, DOC)
✔ Create online quizzes and timed exams
✔ Create assignments and grade submissions with remarks
✔ View student progress, quiz and exam results, and feedback

### 🎓 Student Module
✔ Student registration and login
✔ Browse, search and filter courses by category
✔ Enroll in courses and add favourites ❤️
✔ Watch **real YouTube video lessons** with lesson-by-lesson progress
✔ View and download study materials
✔ Take quizzes with instant scores and answer review
✔ Attend timed exams that submit automatically when time runs out
✔ Submit assignments and view grades
✔ Calendar of upcoming deadlines and exams
✔ Course completion certificates (preview and print / save as PDF)
✔ Submit course feedback with star ratings

### ✨ Common Features
✔ Role-based login and page protection
✔ 🌙 Dark / ☀️ light mode
✔ 🌐 Multi-language support: English, हिन्दी, తెలుగు
✔ 📱 Fully responsive: mobile, tablet and desktop
✔ 🔔 Notification panel and profile settings
✔ 🏆 Student leaderboard, course recommendations and recently viewed courses
✔ 📋 Copy course details to the clipboard
✔ Clean, modern dashboard UI

---

## 🛠️ Tech Stack

### 👨‍💻 Frontend
* HTML5
* CSS3 (custom properties, Flexbox, Grid)
* JavaScript (ES6+)
* Bootstrap 5.3 and Bootstrap Icons
* Chart.js (reports and charts)
* Responsive UI design

### 💾 Data Storage
* LocalStorage (demo database)
* SessionStorage (login sessions)

### 🎬 Media
* YouTube embedded player (real course videos)

### 🔧 Tools Used
* VS Code
* Google Chrome DevTools
* Git & GitHub
* GitHub Pages (hosting)

---

## 📸 Project Screenshots

### 🏠 Home Page
![Home Page](screenshots/home.png)

### 🔐 Login Page
![Login Page](screenshots/login.png)

### 📝 Signup Page
![Signup Page](screenshots/register.png)

### 🛡️ Admin Dashboard
![Admin Dashboard](screenshots/admin-dashboard.png)

### 👥 Manage Users
![Manage Users](screenshots/manage-users.png)

### 📊 Reports & Statistics
![Reports](screenshots/reports.png)

### 👩‍🏫 Teacher Dashboard
![Teacher Dashboard](screenshots/teacher-dashboard.png)

### ➕ Create Course
![Create Course](screenshots/create-course.png)

### 📋 Assignments & Grading
![Assignments](screenshots/assignments-teacher.png)

### 🎓 Student Dashboard
![Student Dashboard](screenshots/student-dashboard.png)

### 📚 Courses
![Courses](screenshots/courses.png)

### 📖 Course Details
![Course Details](screenshots/course-details.png)

### ❓ Online Quiz
![Quiz](screenshots/quiz.png)

### 📅 Calendar
![Calendar](screenshots/calendar.png)

### 🏅 Certificate
![Certificate](screenshots/certificate.png)

### 📱 Mobile View
<img src="screenshots/mobile.png" alt="Mobile View" width="300">

---

## 💻 How to Run Project

1. **Clone the repository**
   ```bash
   git clone https://github.com/deswanth/LMS-Portal.git
   ```
2. **Open the project folder in VS Code**
   ```bash
   cd LMS-Portal
   code .
   ```
3. **Start a local server.** Use one of these:
   * Install the **Live Server** extension, right-click `index.html` and choose **Open with Live Server**
   * Or run `python -m http.server 5500` in the terminal
   * Or run `npx live-server --port=5500`
4. **Open the site:** go to `http://localhost:5500` in your browser
5. **Log in** with one of the demo credentials above

> ⚠️ Use a local server instead of double-clicking `index.html`. YouTube videos don't play on pages opened directly from the file system. You also need an internet connection for Bootstrap, the icons, Chart.js and the YouTube videos.

---

## 🗂️ Project Structure

```
LMS-Portal/
├── index.html                 # Home page
├── login.html / register.html # Authentication
├── admin-dashboard.html       # Admin module
├── teacher-dashboard.html     # Teacher module
├── student-dashboard.html     # Student module
├── courses.html / course-details.html / create-course.html
├── manage-users.html / reports.html
├── video-lessons.html / study-materials.html
├── quiz.html / exams.html / assignments.html
├── calendar.html / certificates.html / feedback.html
├── css/        # style, admin, teacher, student, responsive
├── js/         # auth, dashboard, courses, admin, teacher, student,
│               # assignments, quiz, exams, theme, language
├── assets/     # images, videos, documents, icons
├── screenshots/
└── README.md
```

---

## 🎯 Project Purpose

This project was built for:

* Software developer placements
* Frontend development practice
* Understanding role-based application design
* Hands-on experience with DOM manipulation, events and browser storage
* Interview demonstration and portfolio

---

## ⚠️ Limitations

This is a **frontend-only** project, so:
* Login is a demo and not secure authentication
* Data is saved in the browser (LocalStorage) and doesn't sync between devices
* Uploaded files are not sent to a server

🔮 **Future scope:** add a backend with **Java, Spring Boot, REST APIs and MySQL** for real authentication, a database and file storage.

---

## 🙏 Credits

The course videos are free tutorials from YouTube creators: Programming with Mosh, Traversy Media, freeCodeCamp.org, Keith Galli, Corey Schafer, AJ&Smart, Simplilearn and Amazon Web Services. They play through YouTube's official embedded player, and all rights stay with their creators.

---

## 👨‍💻 Developed By

**P Deswanth**

🔗 GitHub: [@deswanth](https://github.com/deswanth)

---

## ⭐ If you like this project

Give this repo a ⭐ on GitHub. It motivates me to build more projects!
