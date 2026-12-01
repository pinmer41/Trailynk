requireAdminAuth();

// ORGANIZER MANAGEMENT UI - SIMPLIFIED APPROVAL
// ORGANIZER MANAGEMENT UI - PENDING ORGANIZER
// ORGANIZER MANAGEMENT UI - ACCEPT ORGANIZER
// ORGANIZER MANAGEMENT UI - REJECT ORGANIZER
// ORGANIZER MANAGEMENT UI - ORGANIZER DETAILS
// ORGANIZER MANAGEMENT UI - DELETE ORGANIZER
// ORGANIZER MANAGEMENT UI - SEARCH AND FILTER
// ORGANIZER MANAGEMENT UI - RESPONSIVE DESIGN
const organizerState = {
  organizers: [],
  selectedId: null,
  accountFilter: 'all',
  search: '',
};

function getDisplayName(organizer) {
  const first = organizer.firstname || '';
  const last = organizer.lastname || '';
  const full = `${first} ${last}`.trim();
  return full || organizer.username || organizer.email || 'Unknown organizer';
}

function getInitials(name) {
  return name.split(' ').filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join('') || 'O';
}

function normalizeAccountStatus(raw) {
  const value = (raw || 'pending').toString().toLowerCase();
  if (value === 'approved' || value === 'verified' || value === 'accepted') return 'approved';
  if (value === 'rejected') return 'rejected';
  if (value === 'suspended') return 'suspended';
  return 'pending';
}

function getBadgeConfig(status) {
  const normalized = normalizeAccountStatus(status);
  const map = {
    pending: ['badge-pending', 'Pending'],
    approved: ['badge-verified', 'Accepted'],
    rejected: ['badge-rejected', 'Rejected'],
    suspended: ['badge-rejected', 'Suspended'],
  };
  return map[normalized] || map.pending;
}

function badgeFor(status) {
  const [cls, label] = getBadgeConfig(status);
  return `<span class="badge ${cls}">${label}</span>`;
}

function fmtDate(value) {
  if (!value) return '—';
  const date = new Date(value.replace(' ', 'T'));
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString();
}

function setLoadingState(message = 'Loading organizer data…') {
  const tbody = document.getElementById('organizerRows');
  if (!tbody) return;
  tbody.innerHTML = `<tr><td colspan="6" class="empty-state">${message}</td></tr>`;
}

function setErrorState(message = 'Unable to load organizer data. Please try again.', showRetry = true) {
  const tbody = document.getElementById('organizerRows');
  if (!tbody) return;
  const retryButton = showRetry
    ? '<div class="inline-action"><button type="button" class="btn btn-primary btn-sm" id="retryLoadOrganizersBtn">Retry</button></div>'
    : '';
  tbody.innerHTML = `<tr><td colspan="6" class="empty-state"><div>${message}</div>${retryButton}</td></tr>`;
  if (showRetry) {
    document.getElementById('retryLoadOrganizersBtn')?.addEventListener('click', loadOrganizers);
  }
}

function updateSummary() {
  const total = organizerState.organizers.length;
  const pending = organizerState.organizers.filter((row) => normalizeAccountStatus(row.account_status || row.organizer_status) === 'pending').length;
  const accepted = organizerState.organizers.filter((row) => normalizeAccountStatus(row.account_status || row.organizer_status) === 'approved').length;
  const rejected = organizerState.organizers.filter((row) => normalizeAccountStatus(row.account_status || row.organizer_status) === 'rejected').length;

  const summary = document.getElementById('organizerSummary');
  if (!summary) return;

  summary.innerHTML = `
    <div class="stat-box card"><span class="stat-label">Total Organizers</span><strong>${total}</strong></div>
    <div class="stat-box card"><span class="stat-label">Pending</span><strong>${pending}</strong></div>
    <div class="stat-box card"><span class="stat-label">Accepted</span><strong>${accepted}</strong></div>
    <div class="stat-box card"><span class="stat-label">Rejected</span><strong>${rejected}</strong></div>
  `;
}

function getOrganizerActionButtons(organizer) {
  const accountStatus = normalizeAccountStatus(organizer.account_status || organizer.organizer_status);
  const pending = accountStatus === 'pending';

  const buttons = [
    '<button class="btn btn-outline btn-sm" type="button" onclick="event.stopPropagation(); viewOrganizer(' + organizer.user_id + ');">View</button>',
  ];

  if (pending) {
    buttons.push(
      '<button class="btn btn-primary btn-sm" type="button" onclick="event.stopPropagation(); acceptOrganizer(' + organizer.user_id + ');">Accept</button>',
      '<button class="btn btn-danger btn-sm" type="button" onclick="event.stopPropagation(); rejectOrganizer(' + organizer.user_id + ');">Reject</button>'
    );
  }

  if (!pending) {
    buttons.push('<button class="btn btn-danger btn-sm" type="button" onclick="event.stopPropagation(); openDeleteOrganizer(' + organizer.user_id + ');">Delete</button>');
    return buttons.join('');
  }

  buttons.push('<button class="btn btn-danger btn-sm" type="button" onclick="event.stopPropagation(); openDeleteOrganizer(' + organizer.user_id + ');">Delete</button>');
  return buttons.join('');
}

