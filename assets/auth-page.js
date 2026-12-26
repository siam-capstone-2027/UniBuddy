(() => {
  'use strict';
  const api = window.UniBuddy_API;
  const $ = id => document.getElementById(id);
  const page = document.body.dataset.authPage;
  const status = (node, message, kind = '') => {
    if (!node) return;
    node.textContent = message;
    node.className = `status-message${kind ? ` ${kind}` : ''}`;
  };
  const disable = form => form?.querySelectorAll('input,select,textarea,button').forEach(el => { el.disabled = true; });
  const showPreview = () => {
    const note = $('authNote') || $('resetRequestNote');
    status(note, 'Early preview: backend is disabled or not configured. Do not enter personal information. No data was sent.', 'warning');
    disable($('authForm'));
    disable($('membershipRequestForm'));
    disable($('resetRequestForm'));
    disable($('newPasswordForm'));
  };
  if (!api?.configured()) { showPreview(); return; }

  const authForm = $('authForm');
  const modeSignIn = $('modeSignIn');
  const modeSignUp = $('modeSignUp');
  let mode = page === 'signup' ? 'signup' : new URLSearchParams(location.search).get('mode') === 'signup' ? 'signup' : 'signin';
  function setMode(next) {
    mode = next;
    if ($('signupNameField')) $('signupNameField').hidden = mode !== 'signup';
    if ($('authFullName')) $('authFullName').required = mode === 'signup';
    if ($('authPassword')) $('authPassword').autocomplete = mode === 'signup' ? 'new-password' : 'current-password';
    if ($('authSubmit')) $('authSubmit').textContent = mode === 'signup' ? 'Create account' : 'Sign in';
    modeSignIn?.setAttribute('aria-selected', String(mode === 'signin'));
    modeSignUp?.setAttribute('aria-selected', String(mode === 'signup'));
    if (modeSignIn) modeSignIn.classList.toggle('active', mode === 'signin');
    if (modeSignUp) modeSignUp.classList.toggle('active', mode === 'signup');
    status($('authNote'), mode === 'signup' ? 'Email confirmation is required before university access can be requested.' : 'Sign in with your verified account. University access is reviewed separately.');
  }
  modeSignIn?.addEventListener('click', () => setMode('signin'));
  modeSignUp?.addEventListener('click', () => setMode('signup'));
  setMode(mode);

  async function showMembershipPanel() {
    const user = api.auth.currentUser();
    if (!user) return;
    authForm.hidden = true;
    document.querySelector('.auth-tabs')?.setAttribute('hidden', '');
    document.querySelector('.auth-links')?.setAttribute('hidden', '');
    const panel = $('membershipPanel');
    panel.hidden = false;
    const heading = $('membershipHeading');
    if (heading) heading.textContent = `Signed in as ${user.email || 'account'}`;
    const signOut = document.createElement('button');
    signOut.type = 'button'; signOut.className = 'button secondary'; signOut.textContent = 'Sign out';
    signOut.addEventListener('click', async () => { signOut.disabled = true; try { await api.auth.signOut(); location.href = 'login.html'; } catch (e) { status($('membershipNote'), e.message, 'error'); signOut.disabled = false; } });
    panel.querySelector('.membership-actions')?.remove();
    const actions = document.createElement('div'); actions.className = 'membership-actions'; actions.append(signOut); panel.prepend(actions);
    try {
      const [memberships, requests, universities] = await Promise.all([api.memberships.mine(), api.memberships.requests(), api.universities.verified()]);
      const active = memberships.find(m => m.status === 'active');
      if (active) {
        const row = universities.find(u => u.id === active.university_id);
        status($('membershipStatus'), `Approved ${active.role} access${row ? ` at ${row.name}` : ''}.`, 'success');
        const form = $('membershipRequestForm'); if (form) form.hidden = true;
        const go = document.createElement('a'); go.className = 'button primary'; go.href = 'index.html'; go.textContent = 'Continue to UniBuddy'; panel.append(go);
        return;
      }
      const pending = requests.find(r => r.status === 'pending');
      if (pending) status($('membershipStatus'), 'Your university access request is pending review. You can sign out while it is reviewed.', 'warning');
      const select = $('requestUniversity');
      select.replaceChildren(new Option('Choose a verified university', ''));
      universities.forEach(u => select.add(new Option(u.name, u.id)));
      select.disabled = universities.length === 0 || Boolean(pending);
      $('requestedRole').disabled = Boolean(pending);
      $('requestNote').disabled = Boolean(pending);
      $('requestAccessSubmit').disabled = true;
      if (!pending && universities.length) setupRequestOptions();
      if (!universities.length) status($('membershipNote'), 'No eligible verified university matches your confirmed email, or its verified directory is not configured.');
      else if (pending) status($('membershipNote'), 'Request received. Do not submit another request while this one is pending.', 'warning');
    } catch (error) { status($('membershipNote'), `Could not load membership status: ${error.message}`, 'error'); }
  }

  if (authForm) authForm.addEventListener('submit', async event => {
    event.preventDefault();
    const email = $('authEmail').value.trim();
    const password = $('authPassword').value;
    const name = $('authFullName')?.value.trim() || '';
    const submit = $('authSubmit');
    if (mode === 'signup' && (!name || password.length < 10)) return status($('authNote'), 'Enter your name and a password of at least 10 characters.', 'error');
    submit.disabled = true;
    try {
      if (mode === 'signup') {
        const result = await api.auth.signUp({ email, password, fullName: name });
        if (api.auth.currentUser()) await showMembershipPanel();
        else status($('authNote'), result?.id ? 'Account created. Check your email to confirm it, then sign in to request university access.' : 'If this account can be registered, confirmation instructions have been sent.', 'success');
      } else {
        await api.auth.signIn({ email, password });
        await showMembershipPanel();
      }
    } catch (error) { status($('authNote'), error.message, 'error'); }
    finally { submit.disabled = false; }
  });

  // Server returns only verified options for a university matching the confirmed email.
  let academicOptions = [], optionsVersion = 0;
  const fillOptions = (element, label, values) => {
    element.replaceChildren(new Option(label, ''));
    for (const [id, name] of values) element.add(new Option(name, id));
    element.disabled = values.length === 0;
  };
  const unique = (rows, id, name) => [...new Map(rows.map(row => [row[id], row[name]])).entries()];
  function syncDepartment() {
    const rows = academicOptions.filter(row => row.faculty_id === $('requestFaculty').value);
    fillOptions($('requestDepartment'), 'Choose department', unique(rows, 'department_id', 'department_name'));
    syncProgram();
  }
  function syncProgram() {
    const rows = academicOptions.filter(row => row.faculty_id === $('requestFaculty').value && row.department_id === $('requestDepartment').value);
    fillOptions($('requestProgram'), 'Choose degree program', unique(rows, 'program_id', 'program_name'));
    $('requestAccessSubmit').disabled = true;
  }
  function setupRequestOptions() {
    $('requestUniversity').onchange = async () => {
      const version = ++optionsVersion, university = $('requestUniversity').value;
      academicOptions = []; fillOptions($('requestFaculty'), 'Choose faculty', []); syncDepartment();
      if (!university) return;
      try {
        const rows = await api.universities.requestOptions(university);
        if (version !== optionsVersion) return;
        academicOptions = rows;
        fillOptions($('requestFaculty'), 'Choose faculty', unique(rows, 'faculty_id', 'faculty_name'));
        status($('membershipNote'), rows.length ? 'Select verified academic details. Your request remains pending review.' : 'No verified faculty, department and degree program are available for this university.', rows.length ? '' : 'warning');
      } catch (error) { if (version === optionsVersion) status($('membershipNote'), `Could not load verified options: ${error.message}`, 'error'); }
    };
    $('requestFaculty').onchange = syncDepartment;
    $('requestDepartment').onchange = syncProgram;
    $('requestProgram').onchange = () => { $('requestAccessSubmit').disabled = !$('requestProgram').value; };
  }

  const membershipForm = $('membershipRequestForm');
  membershipForm?.addEventListener('submit', async event => {
    event.preventDefault();
    const button = $('requestAccessSubmit'); button.disabled = true;
    try {
      await api.memberships.request({ universityId: $('requestUniversity').value, requestedRole: $('requestedRole').value, facultyId: $('requestFaculty').value, departmentId: $('requestDepartment').value, programId: $('requestProgram').value, admissionYear: $('requestAdmissionYear').value, passingYear: $('requestPassingYear').value, note: $('requestNote').value });
      status($('membershipNote'), 'Request submitted. Access stays restricted until an authorized reviewer approves it.', 'success');
      membershipForm.querySelectorAll('input,select,textarea,button').forEach(el => { el.disabled = true; });
    } catch (error) { status($('membershipNote'), error.message, 'error'); button.disabled = false; }
  });

  if (page === 'reset') {
    const hash = new URLSearchParams(location.hash.replace(/^#/, ''));
    if (hash.get('type') === 'recovery' && hash.get('access_token')) {
      try {
        api.auth.setSession({ access_token: hash.get('access_token'), refresh_token: hash.get('refresh_token'), expires_in: hash.get('expires_in') });
        $('resetRequestForm').hidden = true; $('newPasswordForm').hidden = false;
        history.replaceState(null, '', location.pathname);
        status($('newPasswordNote'), 'Choose a new password for your account.');
      } catch (error) { status($('resetRequestNote'), error.message, 'error'); }
    }
    $('resetRequestForm')?.addEventListener('submit', async event => {
      event.preventDefault(); const button = event.currentTarget.querySelector('button'); button.disabled = true;
      try { await api.auth.sendPasswordReset($('resetEmail').value); status($('resetRequestNote'), 'If that account exists, a secure reset email has been sent.', 'success'); }
      catch (error) { status($('resetRequestNote'), error.message, 'error'); }
      finally { button.disabled = false; }
    });
    $('newPasswordForm')?.addEventListener('submit', async event => {
      event.preventDefault(); const button = event.currentTarget.querySelector('button'); button.disabled = true;
      try { await api.auth.updatePassword($('newPassword').value); await api.auth.signOut(); status($('newPasswordNote'), 'Password updated. You can now sign in.', 'success'); }
      catch (error) { status($('newPasswordNote'), error.message, 'error'); }
      finally { button.disabled = false; }
    });
  } else if (api.auth.currentUser()) {
    showMembershipPanel();
  }
})();
