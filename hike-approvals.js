requireAdminAuth();

const hikeApprovalState = {
  hikes: [],
  search: '',
  status: 'pending',
  review: null,
};

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[character]));
}

function formatSchedule(value) {
  if (!value) return '—';
  const date = new Date(String(value).replace(' ', 'T'));
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

function approvalBadge(status) {
  const config = {
    pending: ['badge-pending', 'Pending'],
    approved: ['badge-verified', 'Approved'],
    rejected: ['badge-rejected', 'Rejected'],
  }[status] || ['badge-pending', 'Unknown'];
  return `<span class="badge ${config[0]}">${config[1]}</span>`;
}

function organizerName(hike) {
  return `${hike.organizer_firstname || ''} ${hike.organizer_lastname || ''}`.trim() || 'Unknown organizer';
}

function updateHikeSummary(summary) {
  const counts = summary || {
    total: hikeApprovalState.hikes.length,
    pending: hikeApprovalState.hikes.filter((hike) => hike.approval_status === 'pending').length,
    approved: hikeApprovalState.hikes.filter((hike) => hike.approval_status === 'approved').length,
    rejected: hikeApprovalState.hikes.filter((hike) => hike.approval_status === 'rejected').length,
  };
  document.getElementById('hikeApprovalSummary').innerHTML = `
    <div class="stat-box card"><span class="stat-label">Total submissions</span><strong>${counts.total}</strong></div>
    <div class="stat-box card"><span class="stat-label">Pending review</span><strong>${counts.pending}</strong></div>
    <div class="stat-box card"><span class="stat-label">Approved</span><strong>${counts.approved}</strong></div>
    <div class="stat-box card"><span class="stat-label">Rejected</span><strong>${counts.rejected}</strong></div>
  `;
}

function renderHikes() {
  const tbody = document.getElementById('hikeApprovalRows');
  const query = hikeApprovalState.search.trim().toLowerCase();
  const hikes = hikeApprovalState.hikes.filter((hike) => {
    const matchesStatus = hikeApprovalState.status === 'all' || hike.approval_status === hikeApprovalState.status;
    const searchText = [
      hike.hike_name, organizerName(hike), hike.organizer_email, hike.trail_name,
    ].join(' ').toLowerCase();
    return matchesStatus && (!query || searchText.includes(query));
  });

  if (!hikes.length) {
    tbody.innerHTML = '<tr><td colspan="8" class="empty-state">No pending submissions match this search or status.</td></tr>';
    return;
  }

  tbody.innerHTML = hikes.map((hike) => {
    const actions = hike.approval_status === 'pending'
      ? `<button type="button" class="btn btn-outline btn-sm" data-action="details" data-id="${hike.joiner_id}">View details</button>
         <button type="button" class="btn btn-primary btn-sm" data-action="approve" data-id="${hike.joiner_id}">Approve</button>
         <button type="button" class="btn btn-danger btn-sm" data-action="reject" data-id="${hike.joiner_id}">Reject</button>`
      : `<button type="button" class="btn btn-outline btn-sm" data-action="details" data-id="${hike.joiner_id}">View details</button>`;
    return `
      <tr>
        <td data-label="Hike"><strong>${escapeHtml(hike.hike_name)}</strong></td>
        <td data-label="Organizer">${escapeHtml(organizerName(hike))}<br><span class="table-secondary">${escapeHtml(hike.organizer_email || '')}</span></td>
        <td data-label="Trail">${escapeHtml(hike.trail_name || 'Not selected')}</td>
        <td data-label="Schedule">${escapeHtml(formatSchedule(hike.schedule_date))}</td>
        <td data-label="Meeting location">${escapeHtml(hike.meeting_location || '—')}</td>
        <td data-label="Group">${escapeHtml(hike.group_size)}</td>
        <td data-label="Approval">${approvalBadge(hike.approval_status)}</td>
        <td data-label="Actions"><div class="action-stack approval-actions">${actions}</div></td>
      </tr>
    `;
  }).join('');

  tbody.querySelectorAll('[data-action]').forEach((button) => {
    button.addEventListener('click', () => {
      const hike = hikeApprovalState.hikes.find((item) => Number(item.joiner_id) === Number(button.dataset.id));
      if (!hike) return;
      if (button.dataset.action === 'details') openHikeDetails(hike);
      if (button.dataset.action === 'approve') openReviewDialog(hike, 'approved');
      if (button.dataset.action === 'reject') openReviewDialog(hike, 'rejected');
    });
  });
}

function openHikeDetails(hike) {
  const fields = [
    ['Hike name', hike.hike_name],
    ['Approval status', approvalBadge(hike.approval_status), true],
    ['Organizer', organizerName(hike)],
    ['Organizer email', hike.organizer_email],
    ['Organizer contact', hike.organizer_contact],
    ['Selected trail', hike.trail_name],
    ['Trail location', hike.trail_location],
    ['Schedule date and time', formatSchedule(hike.schedule_date)],
    ['Meeting location', hike.meeting_location],
    ['Starting point', hike.starting_point],
    ['Ending point', hike.end_point],
    ['Group size', hike.group_size],
    ['Required items', hike.items],
    ['Additional notes', hike.notes],
    ['Submitted', formatSchedule(hike.created_at)],
    ['Reviewed by', hike.reviewed_by],
    ['Review date', formatSchedule(hike.approval_reviewed_at)],
    ['Rejection reason', hike.approval_rejection_reason],
  ];
  document.getElementById('hikeDetailsTitle').textContent = hike.hike_name || 'Hike details';
  document.getElementById('hikeDetailContent').innerHTML = fields.map(([label, value, isHtml]) => `
    <div class="detail-item">
      <label>${escapeHtml(label)}</label>
      <div>${isHtml ? value : escapeHtml(value || '—')}</div>
    </div>
  `).join('');
  setModalOpen('hikeDetailsModal', true);
}

function openReviewDialog(hike, status) {
  hikeApprovalState.review = { hike, status };
  const isRejecting = status === 'rejected';
  document.getElementById('reviewHikeTitle').textContent = isRejecting ? 'Reject organized hike?' : 'Approve organized hike?';
  document.getElementById('reviewHikeMessage').textContent = isRejecting
    ? `Confirm rejection of “${hike.hike_name}”. The organizer will be notified with the reason.`
    : `Confirm approval of “${hike.hike_name}”. It will become visible in the mobile app.`;
  document.getElementById('rejectionReasonField').hidden = !isRejecting;
  document.getElementById('rejectionReason').value = '';
  document.getElementById('reviewHikeError').textContent = '';
  const confirmButton = document.getElementById('confirmReviewHikeBtn');
  confirmButton.className = `btn ${isRejecting ? 'btn-danger' : 'btn-primary'}`;
  confirmButton.textContent = isRejecting ? 'Reject hike' : 'Approve hike';
  setModalOpen('reviewHikeModal', true);
}

function setModalOpen(id, isOpen) {
  const modal = document.getElementById(id);
  modal.classList.toggle('open', isOpen);
  modal.setAttribute('aria-hidden', String(!isOpen));
}

async function loadHikeApprovals() {
  const tbody = document.getElementById('hikeApprovalRows');
  tbody.innerHTML = '<tr><td colspan="7" class="empty-state">Loading submissions…</td></tr>';
  try {
    const data = await Api.get(`get_hike_approvals.php?status=${encodeURIComponent(hikeApprovalState.status)}`);
    if (!data.success) {
      tbody.innerHTML = `<tr><td colspan="8" class="empty-state">${escapeHtml(data.message || 'Unable to load submissions')}</td></tr>`;
      return;
    }
    hikeApprovalState.hikes = data.hikes || [];
    updateHikeSummary(data.summary);
    renderHikes();
  } catch (error) {
    tbody.innerHTML = '<tr><td colspan="8" class="empty-state">Unable to reach the server. Please refresh and try again.</td></tr>';
  }
}

async function submitReview() {
  const review = hikeApprovalState.review;
  if (!review) return;
  const reason = document.getElementById('rejectionReason').value.trim();
  if (review.status === 'rejected' && !reason) {
    document.getElementById('reviewHikeError').textContent = 'Enter a rejection reason before continuing.';
    return;
  }

  const button = document.getElementById('confirmReviewHikeBtn');
  button.disabled = true;
  try {
    const data = await Api.postJson('review_organized_hike.php', {
      joiner_id: Number(review.hike.joiner_id),
      approval_status: review.status,
      rejection_reason: reason,
    });
    if (!data.success) {
      document.getElementById('reviewHikeError').textContent = data.message || 'Unable to save decision.';
      return;
    }
    setModalOpen('reviewHikeModal', false);
    hikeApprovalState.review = null;
    showToast(data.message || 'Approval decision saved.');
    await loadHikeApprovals();
  } catch (error) {
    document.getElementById('reviewHikeError').textContent = 'Unable to reach the server. Please try again.';
  } finally {
    button.disabled = false;
  }
}

document.getElementById('hikeSearch').addEventListener('input', (event) => {
  hikeApprovalState.search = event.target.value;
  renderHikes();
});
document.getElementById('hikeStatusFilter').addEventListener('change', (event) => {
  hikeApprovalState.status = event.target.value;
  loadHikeApprovals();
});
document.getElementById('refreshHikesBtn').addEventListener('click', loadHikeApprovals);
document.getElementById('confirmReviewHikeBtn').addEventListener('click', submitReview);
document.getElementById('closeHikeDetailsBtn').addEventListener('click', () => setModalOpen('hikeDetailsModal', false));
document.getElementById('dismissHikeDetailsBtn').addEventListener('click', () => setModalOpen('hikeDetailsModal', false));
document.getElementById('closeReviewHikeBtn').addEventListener('click', () => setModalOpen('reviewHikeModal', false));
document.getElementById('cancelReviewHikeBtn').addEventListener('click', () => setModalOpen('reviewHikeModal', false));

loadHikeApprovals();
