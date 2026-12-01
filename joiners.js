requireAdminAuth();

let hikesCache = [];

function fmtDate(d) {
  if (!d) return '—';
  return new Date(d.replace(' ', 'T')).toLocaleString();
}

function statusBadge(status) {
  const map = {
    Upcoming: 'badge-upcoming',
    Completed: 'badge-completed',
    pending: 'badge-pending',
    accepted: 'badge-accepted',
    rejected: 'badge-rejected',
    approved: 'badge-verified',
  };
  const cls = map[status] || 'badge-pending';
  return `<span class="badge ${cls}">${status}</span>`;
}

async function loadHikes() {
  const tbody = document.getElementById('hikeRows');
  try {
    const data = await Api.get('get_organized_hikes_admin.php');
    if (!data.success) {
      tbody.innerHTML = `<tr><td colspan="6" class="empty-state">${data.message || 'Failed to load'}</td></tr>`;
      return;
    }
    hikesCache = data.hikes || [];
    if (hikesCache.length === 0) {
      tbody.innerHTML = `<tr><td colspan="6" class="empty-state">No organized hikes yet.</td></tr>`;
      return;
    }
    tbody.innerHTML = hikesCache.map((h) => `
      <tr onclick="showHikeDetail(${h.joiner_id})">
        <td data-label="Hike"><b>${h.hike_name}</b>${h.trail_name ? `<br><span class="table-secondary">${h.trail_name}</span>` : ''}</td>
        <td data-label="Organizer">${h.organizer_firstname ?? ''} ${h.organizer_lastname ?? ''}<br><span class="table-secondary">${h.organizer_email ?? ''}</span></td>
        <td data-label="Date">${h.schedule_date}</td>
        <td data-label="Accepted">${h.accepted_count} / ${h.group_size}</td>
        <td data-label="Approval">${statusBadge(h.approval_status)}</td>
        <td data-label="Status">${statusBadge(h.status)}</td>
      </tr>
    `).join('');
  } catch (e) {
    tbody.innerHTML = `<tr><td colspan="6" class="empty-state">Could not reach XAMPP — check Apache and this device's network connection.</td></tr>`;
  }
}

async function showHikeDetail(joinerId) {
  const panel = document.getElementById('detailPanel');
  panel.innerHTML = '<div class="empty-state">Loading…</div>';
  try {
    const data = await Api.get(`get_hike_joiners_admin.php?joiner_id=${joinerId}`);
    if (!data.success) {
      panel.innerHTML = `<div class="empty-state">${data.message || 'Failed to load'}</div>`;
      return;
    }
    const hike = data.hike;
    const joiners = data.joiners || [];

    const rowsHtml = joiners.length
      ? joiners.map((j) => `
          <tr>
            <td data-label="Joiner"><b>${j.firstname} ${j.lastname}</b><br><span class="table-secondary">${j.email}</span></td>
            <td data-label="Status">${statusBadge(j.status)}</td>
            <td data-label="Date Joined">${fmtDate(j.joined_at)}</td>
          </tr>`).join('')
      : `<tr><td colspan="3" class="empty-state">No one has requested to join yet.</td></tr>`;

    panel.innerHTML = `
      <h3 class="detail-title">${hike.hike_name}</h3>
      <p class="page-subtitle detail-subtitle">Organized by ${hike.organizer_firstname ?? ''} ${hike.organizer_lastname ?? ''}</p>
      <div class="table-scroll">
      <table>
        <thead><tr><th>Joiner</th><th>Status</th><th>Date Joined</th></tr></thead>
        <tbody>${rowsHtml}</tbody>
      </table>
      </div>
    `;
  } catch (e) {
    panel.innerHTML = '<div class="empty-state">Network error while loading joiners.</div>';
  }
}

loadHikes();
