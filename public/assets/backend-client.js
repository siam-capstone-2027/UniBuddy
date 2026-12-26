/* UniBuddy browser adapter. Uses only the public Supabase key; RLS is the authority. */
(() => {
  'use strict';
  const config = window.UniBuddy_CONFIG || {};
  const SESSION_KEY = 'ub.auth.session.v1';
  const UNIVERSITY_CONTEXT_KEY = 'ub.auth.university.v1';
  const configIsReady = () => config.enableExperimentalBackend === true && /^https:\/\//i.test(config.supabaseUrl || '') && Boolean(config.supabaseAnonKey);
  const readStored = () => {
    try { return JSON.parse(sessionStorage.getItem(SESSION_KEY) || 'null'); } catch { return null; }
  };
  let session = readStored();
  let refreshPromise = null;
  const readUniversityContext = () => {
    try { return sessionStorage.getItem(UNIVERSITY_CONTEXT_KEY) || ''; } catch { return ''; }
  };

  class UniBuddyError extends Error {
    constructor(message, status = 0, code = '') { super(message); this.name = 'UniBuddyError'; this.status = status; this.code = code; }
  }
  const saveSession = value => {
    const priorUserId = session?.user?.id || '';
    session = value || null;
    try { if (session) sessionStorage.setItem(SESSION_KEY, JSON.stringify(session)); else sessionStorage.removeItem(SESSION_KEY); } catch {}
    if (!session?.user?.id || (priorUserId && priorUserId !== session.user.id)) {
      try { sessionStorage.removeItem(UNIVERSITY_CONTEXT_KEY); } catch {}
    }
    window.dispatchEvent(new CustomEvent('ub:auth-change', { detail: { user: session?.user || null } }));
  };
  const projectUrl = () => {
    if (!configIsReady()) throw new UniBuddyError('Backend is not configured. Preview data was not sent.', 0, 'not_configured');
    return config.supabaseUrl.replace(/\/+$/, '');
  };
  const parseResponse = async response => {
    const text = await response.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch { data = { message: text }; }
    if (!response.ok) {
      const msg = data && (data.msg || data.message || data.error_description || data.error) || `Request failed (${response.status})`;
      throw new UniBuddyError(String(msg).slice(0, 500), response.status, data?.code || 'request_failed');
    }
    return data;
  };
  const authFetch = async (path, options = {}) => {
    const response = await fetch(projectUrl() + path, {
      ...options,
      headers: { apikey: config.supabaseAnonKey, 'Content-Type': 'application/json', ...(options.headers || {}) }
    });
    return parseResponse(response);
  };
  const refreshSession = async () => {
    if (!session?.refresh_token) return null;
    if (refreshPromise) return refreshPromise;
    refreshPromise = authFetch('/auth/v1/token?grant_type=refresh_token', {
      method: 'POST', body: JSON.stringify({ refresh_token: session.refresh_token })
    }).then(data => { saveSession(data); return data; }).catch(error => { saveSession(null); throw error; }).finally(() => { refreshPromise = null; });
    return refreshPromise;
  };
  const tokenIsNearExpiry = () => session?.expires_at && Number(session.expires_at) * 1000 < Date.now() + 45_000;
  const ensureFresh = async () => { if (tokenIsNearExpiry()) await refreshSession(); };
  const apiRequest = async (path, options = {}) => {
    await ensureFresh();
    const send = () => fetch(projectUrl() + path, {
      ...options,
      headers: {
        apikey: config.supabaseAnonKey,
        ...(session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {}),
        ...(!(options.body instanceof Blob) && !(options.body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}),
        ...(options.headers || {})
      }
    });
    let response = await send();
    if (response.status === 401 && session?.refresh_token) {
      await refreshSession();
      response = await send();
    }
    return parseResponse(response);
  };
  const queryString = params => {
    const q = new URLSearchParams(params);
    return q.toString() ? `?${q}` : '';
  };
  const restList = (table, params = {}) => apiRequest(`/rest/v1/${table}${queryString(params)}`);
  const restInsert = (table, body, select = '*') => apiRequest(`/rest/v1/${table}?select=${encodeURIComponent(select)}`, {
    method: 'POST', body: JSON.stringify(body), headers: { Prefer: 'return=representation' }
  });
  const restPatch = (table, filters, body) => apiRequest(`/rest/v1/${table}${queryString(filters)}`, {
    method: 'PATCH', body: JSON.stringify(body), headers: { Prefer: 'return=representation' }
  });
  const restDelete = (table, filters) => apiRequest(`/rest/v1/${table}${queryString(filters)}`, { method: 'DELETE' });
  const validUuid = value => /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(String(value || ''));
  const valueIn = values => `in.(${values.filter(validUuid).join(',')})`;
  const safeSegment = value => String(value || '').normalize('NFKC').replace(/[\\/\u0000-\u001f]/g, '_').replace(/\.\./g, '_').slice(0, 120) || 'file';
  const activeMemberships = async () => (await api.memberships.mine()).filter(m => m.status === 'active');
  const selectedMembership = async (knownMemberships = null) => {
    const memberships = knownMemberships || await activeMemberships();
    const preferredUniversityId = readUniversityContext();
    const selected = memberships.find(m => m.university_id === preferredUniversityId);
    if (selected) return selected;
    if (preferredUniversityId) {
      try { sessionStorage.removeItem(UNIVERSITY_CONTEXT_KEY); } catch {}
    }
    return memberships[0] || null;
  };

  const api = {
    configured: configIsReady,
    auth: {
      currentSession: () => session,
      currentUser: () => session?.user || null,
      async restore() { if (session?.refresh_token && tokenIsNearExpiry()) await refreshSession(); return session; },
      async signUp({ email, password, fullName }) {
        const data = await authFetch('/auth/v1/signup', { method: 'POST', body: JSON.stringify({ email: email.trim().toLowerCase(), password, data: { full_name: String(fullName || '').trim().slice(0, 120) } }) });
        if (data?.access_token) saveSession(data);
        return data;
      },
      async signIn({ email, password }) {
        const data = await authFetch('/auth/v1/token?grant_type=password', { method: 'POST', body: JSON.stringify({ email: email.trim().toLowerCase(), password }) });
        saveSession(data); return data;
      },
      async signOut() {
        try { if (session?.access_token) await apiRequest('/auth/v1/logout', { method: 'POST' }); }
        finally { saveSession(null); }
      },
      async sendPasswordReset(email) {
        const redirect = (config.siteUrl || location.origin).replace(/\/+$/, '') + '/reset-password.html';
        return authFetch('/auth/v1/recover', { method: 'POST', body: JSON.stringify({ email: email.trim().toLowerCase(), redirect_to: redirect }) });
      },
      setSession(tokens) {
        if (!tokens?.access_token) throw new UniBuddyError('Recovery link is missing a valid access token.', 0, 'invalid_recovery');
        const next = { ...tokens, expires_at: tokens.expires_at || Math.floor(Date.now() / 1000) + Number(tokens.expires_in || 3600) };
        saveSession(next); return next;
      },
      async updatePassword(password) {
        if (!session?.access_token) throw new UniBuddyError('Open the password-reset link from your email first.', 401, 'session_required');
        return apiRequest('/auth/v1/user', { method: 'PUT', body: JSON.stringify({ password }) });
      }
    },
    universities: {
      async verified() { return apiRequest('/rest/v1/rpc/ub_eligible_universities', { method: 'POST', body: '{}' }); },
      async requestOptions(universityId) {
        if (!validUuid(universityId)) throw new UniBuddyError('Choose a valid university.');
        return apiRequest('/rest/v1/rpc/ub_request_options', { method: 'POST', body: JSON.stringify({ p_university_id: universityId }) });
      }
    },
    memberships: {
      async mine() { return restList('ub_memberships', { select: 'university_id,user_id,role,status,approved_at', user_id: `eq.${api.auth.currentUser()?.id || ''}`, order: 'approved_at.desc' }); },
      async active() { return activeMemberships(); },
      async requests() { return restList('ub_membership_requests', { select: 'id,university_id,requested_role,note,status,created_at', user_id: `eq.${api.auth.currentUser()?.id || ''}`, order: 'created_at.desc' }); },
      async request({ universityId, requestedRole = 'student', facultyId, departmentId, programId, admissionYear, passingYear, note = '' }) {
        if (!validUuid(universityId)) throw new UniBuddyError('Choose a valid participating university.');
        if (!['student','faculty','alumni'].includes(requestedRole)) throw new UniBuddyError('Choose an eligible account type.');
        if (![facultyId, departmentId, programId].every(validUuid)) throw new UniBuddyError('Choose verified academic options.');
        const start = Number(admissionYear), end = Number(passingYear);
        if (!Number.isInteger(start) || !Number.isInteger(end) || start < 1900 || end < start || end > 2200) throw new UniBuddyError('Choose valid joining and passing years.');
        return restInsert('ub_membership_requests', { university_id: universityId, user_id: api.auth.currentUser()?.id, requested_role: requestedRole, faculty_id: facultyId, department_id: departmentId, program_id: programId, admission_year: start, passing_year: end, note: String(note).slice(0, 1000) });
      }
    },
    directory: {
      async members(universityId) {
        if (!validUuid(universityId)) throw new UniBuddyError('Invalid university selection.');
        return apiRequest('/rest/v1/rpc/ub_member_directory', { method: 'POST', body: JSON.stringify({ p_university_id: universityId }) });
      }
    },
    catalogue: {
      async courses(universityId, { limit = 100 } = {}) {
        if (!validUuid(universityId)) throw new UniBuddyError('Invalid university selection.');
        return restList('ub_courses', { select: 'id,university_id,semester_id,code,title,credits,prerequisites,course_type,sort_order,verification_status,source_url,source_status,notes', university_id: `eq.${universityId}`, order: 'sort_order.asc,title.asc', limit: String(Math.min(Math.max(Number(limit) || 100, 1), 500)) });
      }
    },
    community: {
      async listPosts(universityId, limit = 50) {
        if (!validUuid(universityId)) throw new UniBuddyError('Invalid university selection.');
        const posts = await restList('ub_posts', { select: 'id,university_id,author_id,kind,body,created_at', university_id: `eq.${universityId}`, status: 'eq.active', order: 'created_at.desc', limit: String(Math.min(Math.max(Number(limit) || 50, 1), 100)) });
        if (!posts.length) return [];
        const ids = [...new Set(posts.map(p => p.author_id).filter(validUuid))];
        const profiles = ids.length ? await restList('ub_profiles', { select: 'user_id,full_name,avatar_path,bio', user_id: valueIn(ids) }) : [];
        const byId = new Map(profiles.map(p => [p.user_id, p]));
        return posts.map(p => ({ ...p, author: byId.get(p.author_id) || { full_name: 'University member' } }));
      },
      async createPost({ universityId, kind = 'text', body }) {
        if (!validUuid(universityId)) throw new UniBuddyError('Invalid university selection.');
        const text = String(body || '').trim();
        if (!text || text.length > 5000) throw new UniBuddyError('Posts must contain 1–5,000 characters.');
        return restInsert('ub_posts', { university_id: universityId, author_id: api.auth.currentUser()?.id, kind, body: text, status: 'active' });
      },
      async comment({ universityId, postId, body }) {
        if (!validUuid(universityId) || !validUuid(postId)) throw new UniBuddyError('Invalid post selection.');
        const text = String(body || '').trim();
        if (!text || text.length > 3000) throw new UniBuddyError('Comments must contain 1–3,000 characters.');
        return restInsert('ub_comments', { university_id: universityId, post_id: postId, author_id: api.auth.currentUser()?.id, body: text });
      },
      async listComments(universityId, postIds = []) {
        if (!validUuid(universityId)) throw new UniBuddyError('Invalid university selection.');
        const ids = [...new Set(postIds.filter(validUuid))];
        if (!ids.length) return [];
        return restList('ub_comments', { select: 'id,university_id,post_id,author_id,body,created_at', university_id: `eq.${universityId}`, post_id: valueIn(ids), status: 'eq.active', order: 'created_at.asc', limit: '500' });
      },
      async listReactions(universityId, postIds = []) {
        if (!validUuid(universityId)) throw new UniBuddyError('Invalid university selection.');
        const ids = [...new Set(postIds.filter(validUuid))];
        if (!ids.length) return [];
        return restList('ub_reactions', { select: 'post_id,user_id,reaction', university_id: `eq.${universityId}`, post_id: valueIn(ids), limit: '1000' });
      },
      async toggleReaction({ universityId, postId, reaction = 'like' }) {
        const filters = { university_id: `eq.${universityId}`, post_id: `eq.${postId}`, user_id: `eq.${api.auth.currentUser()?.id}`, reaction: `eq.${reaction}` };
        const found = await restList('ub_reactions', { ...filters, select: 'post_id', limit: '1' });
        if (found.length) return restDelete('ub_reactions', filters);
        return restInsert('ub_reactions', { university_id: universityId, post_id: postId, user_id: api.auth.currentUser()?.id, reaction });
      }
    },
    messaging: {
      async listConversations(universityId) {
        if (!validUuid(universityId)) throw new UniBuddyError('Invalid university selection.');
        return restList('ub_conversations', { select: 'id,university_id,created_by,conversation_type,title,created_at', university_id: `eq.${universityId}`, order: 'created_at.desc', limit: '100' });
      },
      async createConversation({ universityId, participants = [], title = '' }) {
        if (!validUuid(universityId) || participants.some(id => !validUuid(id))) throw new UniBuddyError('Invalid participant selection.');
        return apiRequest('/rest/v1/rpc/ub_create_conversation', { method: 'POST', body: JSON.stringify({ p_university_id: universityId, p_participant_ids: participants, p_title: String(title).slice(0, 160) }) });
      },
      async listMembers(universityId, conversationId) {
        if (!validUuid(universityId) || !validUuid(conversationId)) throw new UniBuddyError('Invalid conversation selection.');
        return restList('ub_conversation_members', { select: 'user_id', university_id: `eq.${universityId}`, conversation_id: `eq.${conversationId}`, limit: '50' });
      },
      async listMessages(universityId, conversationId, limit = 100) {
        if (!validUuid(universityId) || !validUuid(conversationId)) throw new UniBuddyError('Invalid conversation selection.');
        return restList('ub_messages', { select: 'id,university_id,conversation_id,sender_id,body,created_at', university_id: `eq.${universityId}`, conversation_id: `eq.${conversationId}`, order: 'created_at.asc', limit: String(Math.min(Math.max(Number(limit) || 100, 1), 250)) });
      },
      async sendMessage({ universityId, conversationId, body }) {
        if (!validUuid(universityId) || !validUuid(conversationId)) throw new UniBuddyError('Invalid conversation selection.');
        const text = String(body || '').trim();
        if (!text || text.length > 10000) throw new UniBuddyError('Messages must contain 1–10,000 characters.');
        return restInsert('ub_messages', { university_id: universityId, conversation_id: conversationId, sender_id: api.auth.currentUser()?.id, body: text });
      }
    },
    files: {
      async createUpload({ universityId, courseId, assessment, resourceType, title, topic = '', rightsChoice, file, externalUrl = '', batchId = crypto.randomUUID() }) {
        if (!validUuid(universityId) || !validUuid(courseId)) throw new UniBuddyError('Select a valid course.');
        if (!['Mid','Final'].includes(assessment) || !['Handwritten','Slides','Books','Links','Other'].includes(resourceType)) throw new UniBuddyError('Choose a supported assessment and resource type.');
        if (!['own','permission','open_license','link_only'].includes(rightsChoice)) throw new UniBuddyError('Unclear rights cannot be hosted. Resolve permission first or share an authorized source link.');
        const linkOnly = rightsChoice === 'link_only';
        if (resourceType === 'Books' && !linkOnly) throw new UniBuddyError('Books without explicit distribution permission must be shared as an authorized source link.');
        let safeExternalUrl = null;
        if (linkOnly) {
          try { const url = new URL(String(externalUrl)); if (url.protocol !== 'https:' || url.username || url.password) throw new Error(); safeExternalUrl = url.toString(); }
          catch { throw new UniBuddyError('Link-only resources must use a valid HTTPS source URL.'); }
          if (file) throw new UniBuddyError('Do not upload a file when sharing a link-only resource.');
        } else {
          if (typeof File === 'undefined' || !(file instanceof File)) throw new UniBuddyError('Choose one file to upload.');
          if (file.size > 50 * 1024 * 1024) throw new UniBuddyError('Files must be 50 MB or smaller.');
          const allowedMime = ['application/pdf','image/jpeg','image/png','image/webp','text/plain','application/zip','application/x-zip-compressed','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.openxmlformats-officedocument.presentationml.presentation'];
          if (!allowedMime.includes(file.type)) throw new UniBuddyError('This file type is not accepted. Use PDF, supported images, plain text, ZIP, DOCX, or PPTX.');
        }
        if (!validUuid(batchId)) throw new UniBuddyError('Invalid upload batch identifier.');
        const userId = api.auth.currentUser()?.id;
        if (!validUuid(userId)) throw new UniBuddyError('Sign in before uploading.');
        const resourceId = crypto.randomUUID();
        const filename = safeSegment(file?.name || title || 'source-link');
        const path = linkOnly ? null : `${universityId}/${userId}/${resourceId}/${filename}`;
        const lane = ['own','permission','open_license'].includes(rightsChoice) ? 'green' : 'amber';
        const row = { id: resourceId, university_id: universityId, course_id: courseId, owner_id: userId, upload_batch_id: batchId, assessment, resource_type: resourceType, title: String(title || filename).slice(0, 240), topic: String(topic).slice(0, 240), rights_choice: rightsChoice, rights_lane: lane, status: 'pending', storage_path: path, external_url: safeExternalUrl, official: false };
        const [created] = await restInsert('ub_resources', row);
        if (!path) return created;
        try {
          const encoded = path.split('/').map(encodeURIComponent).join('/');
          const response = await fetch(`${projectUrl()}/storage/v1/object/ub-private/${encoded}`, { method: 'POST', headers: { apikey: config.supabaseAnonKey, Authorization: `Bearer ${session?.access_token || ''}`, 'Content-Type': file.type || 'application/octet-stream', 'x-upsert': 'false' }, body: file });
          await parseResponse(response);
          return created;
        } catch (error) {
          try { await restPatch('ub_resources', { id: `eq.${resourceId}`, owner_id: `eq.${userId}` }, { status: 'withdrawn' }); } catch {}
          throw error;
        }
      },
      async signedUrl(storagePath, expiresIn = 120) {
        const parts = String(storagePath || '').split('/');
        if (parts.length < 4 || !validUuid(parts[0]) || !validUuid(parts[1]) || !validUuid(parts[2]) || parts.some(part => !part || part === '.' || part === '..')) {
          throw new UniBuddyError('Invalid private file path.');
        }
        const encoded = parts.map(encodeURIComponent).join('/');
        const result = await apiRequest(`/storage/v1/object/sign/ub-private/${encoded}`, { method: 'POST', body: JSON.stringify({ expiresIn: Math.min(Math.max(Number(expiresIn) || 120, 30), 600) }) });
        return result?.signedURL ? new URL(result.signedURL, projectUrl()).toString() : '';
      }
    },
    async activeMembership(memberships = null) { return selectedMembership(memberships); },
    async selectUniversity(universityId) {
      if (!validUuid(universityId)) throw new UniBuddyError('Choose a valid university membership.');
      const memberships = await activeMemberships();
      if (!memberships.some(m => m.university_id === universityId)) throw new UniBuddyError('That university is not an active membership for this account.', 403, 'membership_required');
      try { sessionStorage.setItem(UNIVERSITY_CONTEXT_KEY, universityId); } catch {}
      window.dispatchEvent(new CustomEvent('ub:tenant-change', { detail: { universityId } }));
      return selectedMembership();
    }
  };
  window.UniBuddy_API = Object.freeze(api);
})();
