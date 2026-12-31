// Writes one HTML file per indexable page with its own title, description and
// canonical, so crawlers get the right tags without running JavaScript.
// Runs after the Vite build and copy-games.
import { readFileSync, writeFileSync, mkdirSync } from 'fs'
import { dirname, join } from 'path'
import { fileURLToPath } from 'url'
import { readGames } from './lib/read-games.mjs'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const DIST = join(ROOT, 'apps', 'portal', 'dist')
const BASE_URL = 'https://google4games.com'
const categorySeo = JSON.parse(readFileSync(join(ROOT, 'apps', 'portal', 'src', 'category-seo.json'), 'utf-8'))

const template = readFileSync(join(DIST, 'index.html'), 'utf-8')

const escapeHtml = (text) =>
  text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

// Replaces one tag value; fails the build if index.html changed shape
function setValue(html, pattern, value) {
  if (!pattern.test(html)) throw new Error(`prerender-seo: ${pattern} not found in index.html`)
  return html.replace(pattern, (_match, before, after) => `${before}${escapeHtml(value)}${after}`)
}

function withCanonical(html, path) {
  return html.replace('</head>', `  <link rel="canonical" href="${BASE_URL}${path}">\n  </head>`)
}

function renderPage({ path, title, description }) {
  let html = template
  html = setValue(html, /(<title>)[^<]*(<\/title>)/, title)
  html = setValue(html, /(name="description" content=")[^"]*(")/, description)
  html = setValue(html, /(property="og:title" content=")[^"]*(")/, title)
  html = setValue(html, /(property="og:description" content=")[^"]*(")/, description)
  html = setValue(html, /(property="og:url" content=")[^"]*(")/, `${BASE_URL}${path}`)
  html = setValue(html, /(name="twitter:title" content=")[^"]*(")/, title)
  html = setValue(html, /(name="twitter:description" content=")[^"]*(")/, description)
  return withCanonical(html, path)
}

const games = readGames()
const categories = [...new Set(games.map((game) => game.category))]

// Titles and descriptions match what each view sets in the browser
const pages = [
  {
    path: '/games',
    title: 'All Free Browser Games — 80+ Games, No Download | Game Portal',
    description: 'Browse 80+ free browser games across 12 categories. Arcade, puzzle, strategy, experimental, and more. No download, no account required.',
  },
  {
    path: '/daily',
    title: 'Daily Challenge — Free Browser Game of the Day | Game Portal',
    description: "Play today's daily challenge game. A new browser game every day — test your skills, compete for the top score. Free, no download.",
  },
  {
    path: '/ratings',
    title: 'Game Ratings — Every Game Rated Honestly | Game Portal',
    description: 'Honest ratings for 90+ browser games across 6 dimensions. See tier rankings, sort by any metric.',
  },
  ...categories.map((category) => ({ path: `/games/${category}`, ...categorySeo[category] })),
  ...games.map((game) => ({
    path: `/games/${game.category}/${game.slug}`,
    title: `${game.title} — Play Free Online | Game Portal`,
    description: `Play ${game.title} free in your browser — no download, no login. ${game.description}`,
  })),
]

for (const page of pages) {
  const file = join(DIST, '_seo', `${page.path}.html`)
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, renderPage(page))
}

// Unknown and client-only routes get the plain shell (no canonical);
// the home page keeps its title and description and gains a canonical.
writeFileSync(join(DIST, 'app.html'), template)
writeFileSync(join(DIST, 'index.html'), withCanonical(template, '/'))

const redirectsFile = join(DIST, '_redirects')
const rewrites = pages.map((page) => `${page.path}  /_seo${page.path}.html  200!`).join('\n')
const redirects = readFileSync(redirectsFile, 'utf-8')
writeFileSync(redirectsFile, redirects.replace('/*  /app.html', `${rewrites}\n/*  /app.html`))

console.log(`  ${pages.length} pages prerendered (${games.length} games, ${categories.length} categories)`)
