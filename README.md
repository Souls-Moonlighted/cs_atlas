# CS Atlas

Source code for **CS Atlas** — a personal bilingual (English & Vietnamese) website for publishing articles and interactive visualizations on various topics in computer science.

## Project Structure

```text
cs_atlas/
├── db/
│   └── schema.sql              # Cloudflare D1 schema for article likes
├── functions/
│   ├── api/
│   │   ├── _likes-shared.ts    # Shared D1 helpers, hashing & validation
│   │   └── likes/              # GET /api/likes, GET|POST /api/likes/:slug
│   ├── tsconfig.json
│   └── types.ts
├── public/
│   ├── _headers                # Security headers & CSP (Cloudflare Pages)
│   ├── _redirects              # SPA routing rules (Cloudflare Pages)
│   ├── 404.html                # SPA redirect fallback (GitHub Pages)
│   ├── favicon.svg
│   └── init.js                 # Pre-paint theme, palette & locale script
├── src/
│   ├── components/
│   │   ├── articles/           # Article card, search/filter bar, engagement, TOC
│   │   ├── layout/             # Header, footer, palette picker, search modal
│   │   ├── mdx/                # Custom MDX components (Callout, CodeBlock, links)
│   │   └── visualizations/     # Interactive visualizer components
│   ├── content/
│   │   └── articles/           # Bilingual MDX articles (<slug>/{en,vi}.mdx)
│   ├── i18n/                   # EN/VI translations, tag labels & locale context
│   ├── lib/                    # Article loading/filtering & engagement state
│   ├── pages/                  # Home, Article, Bookmarks, About & 404 pages
│   ├── styles/                 # Palettes, global, prose, UI & visualizer CSS
│   ├── theme/                  # Color palettes & Light/Dark theme context
│   ├── types/                  # Shared TypeScript interfaces
│   ├── App.tsx
│   ├── main.tsx
│   └── vite-env.d.ts
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
└── wrangler.toml
```

## Getting Started

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Preview production build locally
npm run preview
```
