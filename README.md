# 🚀 Muhammad Mudassir Shah — Portfolio

<div align="center">
  <img src="https://img.shields.io/badge/Status-Live-success?style=for-the-badge" alt="Status"/>
  <img src="https://img.shields.io/badge/Maintained-Yes-blue?style=for-the-badge" alt="Maintained"/>
  <img src="https://img.shields.io/badge/Responsive-Yes-orange?style=for-the-badge" alt="Responsive"/>
  <br>
  <img src="https://img.shields.io/badge/HTML5-E34F26?style=flat&logo=html5&logoColor=white" alt="HTML5"/>
  <img src="https://img.shields.io/badge/CSS3-1572B6?style=flat&logo=css3&logoColor=white" alt="CSS3"/>
  <img src="https://img.shields.io/badge/JavaScript-F7DF1E?style=flat&logo=javascript&logoColor=black" alt="JavaScript"/>
  <img src="https://img.shields.io/badge/Font%20Awesome-339AF0?style=flat&logo=font-awesome&logoColor=white" alt="FontAwesome"/>
</div>

---

## 🌟 Overview
A premium, production-ready single-page portfolio website for **Muhammad Mudassir Shah**. This website showcases business ventures, academic achievements, and professional skills through a modern, glassmorphic design that's high-performance and fully responsive.

## ✨ Key Features
- 🌓 **Dynamic Dark Mode**: Theme-switching with persistent storage.
- 📱 **Mobile-First Design**: Optimized for everything from smartphones to 4K displays.
- ⚡ **Smooth Performance**: Single-page architecture with external assets and optimized resources.
- 🎨 **Modern UI**: Smooth animations, typing effect, and clean typography.
- 🏗️ **Clean Architecture**: Well-organized code separated into HTML, CSS, and JS.

---

## 📁 Project Structure
The project is split into three core files for maximum maintainability:

```text
/
├── index.html       # Main HTML structure (Home, About, Skills, Projects, etc.)
├── css/             # Stylesheets
│   └── style.css    # Clean, categorized Vanilla CSS (no @import)
├── js/              # Client-side logic
│   └── script.js    # Interactive effects and navigation
└── assets/          # Media & Documents
    ├── images/      # Profile photos, certificate images, and icons
    └── docs/        # Downloadable assets like CV (PDF)
```

---

## 🚀 Quick Start & Customization

### 1. **Setup Profile Photo**
- Add your image to `assets/images/profile.jpeg`.
- The code is pre-configured to load this file automatically in the HERO and ABOUT sections.

### 2. **Add Certificates**
- Place certificate JPGs in `assets/images/` as `cert-1.jpg`, `cert-2.jpg`, ..., `cert-6.jpg`.
- This will automatically populate the interactive certificate gallery.

### 3. **Manage Your CV**
- Save your resume/CV as `assets/docs/MudassirShah.pdf` for the download button.

### 4. **Update Contact Info**
- Replace placeholder emails and phone numbers in `index.html`.
- For the WhatsApp link, update the `wa.me/92XXXXXXXXXX` link with your actual number.

---

## 🌐 Deployment

### **Netlify (Recommended)**
1. Drag and drop the root folder into **[Netlify Drop](https://app.netlify.com/drop)**.
2. Your site will be live instantly.

### **GitHub Pages**
1. Push this repository to GitHub.
2. Go to **Settings > Pages** and select the `main` branch as your source.
3. Your site will be live at `https://yourusername.github.io/portfolio`.

---

<div align="center">
  Built by <b>Muhammad Mudassir Shah</b> — Batkhela, Pakistan
</div>

## Public HTML for search engines and link readers

The public pages contain a static snapshot of projects, skills, certifications,
and blog posts. Each generated project and article also has its own URL, listed
in the sitemap. Browser JavaScript can still load newer data from the existing
API; the admin panel and database do not need to change.

After you edit public content in the admin panel, regenerate and review the
HTML before publishing it to GitHub Pages:

    npm run render:public -- --live
    git diff

This reads only the existing public API and does not write to the database.
Review the rendered public text before committing it. The static snapshot is
not refreshed by an admin save alone. To build without the API, use
`npm run render:public` with the checked-in `data/portfolio-data.json` snapshot.
To check whether the files match the input without writing them, use
`npm run render:public -- --check` (add `--live` for the live API).