function renderOrganizerDetails() {
  const organizer = organizerState.organizers.find((item) => item.user_id === organizerState.selectedId) || organizerState.organizers[0] || null;

  const nameEl = document.getElementById('selectedOrganizerName');
  const badgeEl = document.getElementById('selectedOrganizerBadge');
  const emailEl = document.getElementById('detailEmail');
  const usernameEl = document.getElementById('detailUsername');
  const contactEl = document.getElementById('detailContact');
  const accountEl = document.getElementById('detailAccountStatus');
  const createdAtEl = document.getElementById('detailCreatedAt');
  const hikesEl = document.getElementById('detailHikesOrganized');

  if (!organizer) {
    if (nameEl) nameEl.textContent = 'No organizer selected';
    if (badgeEl) badgeEl.className = 'badge badge-pending';
    if (badgeEl) badgeEl.textContent = 'No data';
    if (emailEl) emailEl.textContent = '—';
    if (usernameEl) usernameEl.textContent = '—';
    if (contactEl) contactEl.textContent = '—';
    if (accountEl) accountEl.textContent = '—';
    if (createdAtEl) createdAtEl.textContent = '—';
    if (hikesEl) hikesEl.textContent = '0';
    return;
  }

  const accountStatus = normalizeAccountStatus(organizer.account_status || organizer.organizer_status);
  const badgeClass = accountStatus === 'approved' ? 'badge-verified' : accountStatus === 'rejected' ? 'badge-rejected' : 'badge-pending';
  const badgeText = accountStatus === 'approved' ? 'Accepted' : accountStatus === 'rejected' ? 'Rejected' : 'Pending';

  nameEl.textContent = getDisplayName(organizer);
  badgeEl.className = `badge ${badgeClass}`;
  badgeEl.textContent = badgeText;
  emailEl.textContent = organizer.email || '—';
  usernameEl.textContent = organizer.username || '—';
  contactEl.textContent = organizer.contact_no || '—';
  accountEl.innerHTML = badgeFor(organizer.account_status || organizer.organizer_status || 'pending');
  createdAtEl.textContent = fmtDate(organizer.organizer_requested_at || organizer.created_at);
  hikesEl.textContent = organizer.hikes_organized || 0;

  const detailActions = document.getElementById('detailActions');
  if (!detailActions) return;

  if (accountStatus === 'pending') {
    detailActions.innerHTML = `
      <button class="btn btn-primary" type="button" onclick="acceptOrganizer(${organizer.user_id});">Accept</button>
      <button class="btn btn-danger" type="button" onclick="rejectOrganizer(${organizer.user_id});">Reject</button>
      <button class="btn btn-outline" type="button" onclick="openDeleteOrganizer(${organizer.user_id});">Delete</button>
    `;
    return;
  }

  detailActions.innerHTML = `
    <button class="btn btn-outline" type="button" onclick="viewOrganizer(${organizer.user_id});">View</button>
    <button class="btn btn-danger" type="button" onclick="openDeleteOrganizer(${organizer.user_id});">Delete</button>
  `;
}

