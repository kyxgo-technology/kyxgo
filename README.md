# Kyxgo

Build a modern, ultra-fast, dark-themed official corporate website for "Kyxgo Technology" (founded by Aditya Rai), an initiative building lightweight, offline-first software, cybersecurity utilities, and accessible educational tools for low-resource Windows systems.



Server, Infrastructure & Backend Configuration:

- Backend & Cloud Infrastructure: Google Firebase (Project ID: "kyxgo-technology", Auth Domain: "kyxgo-technology.firebaseapp.com", Storage Bucket: "kyxgo-technology.firebasestorage.app") combined with Global Edge CDN deployment (Vercel / Cloudflare Pages ready) for sub-second response times, automatic SSL/HTTPS, and zero-downtime architecture.

- Initialize the Firebase SDK cleanly in `src/lib/firebase.ts` using this exact server configuration so it is ready for Authentication and Analytics:

  const firebaseConfig = {

    apiKey: "AIzaSyBbDck24DJ-udQpClYIyK0S5YtFGOpf5FE",

    authDomain: "kyxgo-technology.firebaseapp.com",

    projectId: "kyxgo-technology",

    storageBucket: "kyxgo-technology.firebasestorage.app",

    messagingSenderId: "13010340788",

    appId: "1:13010340788:web:e4cc5d43bbf48016d500e1",

    measurementId: "G-LK68VMD4J3"

  };



Design & Multi-Page Navigation:

- Aesthetic: Deep slate/obsidian dark mode (#090D16) with electric cyan (#06B6D4) and emerald accents, crisp typography, glassmorphism cards, and subtle tech grid backgrounds.

- Sticky top navigation bar with the "Kyxgo Technology" brand logo, links to all separate pages/routes, and a "Sign In / Dashboard" button on the right.

- Create true multi-page routing using React Router with these distinct pages:

  1. Home (`/`): Hero section ("Lightweight Tech. Zero Bloat. Maximum Speed."), live stats banner (<60 MB RAM footprint, 100% Offline-First, Firebase Cloud Auth, Open Source GPL v3), featured products grid, core philosophy section, and CTA buttons.

  2. Projects (`/projects`): Detailed showcase cards with version badges, system specs, architecture highlights, and download/GitHub links for:

     - "Kyxgo Lite" (v1.0.0): Ultra-fast, 100% offline study and code knowledge engine running under 60 MB RAM using SQLite FTS5 search and PyPDF.

     - "Aadi Vault": Free, ad-free, offline AES-256 file encryption utility published on the Microsoft Store.

     - "Kyxgo OS": Lightweight, low-resource operating system environment engineered for legacy Windows/PC hardware.

  3. About (`/about`): Story and mission of Kyxgo Technology, founder profile (Aditya Rai, software developer and student innovator from India), engineering principles (offline-first, privacy-respecting, zero telemetry), and roadmap.

  4. Services & Tech (`/services`): Technical architecture breakdown, server & cloud security infrastructure (Firebase + Edge CDN), low-resource optimization consulting, lightweight desktop utility engineering, and cybersecurity hardening standards.

  5. Contact (`/contact`): Validated contact/support form (Name, Email, Subject, Message) with strict client-side input sanitization, character limits, rate-limit cooldown, and official community links (GitHub, Devpost, Microsoft Store).

  6. Sitemap (`/sitemap`): Clean, Google-style structured HTML Sitemap page categorizing all main pages, product pages, legal/security pages, and direct links to `/sitemap.xml` and `/robots.txt`.



Include a clean corporate footer on all pages with quick links, Sitemap link, Privacy Policy modal, and copyright "Copyright © 2026 Kyxgo Technology. All rights reserved."

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://kyxgo.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/6c2be84a-35e0-4b71-8ffb-c3592854249e).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
