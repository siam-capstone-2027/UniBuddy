(() => {
  'use strict';
  const route = location.pathname.split('/').pop().replace(/\.html?$/, '') || 'index';
  const notices = {
    events: 'Event creation and RSVP are not connected to a live university calendar. No RSVP or reminder is saved.',
    earn: 'Payments, earnings, payouts, and subscriptions are disabled pending provider, legal, and security review.',
    'admin-money': 'Payment administration is disabled. No balance, charge, or payout is live.',
    'admin-review': 'Review actions are disabled until a trusted reviewer workflow and audit log are deployed.',
    'admin-reports': 'Moderation actions are disabled until an authorized review queue is configured.',
    'admin-security': 'Security controls are informational only; no production admin actions are connected.',
    'admin-users': 'User administration is disabled. No account changes are made from this preview.',
    admin: 'Administrative controls are not connected. Do not use this preview for real accounts or moderation.',
    videos: 'Video playback, uploads, and live rooms require a configured media service. These preview cards are not playable content.',
    'video-player': 'No video is connected to this preview. Playback, comments, and recommendations are unavailable.',
    alumni: 'Alumni identity and mentoring requests require verified accounts and a trusted university membership.',
    ambassadors: 'Ambassador applications are not connected to a review queue. No application is submitted.',
    'request-board': 'Requests are preview content only; submissions are not saved or sent.',
    reputation: 'Reputation and badges are sample UI only; no score is calculated or awarded.',
    profile: 'Profile edits and private account data are not connected in this preview.',
    notifications: 'Notifications are not connected to a live account; read states are not saved.'
  };
  const message = notices[route];
  if (!message) return;
  const main = document.querySelector('main');
  const intro = main?.querySelector('.page-intro');
  if (intro) {
    const note = document.createElement('aside');
    note.className = 'feature-connection-status wrap'; note.setAttribute('role', 'status'); note.textContent = message;
    intro.after(note);
  }
  const disable = control => {
    if (!control || control.disabled || control.classList?.contains('theme-toggle') || control.classList?.contains('menu-toggle')) return;
    control.disabled = true;
    control.setAttribute('aria-disabled', 'true');
    control.title = message;
  };
  if (route === 'community') {
    document.querySelectorAll('#postComposer input,#postComposer textarea,#postComposer button,.reel-grid button,.channel-row button,[data-poll],[data-reaction],[data-follow],#socialFeed button').forEach(disable);
  } else if (route === 'messages') {
    document.querySelectorAll('#messageComposer input,#messageComposer textarea,#messageComposer button,.thread,[data-message]').forEach(disable);
  } else if (route === 'events') {
    document.querySelectorAll('[data-rsvp], [data-reminder], button').forEach(button => { if (/rsvp|remind|create event/i.test(button.textContent)) disable(button); });
  } else if (route === 'earn' || route === 'admin-money') {
    document.querySelectorAll('button,a.button').forEach(control => { if (/buy|purchase|pay|subscribe|withdraw|payout|ad-free|premium/i.test(control.textContent)) disable(control); });
  } else if (route === 'videos' || route === 'video-player') {
    document.querySelectorAll('video,button').forEach(control => { if (control.matches('video') || /play|live|upload|comment/i.test(control.textContent)) disable(control); });
  } else if (route === 'profile') {
    document.querySelectorAll('button').forEach(button => { if (/edit|follow|message|block|mute|report/i.test(button.textContent)) disable(button); });
  } else if (route === 'notifications') {
    document.querySelectorAll('button').forEach(disable);
  } else if (route.startsWith('admin')) {
    document.querySelectorAll('button').forEach(button => { if (!button.classList.contains('theme-toggle') && !button.classList.contains('menu-toggle')) disable(button); });
  } else if (route === 'alumni' || route === 'ambassadors' || route === 'request-board' || route === 'reputation') {
    document.querySelectorAll('button,form input,form textarea,form select').forEach(disable);
  }
})();