function renderRows(rows) {
  const tbody = document.getElementById('organizerRows');
  if (!tbody) return;

  if (rows.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" class="empty-state"><div>No organizers found</div><small>There are currently no organizer accounts matching your search or filter.</small></td></tr>';
    return;
  }

  tbody.innerHTML = rows.map((organizer) => {
    const accountStatus = normalizeAccountStatus(organizer.account_status || organizer.organizer_status);
    const selectedClass = organizer.user_id === organizerState.selectedId ? 'row-selected' : '';
    const initials = getInitials(getDisplayName(organizer));

    return `
      <tr class="${selectedClass}" data-user-id="${organizer.user_id}" onclick="viewOrganizer(${organizer.user_id})">
        <td data-label="Organizer">
          <div class="organizer-identity">
            <span class="organizer-avatar">${initials}</span>
            <div class="organizer-meta">
              <strong>${getDisplayName(organizer)}</strong><br>
              <span class="table-secondary">${organizer.username || '—'}</span>
            </div>
          </div>
        </td>
        <td data-label="Email">${organizer.email || '—'}</td>
        <td data-label="Account Status">${badgeFor(accountStatus)}</td>
        <td data-label="Registered Date">${fmtDate(organizer.organizer_requested_at || organizer.created_at)}</td>
        <td data-label="Actions">
          <div class="action-stack">
            ${getOrganizerActionButtons(organizer)}
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

function applyFilters() {
  const search = organizerState.search.trim().toLowerCase();
  const filtered = organizerState.organizers.filter((organizer) => {
    const accountStatus = normalizeAccountStatus(organizer.account_status || organizer.organizer_status);
    const matchesAccount = organizerState.accountFilter === 'all' || accountStatus === organizerState.accountFilter;
    const haystack = `${getDisplayName(organizer)} ${organizer.username || ''} ${organizer.email || ''}`.toLowerCase();
    const matchesSearch = search === '' || haystack.includes(search);
    return matchesAccount && matchesSearch;
  });

  renderRows(filtered);
  if (filtered.length > 0 && !filtered.some((organizer) => organizer.user_id === organizerState.selectedId)) {
    organizerState.selectedId = filtered[0].user_id;
  }
  renderOrganizerDetails();
}

async function loadOrganizers() {
  const tbody = document.getElementById('organizerRows');
  if (tbody) setLoadingState();

  try {
    const data = await Api.get('get_organizer_requests.php');
    if (!data.success) {
      setErrorState('Unable to load organizer data. Please try again.');
      return;
    }

    organizerState.organizers = data.organizers || [];
    if (organizerState.organizers.length > 0 && !organizerState.selectedId) {
      organizerState.selectedId = organizerState.organizers[0].user_id;
    }
    updateSummary();
    applyFilters();
  } catch (error) {
    setErrorState('Unable to load organizer data. Please try again.');
  }
}

function viewOrganizer(userId) {
  organizerState.selectedId = userId;
  renderRows(organizerState.organizers.filter((organizer) => {
    const search = organizerState.search.trim().toLowerCase();
    const accountStatus = normalizeAccountStatus(organizer.account_status || organizer.organizer_status);
    const matchesSearch = !search || `${getDisplayName(organizer)} ${organizer.username || ''} ${organizer.email || ''}`.toLowerCase().includes(search);
    const matchesAccount = organizerState.accountFilter === 'all' || accountStatus === organizerState.accountFilter;
    return matchesSearch && matchesAccount;
  }));
  renderOrganizerDetails();
}

function openDeleteOrganizer(userId) {
  const organizer = organizerState.organizers.find((item) => item.user_id === userId);
  if (!organizer) return;

  const titleEl = document.getElementById('deleteOrganizerTitle');
  const messageEl = document.getElementById('deleteOrganizerMessage');
  const modal = document.getElementById('deleteOrganizerModal');
  const confirmBtn = document.getElementById('confirmDeleteOrganizerBtn');

  titleEl.textContent = `Delete organizer: ${getDisplayName(organizer)}`;
  messageEl.textContent = 'Are you sure you want to delete this organizer account? This action cannot be undone.';
  confirmBtn.dataset.userId = String(userId);
  modal.classList.add('open');
  modal.setAttribute('aria-hidden', 'false');
}

function closeDeleteOrganizerModal() {
  const modal = document.getElementById('deleteOrganizerModal');
  if (!modal) return;
  modal.classList.remove('open');
  modal.setAttribute('aria-hidden', 'true');
}

async function confirmDeleteOrganizer() {
  const confirmBtn = document.getElementById('confirmDeleteOrganizerBtn');
  const userId = Number(confirmBtn.dataset.userId || 0);
  if (!userId) return;

  const organizer = organizerState.organizers.find((item) => item.user_id === userId);
  if (!organizer) {
    closeDeleteOrganizerModal();
    return;
  }

  const data = await Api.postJson('delete_organizer.php', { user_id: userId });
  showToast(data.success ? 'Organizer account deleted successfully.' : 'Unable to delete organizer account. Please try again.', !data.success);

  if (data.success) {
    closeDeleteOrganizerModal();
    await loadOrganizers();
  }
}

// ORGANIZER MANAGEMENT UI - ACCEPT ORGANIZER
// ORGANIZER APPROVAL - ACCEPT ORGANIZER WITHOUT VERIFICATION
async function acceptOrganizer(userId) {
  if (!confirm('Approve this organizer?')) return;
  const data = await Api.postJson('accept_organizer.php', { user_id: userId });
  showToast(data.success ? 'Organizer accepted successfully.' : 'Unable to accept organizer. Please try again.', !data.success);
  if (data.success) {
    await loadOrganizers();
  }
}

// ORGANIZER MANAGEMENT UI - REJECT ORGANIZER
async function rejectOrganizer(userId) {
  if (!confirm('Reject this organizer account?')) return;
  const data = await Api.postJson('reject_organizer.php', { user_id: userId });
  showToast(data.success ? 'Organizer application rejected.' : 'Unable to reject organizer. Please try again.', !data.success);
  if (data.success) {
    await loadOrganizers();
  }
}

document.getElementById('organizerSearch')?.addEventListener('input', (event) => {
  organizerState.search = event.target.value;
  applyFilters();
});

document.getElementById('accountStatusFilter')?.addEventListener('change', (event) => {
  organizerState.accountFilter = event.target.value;
  applyFilters();
});

document.getElementById('refreshOrganizersBtn')?.addEventListener('click', loadOrganizers);
document.getElementById('confirmDeleteOrganizerBtn')?.addEventListener('click', confirmDeleteOrganizer);
loadOrganizers();
