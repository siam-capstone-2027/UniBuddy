/* Host-aware SEO and account-redirect metadata for static deployments. */
(() => {
  'use strict';
  const protocol = window.location?.protocol || '';
  const origin = /^https?:$/.test(protocol) ? window.location.origin : '';
  const config = window.UniBuddy_CONFIG || {};
  if (origin) {
    config.siteUrl = origin;
    window.UniBuddy_CONFIG = config;
  }

  const rawPath = window.location?.pathname || '/';
  let path = rawPath.replace(/\/+$/, '') || '/';
  if (path === '/index' || path === '/index.html') path = '/';
  else path = path.replace(/\.html?$/i, '') || '/';
  const canonicalPath = path === '/' ? '/' : path;
  const canonicalUrl = origin ? new URL(canonicalPath, origin).toString() : '';

  const indexedPaths = new Set(['/', '/welcome']);
  const ensureMeta = (key, value, attribute = 'name') => {
    let node = document.head.querySelector(`meta[${attribute}="${CSS.escape(key)}"]`);
    if (!node) {
      node = document.createElement('meta');
      node.setAttribute(attribute, key);
      document.head.append(node);
    }
    node.setAttribute('content', value);
  };

  if (canonicalUrl) {
    let canonical = document.head.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.append(canonical);
    }
    canonical.href = canonicalUrl;
    ensureMeta('og:url', canonicalUrl, 'property');
  }
  const title = document.title || 'UniBuddy';
  const description = document.querySelector('meta[name="description"]')?.content || 'UniBuddy helps university communities learn and share.';
  ensureMeta('og:site_name', 'UniBuddy', 'property');
  ensureMeta('og:title', title, 'property');
  ensureMeta('og:description', description, 'property');
  ensureMeta('og:type', 'website', 'property');
  ensureMeta('twitter:card', 'summary', 'name');
  ensureMeta('twitter:title', title, 'name');
  ensureMeta('twitter:description', description, 'name');
  ensureMeta('robots', indexedPaths.has(canonicalPath) ? 'index,follow' : 'noindex,nofollow');

  const verification = config.googleSiteVerification;
  if (typeof verification === 'string' && /^[A-Za-z0-9_-]{8,200}$/.test(verification)) {
    ensureMeta('google-site-verification', verification);
  }
})();