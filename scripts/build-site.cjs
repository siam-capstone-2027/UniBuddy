const fs = require('node:fs');
const path = require('node:path');

const publicDir = path.resolve(__dirname, '../public');
const rawSiteUrl = process.env.SITE_URL || process.env.PUBLIC_SITE_URL || '';
if (!rawSiteUrl) {
  console.error('Set SITE_URL to the canonical origin before building (use http://localhost:8765 for local tests).');
  process.exit(1);
}

const siteUrl = rawSiteUrl || 'http://localhost:8765';
let base;
try {
  base = new URL(siteUrl);
  if (!['http:', 'https:'].includes(base.protocol) || base.username || base.password || base.search || base.hash || base.pathname !== '/') throw new Error();
  if (base.protocol !== 'https:' && !['localhost', '127.0.0.1', '[::1]'].includes(base.hostname)) throw new Error();
} catch {
  console.error('SITE_URL must be an origin such as https://unibuddy.example (HTTPS in production).');
  process.exit(1);
}
const origin = base.origin;

// Only substantive, intentionally public pages belong in search results.
const publicRoutes = ['/', '/welcome'];
const xmlEscape = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&apos;');
const sitemap = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...publicRoutes.map(route => `  <url><loc>${xmlEscape(new URL(route, origin).toString())}</loc></url>`),
  '</urlset>',
  ''
].join('\n');
const robots = [
  'User-agent: *',
  'Allow: /',
  ...['/admin', '/login', '/signup', '/reset-password', '/verify-email', '/dashboard', '/messages', '/notifications', '/profile', '/settings', '/saved', '/file-viewer', '/post', '/report', '/upload', '/earn', '/admin.html', '/login.html', '/signup.html', '/reset-password.html', '/verify-email.html', '/dashboard.html', '/messages.html', '/notifications.html', '/profile.html', '/settings.html', '/saved.html', '/file-viewer.html', '/post.html', '/report.html', '/upload.html', '/earn.html'].map(route => `Disallow: ${route}`),
  `Sitemap: ${origin}/sitemap.xml`,
  ''
].join('\n');

fs.writeFileSync(path.join(publicDir, 'sitemap.xml'), sitemap);
fs.writeFileSync(path.join(publicDir, 'robots.txt'), robots);

const routeNames = fs.readdirSync(publicDir)
  .filter(name => name.endsWith('.html') && name !== '404.html')
  .map(name => name.slice(0, -5))
  .sort();
const redirectRules = [
  '/index.html / 301',
  ...routeNames.filter(name => name !== 'index').map(name => `/${name}.html /${name} 301`),
  '/ /index.html 200',
  ...routeNames.filter(name => name !== 'index').map(name => `/${name} /${name}.html 200`),
  '/* /404.html 404',
  ''
].join('\n');
fs.writeFileSync(path.join(publicDir, '_redirects'), redirectRules);

const securityHeaders = [
  ['X-Content-Type-Options', 'nosniff'],
  ['Referrer-Policy', 'strict-origin-when-cross-origin'],
  ['X-Frame-Options', 'DENY'],
  ['Permissions-Policy', 'camera=(), microphone=(), geolocation=()'],
  ['Strict-Transport-Security', 'max-age=31536000']
];
const netlifyHeaders = ['/*', ...securityHeaders.map(([name, value]) => `  ${name}: ${value}`), ''].join('\n');
fs.writeFileSync(path.join(publicDir, '_headers'), netlifyHeaders);

const vercelConfig = {
  buildCommand: 'npm run build',
  outputDirectory: 'public',
  framework: null,
  headers: [{
    source: '/(.*)',
    headers: securityHeaders.map(([key, value]) => ({ key, value }))
  }],
  redirects: [
    { source: '/index.html', destination: '/', permanent: true },
    ...routeNames.filter(name => name !== 'index').map(name => ({ source: `/${name}.html`, destination: `/${name}`, permanent: true }))
  ],
  rewrites: [
    { source: '/', destination: '/index.html' },
    ...routeNames.filter(name => name !== 'index').map(name => ({ source: `/${name}`, destination: `/${name}.html` }))
  ]
};
fs.writeFileSync(path.resolve(__dirname, '../vercel.json'), `${JSON.stringify(vercelConfig, null, 2)}\n`);

console.log(`Generated ${routeNames.length} clean routes, deployment headers, robots.txt and sitemap.xml for ${origin}.`);