(() => {
  'use strict';
  const api = window.UniBuddy_API;
  const $ = id => document.getElementById(id);
  const page = location.pathname.split('/').pop().replace(/\.html?$/, '');
  const setStatus = (id, text, kind = '') => {
    const node = $(id); if (!node) return;
    node.textContent = text; node.className = `feature-connection-status${kind ? ` ${kind}` : ''}`;
  };
  const disableForm = form => form?.querySelectorAll('input,textarea,select,button').forEach(control => { control.disabled = true; });
  const enableForm = form => form?.querySelectorAll('input,textarea,select,button').forEach(control => { control.disabled = false; });
  const addLink = (target, href, text) => {
    const old = target?.parentElement?.querySelector('.feature-action-link'); old?.remove();
    if (!target) return;
    const link = document.createElement('a'); link.className = 'button secondary feature-action-link'; link.href = href; link.textContent = text; target.after(link);
  };
  const escText = value => String(value ?? '');
  const dateLabel = value => { const date = new Date(value); return Number.isNaN(date.valueOf()) ? '' : date.toLocaleString(); };

  async function addUniversitySwitcher(statusId, memberships, selected) {
    if (memberships.length < 2) return;
    const status = $(statusId);
    if (!status) return;
    let universities = [];
    try { universities = await api.universities.verified(); } catch {}
    const names = new Map(universities.map(row => [row.id, row.name]));
    const label = document.createElement('label');
    label.className = 'tenant-context';
    label.append(document.createTextNode('University context'));
    const select = document.createElement('select');
    select.setAttribute('aria-label', 'Choose the active university context');
    memberships.forEach(membership => {
      const option = document.createElement('option');
      option.value = membership.university_id;
      option.textContent = names.get(membership.university_id) || `University · ${membership.university_id.slice(0, 8)}`;
      if (membership.university_id === selected.university_id) option.selected = true;
      select.append(option);
    });
    select.addEventListener('change', async () => {
      select.disabled = true;
      try {
        await api.selectUniversity(select.value);
        location.reload();
      } catch (error) {
        setStatus(statusId, `University context was not changed: ${error.message}`, 'error');
        select.disabled = false;
      }
    });
    label.append(select);
    status.after(label);
  }

  async function resolveMembership(statusId) {
    if (!api?.configured()) { setStatus(statusId, 'Backend is not configured. No posts or messages are saved or sent from this preview.', 'warning'); addLink($(statusId), 'login.html', 'Account setup'); return null; }
    if (!api.auth.currentUser()) { setStatus(statusId, 'Sign in with an approved university account to continue.'); addLink($(statusId), 'login.html', 'Sign in'); return null; }
    try {
      const memberships = await api.memberships.active();
      const membership = await api.activeMembership(memberships);
      if (!membership) { setStatus(statusId, 'Your account has no approved university membership. Submit an access request and wait for a trusted reviewer.'); addLink($(statusId), 'login.html', 'Request university access'); return null; }
      await addUniversitySwitcher(statusId, memberships, membership);
      return membership;
    } catch (error) { setStatus(statusId, `Could not verify university access: ${error.message}`, 'error'); return null; }
  }

  async function initCommunity() {
    const form = $('postComposer'); disableForm(form); $('refreshFeed').disabled = true;
    const membership = await resolveMembership('communityStatus');
    if (!membership) return;
    const currentUser = api.auth.currentUser();
    setStatus('communityStatus', `Connected to the approved ${membership.role} membership. Feed content is restricted to this university. Reports and human moderation are not connected yet.`, 'success');
    enableForm(form); $('refreshFeed').disabled = false;
    async function loadFeed() {
      const feed = $('socialFeed'); feed.setAttribute('aria-busy', 'true');
      try {
        const [posts, members] = await Promise.all([
          api.community.listPosts(membership.university_id),
          api.directory.members(membership.university_id)
        ]);
        const memberNames = new Map(members.map(m => [m.user_id, m.full_name || 'University member']));
        // Load comments/reactions for the records in this page after their IDs are known.
        const ids = posts.map(post => post.id);
        const [postComments, postReactions] = await Promise.all([
          api.community.listComments(membership.university_id, ids),
          api.community.listReactions(membership.university_id, ids)
        ]);
        const byPostComments = new Map(), byPostReactions = new Map();
        postComments.forEach(comment => { const rows = byPostComments.get(comment.post_id) || []; rows.push(comment); byPostComments.set(comment.post_id, rows); });
        postReactions.forEach(reaction => { const rows = byPostReactions.get(reaction.post_id) || []; rows.push(reaction); byPostReactions.set(reaction.post_id, rows); });
        feed.replaceChildren();
        if (!posts.length) { const empty = document.createElement('p'); empty.className = 'panel muted'; empty.textContent = 'No approved-university posts yet. Start with a helpful study question or update.'; feed.append(empty); return; }
        posts.forEach(post => {
          const article = document.createElement('article'); article.className = 'panel social-post';
          const header = document.createElement('header');
          const author = document.createElement('strong'); author.textContent = post.author?.full_name || memberNames.get(post.author_id) || 'University member';
          const meta = document.createElement('span'); meta.className = 'post-meta'; meta.textContent = `${post.kind} · ${dateLabel(post.created_at)}`;
          header.append(author, meta);
          const body = document.createElement('p'); body.textContent = post.body;
          const actions = document.createElement('div'); actions.className = 'post-actions';
          const currentReactions = byPostReactions.get(post.id) || [];
          const likeButton = document.createElement('button'); likeButton.type = 'button'; likeButton.className = 'button secondary'; likeButton.textContent = `Like · ${currentReactions.filter(r => r.reaction === 'like').length}`;
          likeButton.setAttribute('aria-pressed', String(currentReactions.some(r => r.user_id === currentUser.id && r.reaction === 'like')));
          likeButton.addEventListener('click', async () => { likeButton.disabled = true; try { await api.community.toggleReaction({ universityId: membership.university_id, postId: post.id }); await loadFeed(); } catch (e) { setStatus('communityStatus', `Reaction was not saved: ${e.message}`, 'error'); likeButton.disabled = false; } });
          actions.append(likeButton);
          const commentWrap = document.createElement('div'); commentWrap.className = 'comment-list';
          (byPostComments.get(post.id) || []).forEach(comment => { const line = document.createElement('p'); line.className = 'comment'; const name = document.createElement('strong'); name.textContent = `${memberNames.get(comment.author_id) || 'Member'}: `; line.append(name, document.createTextNode(comment.body)); commentWrap.append(line); });
          const commentForm = document.createElement('form'); commentForm.className = 'comment-form'; commentForm.dataset.postId = post.id;
          const input = document.createElement('input'); input.required = true; input.maxLength = 3000; input.setAttribute('aria-label', 'Write a comment'); input.placeholder = 'Add a helpful comment';
          const submit = document.createElement('button'); submit.type = 'submit'; submit.className = 'button secondary'; submit.textContent = 'Comment';
          commentForm.append(input, submit);
          article.append(header, body, actions, commentWrap, commentForm); feed.append(article);
        });
      } catch (error) { feed.replaceChildren(); const failure = document.createElement('p'); failure.className = 'panel'; failure.textContent = `The feed could not load: ${error.message}`; feed.append(failure); }
      finally { feed.setAttribute('aria-busy', 'false'); }
    }
    $('refreshFeed').addEventListener('click', loadFeed);
    form.addEventListener('submit', async event => {
      event.preventDefault(); const button = $('publishPost'); button.disabled = true;
      try { await api.community.createPost({ universityId: membership.university_id, kind: 'text', body: $('postText').value }); $('postText').value = ''; setStatus('communityStatus', 'Post submitted to this university feed.', 'success'); await loadFeed(); }
      catch (error) { setStatus('communityStatus', `Post was not saved: ${error.message}`, 'error'); }
      finally { button.disabled = false; }
    });
    $('socialFeed').addEventListener('submit', async event => {
      const commentForm = event.target.closest('form[data-post-id]'); if (!commentForm) return;
      event.preventDefault(); const input = commentForm.querySelector('input'); const submit = commentForm.querySelector('button'); submit.disabled = true;
      try { await api.community.comment({ universityId: membership.university_id, postId: commentForm.dataset.postId, body: input.value }); await loadFeed(); }
      catch (error) { setStatus('communityStatus', `Comment was not saved: ${error.message}`, 'error'); submit.disabled = false; }
    });
    await loadFeed();
  }

  async function initMessages() {
    const startForm = $('startConversationForm'), composer = $('messageComposer');
    disableForm(startForm); disableForm(composer); $('refreshConversations').disabled = true; $('refreshMessages').disabled = true;
    const membership = await resolveMembership('messagesStatus');
    if (!membership) return;
    const currentUser = api.auth.currentUser();
    setStatus('messagesStatus', 'University membership verified. Messages are stored privately by the backend. Use Refresh to check for new messages; realtime delivery and attachments are not configured.', 'success');
    let directory = []; let activeConversation = null;
    try { directory = await api.directory.members(membership.university_id); }
    catch (error) { setStatus('messagesStatus', `University directory unavailable: ${error.message}`, 'error'); return; }
    const select = $('memberSelect'); select.replaceChildren(new Option('Choose a university member', ''));
    directory.filter(member => member.user_id !== currentUser.id).forEach(member => select.add(new Option(member.full_name || 'University member', member.user_id)));
    const availableMembers = directory.filter(member => member.user_id !== currentUser.id);
    select.disabled = availableMembers.length === 0;
    enableForm(startForm); select.disabled = availableMembers.length === 0; $('startConversation').disabled = availableMembers.length === 0; $('refreshConversations').disabled = false;
    const nameById = new Map(directory.map(m => [m.user_id, m.full_name || 'University member']));
    async function loadConversations() {
      const list = $('conversationList'); list.replaceChildren();
      try {
        const conversations = await api.messaging.listConversations(membership.university_id);
        if (!conversations.length) { const empty = document.createElement('p'); empty.className = 'muted'; empty.textContent = 'No conversations yet. Choose a member to start one.'; list.append(empty); return; }
        conversations.forEach(conversation => {
          const button = document.createElement('button'); button.type = 'button'; button.className = 'conversation-item';
          button.dataset.conversationId = conversation.id;
          button.textContent = conversation.title || (conversation.conversation_type === 'group' ? 'Study group' : 'Direct conversation');
          button.setAttribute('aria-current', String(activeConversation === conversation.id));
          button.addEventListener('click', () => openConversation(conversation)); list.append(button);
        });
        if (!activeConversation && conversations[0]) await openConversation(conversations[0]);
      } catch (error) { const fail = document.createElement('p'); fail.className = 'muted'; fail.textContent = `Conversations could not load: ${error.message}`; list.append(fail); }
    }
    async function openConversation(conversation) {
      activeConversation = conversation.id;
      $('conversationTitle').textContent = conversation.title || (conversation.conversation_type === 'group' ? 'Study group' : 'Direct conversation');
      $('refreshMessages').disabled = false; $('messageText').disabled = false; $('sendMessage').disabled = false;
      $('conversationList').querySelectorAll('.conversation-item').forEach(button => button.setAttribute('aria-current', String(button.dataset.conversationId === activeConversation)));
      await loadMessages();
    }
    async function loadMessages() {
      if (!activeConversation) return;
      const box = $('messageLog'); box.setAttribute('aria-busy', 'true');
      try {
        const [messages, members] = await Promise.all([
          api.messaging.listMessages(membership.university_id, activeConversation),
          api.messaging.listMembers(membership.university_id, activeConversation)
        ]);
        // Only names from this approved tenant's minimal directory are rendered.
        members.forEach(member => { if (!nameById.has(member.user_id)) nameById.set(member.user_id, 'University member'); });
        box.replaceChildren();
        if (!messages.length) { const empty = document.createElement('p'); empty.className = 'muted'; empty.textContent = 'No messages yet. Start the conversation with a helpful note.'; box.append(empty); return; }
        messages.forEach(message => {
          const bubble = document.createElement('div'); bubble.className = `message-bubble${message.sender_id === currentUser.id ? ' mine' : ''}`;
          bubble.append(document.createTextNode(message.body)); const meta = document.createElement('small'); meta.textContent = `${message.sender_id === currentUser.id ? 'You' : nameById.get(message.sender_id) || 'University member'} · ${dateLabel(message.created_at)}`;
          bubble.append(meta); box.append(bubble);
        });
        box.scrollTop = box.scrollHeight;
      } catch (error) { box.replaceChildren(); const fail = document.createElement('p'); fail.className = 'muted'; fail.textContent = `Messages could not load: ${error.message}`; box.append(fail); }
      finally { box.setAttribute('aria-busy', 'false'); }
    }
    $('refreshConversations').addEventListener('click', loadConversations);
    $('refreshMessages').addEventListener('click', loadMessages);
    startForm.addEventListener('submit', async event => {
      event.preventDefault(); const button = $('startConversation'); button.disabled = true;
      try {
        const memberId = select.value;
        if (!memberId) throw new Error('Choose a university member first.');
        const title = nameById.get(memberId) || 'Direct conversation';
        const id = await api.messaging.createConversation({ universityId: membership.university_id, participants: [memberId], title });
        activeConversation = typeof id === 'string' ? id.replace(/^"|"$/g, '') : id;
        await loadConversations();
        const chosen = [...$('conversationList').querySelectorAll('.conversation-item')].find(item => item.textContent === title);
        if (chosen) chosen.click();
        $('startConversationNote').textContent = 'Private conversation created.';
      } catch (error) { $('startConversationNote').textContent = `Could not start conversation: ${error.message}`; }
      finally { button.disabled = false; }
    });
    composer.addEventListener('submit', async event => {
      event.preventDefault(); if (!activeConversation) { $('messageNote').textContent = 'Choose a conversation first.'; return; }
      const button = $('sendMessage'); button.disabled = true;
      try { await api.messaging.sendMessage({ universityId: membership.university_id, conversationId: activeConversation, body: $('messageText').value }); $('messageText').value = ''; $('messageNote').textContent = 'Message sent.'; await loadMessages(); }
      catch (error) { $('messageNote').textContent = `Message was not sent: ${error.message}`; }
      finally { button.disabled = false; }
    });
    await loadConversations();
  }

  if (page === 'community') initCommunity();
  if (page === 'messages') initMessages();
})();
