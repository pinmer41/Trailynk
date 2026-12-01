requireAdminAuth();

const DEFAULT_CENTER = [11.0833, 122.55]; // Iloilo, matches the Flutter app's default
const map = L.map('map', { zoomControl: false }).setView(DEFAULT_CENTER, 11);

L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
  attribution: '&copy; OpenStreetMap contributors',
  maxZoom: 19,
}).addTo(map);

const trailLayer = L.layerGroup().addTo(map);   // trail geotags + revealed gpx lines
const geotagLayer = L.layerGroup().addTo(map);  // geotagged attraction markers

const blueStartPinIcon = L.divIcon({
  className: '',
  html: `
    <div style="position:relative;width:20px;height:20px;transform:rotate(-45deg);border-radius:50% 50% 50% 0;background:#1E63FF;border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,0.35);">
      <div style="position:absolute;left:50%;top:50%;width:6px;height:6px;border-radius:50%;background:#fff;transform:translate(-50%,-50%);"></div>
    </div>
  `,
  iconSize: [20, 20],
  iconAnchor: [10, 18],
  popupAnchor: [0, -18],
});

const geotagIcon = L.divIcon({
  className: '',
  html: `
    <div style="position:relative;width:22px;height:22px;transform:rotate(-45deg);border-radius:50% 50% 50% 0;background:#F4C542;border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,0.35);">
      <div style="position:absolute;left:50%;top:50%;width:7px;height:7px;border-radius:50%;background:#fff;transform:translate(-50%,-50%);"></div>
    </div>
  `,
  iconSize: [22, 22],
  iconAnchor: [11, 20],
  popupAnchor: [0, -18],
});
const trailIcon = L.divIcon({
  className: '',
  html: '<div style="background:#2D5A27;width:16px;height:16px;border-radius:50%;border:3px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,0.4);"></div>',
  iconSize: [16, 16],
});

let trailsCache = [];
let geotagsCache = [];
let activeTrailMarker = null;
let selectedTrail = null;
let currentLocationMarker = null;

const trailInfoCard = document.getElementById('trailInfoCard');
const trailInfoName = document.getElementById('trailInfoName');
const trailInfoBody = document.getElementById('trailInfoBody');
const closeTrailInfoBtn = document.getElementById('closeTrailInfoBtn');

function hideTrailInfoCard() {
  selectedTrail = null;
  trailInfoCard.classList.add('hidden');
  trailInfoName.textContent = 'Trail';
  trailInfoBody.innerHTML = '';
}

function showTrailInfoCard(trail) {
  if (!trail) return;
  selectedTrail = trail;

  const images = Array.isArray(trail.images) ? trail.images : (trail.image_path ? [trail.image_path] : []);
  const imgsHtml = images.length
    ? `<div class="trail-info-images">${images.map((path) => `<img src="${Api.trailImageUrl(path)}" alt="${escapeHtml(trail.trail_name || 'Trail image')}">`).join('')}</div>`
    : '<div class="trail-info-item"><label>Images</label><div class="value">Not available</div></div>';

  const firstValue = (value) => (value !== null && value !== undefined && String(value).trim() !== '') ? escapeHtml(String(value)) : 'Not available';
  const infoIcon = (icon, label, value, className = '') => `
    <div class="trail-info-item ${className}">
      <span class="trail-info-icon" aria-hidden="true">${icon}</span>
      <div><label>${label}</label><div class="value">${value}</div></div>
    </div>`;

  trailInfoName.textContent = trail.trail_name || 'Trail';
  trailInfoBody.innerHTML = `
    <div class="trail-info-location">${infoIcon('⌖', 'Location', firstValue(trail.location), 'trail-location-item')}</div>
    <div class="trail-info-grid trail-metrics">
      ${infoIcon('⌁', 'Distance', firstValue(trail.distance))}
      ${infoIcon('◷', 'Est. Hiking Time', firstValue(trail.estimated_time))}
      ${infoIcon('▮', 'Difficulty', firstValue(trail.difficulty))}
    </div>
    <div class="trail-info-details">
      ${infoIcon('▲', 'Terrain', firstValue(trail.terrain))}
      ${infoIcon('●', 'Tourist Attraction', firstValue(trail.attraction))}
      ${infoIcon('!', 'Safety Hazards', firstValue(trail.safety_hazards))}
      ${infoIcon('=', 'Description', firstValue(trail.description), 'trail-description-item')}
    </div>
    ${imgsHtml}
    <div class="trail-info-actions">
      <button type="button" class="btn btn-outline" id="trailEditBtn">Edit</button>
      <button type="button" class="btn btn-danger" id="trailDeleteBtn">Delete</button>
    </div>
  `;

  trailInfoCard.classList.remove('hidden');
  document.getElementById('trailEditBtn').addEventListener('click', () => enterTrailEditMode(trail));
  document.getElementById('trailDeleteBtn').addEventListener('click', () => deleteTrail(trail.trail_id));
}

function trailEditField(id, label, value, type = 'text') {
  return `<div class="trail-edit-field"><label for="trail-edit-${id}">${label}</label><input id="trail-edit-${id}" type="${type}" value="${escapeHtml(value || '')}"></div>`;
}

function enterTrailEditMode(trail) {
  trailInfoName.textContent = 'Edit Trail';
  trailInfoBody.innerHTML = `
    <div class="trail-edit-grid">
      ${trailEditField('name', 'Trail Name *', trail.trail_name)}
      ${trailEditField('location', 'Location', trail.location)}
      ${trailEditField('distance', 'Distance', trail.distance)}
      ${trailEditField('estimated_time', 'Estimated Hiking Time', trail.estimated_time)}
      <div class="trail-edit-field"><label for="trail-edit-difficulty">Difficulty *</label><select id="trail-edit-difficulty"><option value="">Select</option><option${trail.difficulty === 'Easy' ? ' selected' : ''}>Easy</option><option${trail.difficulty === 'Moderate' ? ' selected' : ''}>Moderate</option><option${trail.difficulty === 'Difficult' ? ' selected' : ''}>Difficult</option></select></div>
      ${trailEditField('terrain', 'Terrain', trail.terrain)}
      ${trailEditField('attraction', 'Tourist Attraction', trail.attraction)}
      ${trailEditField('safety_hazards', 'Safety Hazards', trail.safety_hazards)}
    </div>
    <div class="trail-edit-field"><label for="trail-edit-description">Description</label><textarea id="trail-edit-description" rows="4">${escapeHtml(trail.description || '')}</textarea></div>
    <div class="trail-edit-field"><label for="trail-edit-images">Replace Trail Images</label><input id="trail-edit-images" type="file" accept=".jpg,.jpeg,.png,.webp" multiple><div class="edit-image-note">Leave empty to keep the current images.</div></div>
    <div class="trail-info-actions">
      <button type="button" class="btn btn-primary" id="trailSaveBtn">Save</button>
      <button type="button" class="btn btn-outline" id="trailCancelEditBtn">Cancel</button>
    </div>
  `;
  document.getElementById('trailSaveBtn').addEventListener('click', () => saveTrailInfo(trail));
  document.getElementById('trailCancelEditBtn').addEventListener('click', () => showTrailInfoCard(trail));
}

async function saveTrailInfo(trail) {
  const formData = new FormData();
  formData.append('trail_id', trail.trail_id);
  const fields = ['name', 'location', 'distance', 'estimated_time', 'terrain', 'attraction', 'safety_hazards'];
  formData.append('trail_name', document.getElementById('trail-edit-name').value.trim());
  fields.slice(1).forEach((field) => formData.append(field === 'name' ? 'trail_name' : field, document.getElementById(`trail-edit-${field}`).value.trim()));
  formData.append('difficulty', document.getElementById('trail-edit-difficulty').value);
  formData.append('description', document.getElementById('trail-edit-description').value.trim());
  Array.from(document.getElementById('trail-edit-images').files || []).forEach((file) => formData.append('trail_images[]', file));

  if (!formData.get('trail_name') || !formData.get('difficulty')) {
    showToast('Trail name and difficulty are required', true);
    return;
  }

  const saveButton = document.getElementById('trailSaveBtn');
  saveButton.disabled = true;
  saveButton.textContent = 'Saving...';
  try {
    const data = await Api.postForm('update_trail.php', formData);
    if (!data.success) { showToast(data.message || 'Save failed', true); return; }
    showToast(data.message || 'Trail updated successfully');
    await loadTrails();
    const refreshed = trailsCache.find((item) => String(item.trail_id) === String(trail.trail_id));
    if (refreshed) showTrailInfoCard(refreshed);
  } catch (error) {
    showToast('Network error while saving trail', true);
  } finally {
    saveButton.disabled = false;
    saveButton.textContent = 'Save';
  }
}

function closeTrailInfoPanel() {
  if (activeTrailMarker) {
    if (activeTrailMarker._trailRouteLayer) {
      trailLayer.removeLayer(activeTrailMarker._trailRouteLayer);
      delete activeTrailMarker._trailRouteLayer;
    }
    if (activeTrailMarker._trailEndMarker) {
      trailLayer.removeLayer(activeTrailMarker._trailEndMarker);
      delete activeTrailMarker._trailEndMarker;
    }
    activeTrailMarker = null;
  }
  hideTrailInfoCard();
}

closeTrailInfoBtn.addEventListener('click', closeTrailInfoPanel);
trailInfoCard.addEventListener('click', (event) => event.stopPropagation());

function parseGpxCoordinates(xmlText) {
  if (!xmlText) return null;

  try {
    const parser = new DOMParser();
    const xml = parser.parseFromString(xmlText, 'application/xml');
    const parseError = xml.querySelector('parsererror');
    if (parseError) {
      return null;
    }

    const trackPoints = Array.from(xml.querySelectorAll('trkpt, rtept'));
    if (!trackPoints.length) {
      return null;
    }

    const coords = trackPoints.map((pt) => {
      const lat = parseFloat(pt.getAttribute('lat'));
      const lng = parseFloat(pt.getAttribute('lon'));
      if (Number.isFinite(lat) && Number.isFinite(lng)) {
        return [lat, lng];
      }
      return null;
    }).filter(Boolean);

    if (!coords.length) {
      return null;
    }

    return {
      start: coords[0],
      end: coords[coords.length - 1],
      all: coords,
    };
  } catch (e) {
    return null;
  }
}

async function getGpxCoordinates(trail) {
  if (!trail || !trail.gpx_path) return null;

  try {
    const gpxUrl = Api.trailGpxUrl(trail.gpx_path);
    if (!gpxUrl) return null;
    const response = await fetch(gpxUrl);
    if (!response.ok) return null;
    const xmlText = await response.text();
    return parseGpxCoordinates(xmlText);
  } catch (e) {
    return null;
  }
}

function createEndMarker(endLatLng) {
  return L.circleMarker(endLatLng, {
    radius: 7,
    color: '#7F1D1D',
    fillColor: '#FF3B30',
    fillOpacity: 1,
    weight: 2,
  });
}

async function revealTrailRoute(trail, bluePinMarker) {
  if (!trail || !trail.gpx_path) return;

  const gpxCoords = await getGpxCoordinates(trail);
  if (!gpxCoords || !gpxCoords.start || !gpxCoords.end) {
    showToast('The GPX file could not be loaded for this trail.', true);
    return;
  }

  const existingRoute = bluePinMarker?._trailRouteLayer;
  const existingEnd = bluePinMarker?._trailEndMarker;

  if (existingRoute) {
    trailLayer.removeLayer(existingRoute);
  }
  if (existingEnd) {
    trailLayer.removeLayer(existingEnd);
  }

  const routeLayer = L.polyline(gpxCoords.all, {
    color: '#1E63FF',
    weight: 4,
    opacity: 0.9,
    lineCap: 'round',
    lineJoin: 'round',
  }).addTo(trailLayer);

  const endMarker = createEndMarker(gpxCoords.end);
  endMarker.addTo(trailLayer);

  bluePinMarker._trailRouteLayer = routeLayer;
  bluePinMarker._trailEndMarker = endMarker;
}

async function toggleTrailSelection(trail, pinMarker) {
  if (activeTrailMarker === pinMarker) {
    if (pinMarker._trailRouteLayer) {
      trailLayer.removeLayer(pinMarker._trailRouteLayer);
      delete pinMarker._trailRouteLayer;
    }
    if (pinMarker._trailEndMarker) {
      trailLayer.removeLayer(pinMarker._trailEndMarker);
      delete pinMarker._trailEndMarker;
    }
    activeTrailMarker = null;
    hideTrailInfoCard();
    return;
  }

  if (activeTrailMarker) {
    if (activeTrailMarker._trailRouteLayer) {
      trailLayer.removeLayer(activeTrailMarker._trailRouteLayer);
      delete activeTrailMarker._trailRouteLayer;
    }
    if (activeTrailMarker._trailEndMarker) {
      trailLayer.removeLayer(activeTrailMarker._trailEndMarker);
      delete activeTrailMarker._trailEndMarker;
    }
  }

  activeTrailMarker = pinMarker;
  showTrailInfoCard(trail);
  await revealTrailRoute(trail, pinMarker);
}

function attachTrailClickHandler(marker, trail) {
  marker.on('click', (event) => {
    L.DomEvent.stopPropagation(event);
    toggleTrailSelection(trail, marker);
  });
  marker._trailId = trail.trail_id;
}

function renderImagePreview(inputEl, previewEl, existingUrls = [], additionalInputEls = []) {
  const files = [
    ...Array.from(inputEl.files || []),
    ...additionalInputEls.flatMap((input) => Array.from(input.files || [])),
  ];
  previewEl.innerHTML = '';

  const urls = existingUrls.slice();
  files.forEach((file) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const wrapper = document.createElement('div');
      wrapper.className = 'image-preview-item';
      wrapper.innerHTML = `<img src="${event.target.result}" alt="Selected preview">`;
      previewEl.appendChild(wrapper);
    };
    reader.readAsDataURL(file);
  });

  if (urls.length) {
    urls.forEach((url) => {
      const wrapper = document.createElement('div');
      wrapper.className = 'image-preview-item';
      wrapper.innerHTML = `<img src="${url}" alt="Existing image">`;
      previewEl.appendChild(wrapper);
    });
  }
}

// ── Load & render trails ─────────────────────────────────────────────────
async function loadTrails() {
  try {
    const data = await Api.get('get_trails.php');
    trailLayer.clearLayers();
    if (!data.success) { showToast(data.message || 'Failed to load trails', true); return; }
    trailsCache = data.trails || [];

    for (const trail of trailsCache) {
      let startLatLng = null;

      if (trail.gpx_path) {
        const gpxCoords = await getGpxCoordinates(trail);
        startLatLng = gpxCoords ? gpxCoords.start : null;
      }

      if (startLatLng) {
        const pinMarker = L.marker(startLatLng, {
          icon: blueStartPinIcon,
          title: trail.trail_name || 'Trail start',
        }).addTo(trailLayer);

        attachTrailClickHandler(pinMarker, trail);
        continue;
      }

      const fallbackLatLng = (trail.latitude && trail.longitude)
        ? [parseFloat(trail.latitude), parseFloat(trail.longitude)]
        : null;

      if (fallbackLatLng) {
        addTrailMarker(trail, fallbackLatLng);
        continue;
      }

      if (!trail.gpx_path) {
        continue;
      }

      addTrailMarker(trail, DEFAULT_CENTER);
    }
  } catch (e) {
    showToast('Could not load trails — check Apache and this device network connection.', true);
  }
}

function addTrailMarker(trail, latlng) {
  const marker = L.marker(latlng, {
    icon: blueStartPinIcon,
    title: trail.trail_name || 'Trail start',
  }).addTo(trailLayer);

  attachTrailClickHandler(marker, trail);
}

// ── Load & render geotags ────────────────────────────────────────────────
async function loadGeotags() {
  try {
    const data = await Api.get('get_geotags.php');
    geotagLayer.clearLayers();
    if (!data.success) { showToast(data.message || 'Failed to load geotags', true); return; }
    geotagsCache = data.geotags || [];

    geotagsCache.forEach((g) => {
      const images = Array.isArray(g.images) ? g.images : (g.image_path ? [g.image_path] : []);
      const img = images.length
        ? `<div class="geotag-popup-images">${images.map((path) => `<img src="${Api.geotagImageUrl(path)}" alt="${escapeHtml(g.name)}">`).join('')}</div>`
        : '<div class="geotag-popup-empty">No images available</div>';
      const popup = `
        <div class="geotag-popup">
          <h3>${escapeHtml(g.name)}</h3>
          ${g.description ? `<div class="geotag-popup-description"><span>Description</span><p>${escapeHtml(g.description)}</p></div>` : ''}
          ${img}
          <div class="popup-actions">
            <button class="btn btn-outline btn-sm" onclick="openEditGeotag(${g.geotag_id})">Edit</button>
            <button class="btn btn-danger btn-sm" onclick="deleteGeotag(${g.geotag_id})">Delete</button>
          </div>
        </div>`;
      L.marker([parseFloat(g.latitude), parseFloat(g.longitude)], { icon: geotagIcon })
        .addTo(geotagLayer)
        .bindPopup(popup);
    });
  } catch (e) {
    showToast('Could not load geotags — check Apache and this device network connection.', true);
  }
}

function escapeHtml(str) {
  const d = document.createElement('div');
  d.textContent = str ?? '';
  return d.innerHTML;
}

// ── Right-click → add geotag at that exact spot ─────────────────────────
map.on('click', closeTrailInfoPanel);
map.on('contextmenu', (e) => {
  openAddGeotag(e.latlng.lat, e.latlng.lng);
});

// ══════════════════════════════════════════════════════════════════════
// TRAIL MODAL
// ══════════════════════════════════════════════════════════════════════
const trailModalOverlay = document.getElementById('trailModalOverlay');
document.getElementById('btnAddTrail').addEventListener('click', () => openAddTrail());

function openAddTrail() {
  document.getElementById('trailModalTitle').textContent = 'Add Trail';
  document.getElementById('trailForm').reset();
  document.getElementById('trail_id').value = '';
  document.getElementById('gpxRequiredMark').style.display = 'inline';
  document.getElementById('existingGpxNote').textContent = '';
  document.getElementById('existingImgNote').textContent = '';
  renderImagePreview(document.getElementById('trail_image'), document.getElementById('trailImagePreview'));
  trailModalOverlay.classList.add('open');
}

function openEditTrail(trailId) {
  const trail = trailsCache.find((t) => String(t.trail_id) === String(trailId));
  if (!trail) return;
  document.getElementById('trailModalTitle').textContent = 'Edit Trail';
  document.getElementById('trail_id').value = trail.trail_id;
  document.getElementById('trail_name').value = trail.trail_name || '';
  document.getElementById('location').value = trail.location || '';
  document.getElementById('distance').value = trail.distance || '';
  document.getElementById('estimated_time').value = trail.estimated_time || '';
  document.getElementById('difficulty').value = trail.difficulty || '';
  document.getElementById('terrain').value = trail.terrain || '';
  document.getElementById('attraction').value = trail.attraction || '';
  document.getElementById('safety_hazards').value = trail.safety_hazards || '';
  document.getElementById('description').value = trail.description || '';
  document.getElementById('gpx_file').value = '';
  document.getElementById('trail_image').value = '';
  renderImagePreview(document.getElementById('trail_image'), document.getElementById('trailImagePreview'), Array.isArray(trail.images) ? trail.images.map((path) => Api.trailImageUrl(path)) : (trail.image_path ? [Api.trailImageUrl(trail.image_path)] : []));
  document.getElementById('gpxRequiredMark').style.display = 'none';
  document.getElementById('existingGpxNote').textContent = trail.gpx_path
    ? `Current file: ${trail.gpx_path} (leave blank to keep it)` : '';
  document.getElementById('existingImgNote').textContent = Array.isArray(trail.images) && trail.images.length
    ? `Current images: ${trail.images.length} uploaded (new selection replaces them)`
    : (trail.image_path ? `Current image: ${trail.image_path} (new selection replaces it)` : '');
  trailModalOverlay.classList.add('open');
}

function closeTrailModal() { trailModalOverlay.classList.remove('open'); }

document.getElementById('trailForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const trailId = document.getElementById('trail_id').value;
  const isEdit = !!trailId;
  const btn = document.getElementById('trailSubmitBtn');

  const fd = new FormData();
  if (isEdit) fd.append('trail_id', trailId);
  fd.append('trail_name', document.getElementById('trail_name').value.trim());
  fd.append('location', document.getElementById('location').value.trim());
  fd.append('distance', document.getElementById('distance').value.trim());
  fd.append('estimated_time', document.getElementById('estimated_time').value.trim());
  fd.append('difficulty', document.getElementById('difficulty').value);
  fd.append('terrain', document.getElementById('terrain').value.trim());
  fd.append('attraction', document.getElementById('attraction').value.trim());
  fd.append('safety_hazards', document.getElementById('safety_hazards').value.trim());
  fd.append('description', document.getElementById('description').value.trim());

  const gpxFile = document.getElementById('gpx_file').files[0];
  const imageFiles = Array.from(document.getElementById('trail_image').files || []);
  if (gpxFile) fd.append('gpx_file', gpxFile);
  imageFiles.forEach((file) => fd.append('trail_images[]', file));

  if (!isEdit && !gpxFile) { showToast('A GPX file is required', true); return; }

  btn.disabled = true; btn.textContent = 'Saving...';
  try {
    const data = await Api.postForm(isEdit ? 'update_trail.php' : 'add_trail.php', fd);
    if (data.success) {
      showToast(data.message || 'Saved');
      closeTrailModal();
      loadTrails();
    } else {
      showToast(data.message || 'Save failed', true);
    }
  } catch (err) {
    showToast('Network error while saving trail', true);
  } finally {
    btn.disabled = false; btn.textContent = 'Save Trail';
  }
});

async function deleteTrail(trailId) {
  if (!confirm('Delete this trail? This cannot be undone.')) return;
  const data = await Api.postJson('delete_trail.php', { trail_id: trailId });
  showToast(data.message || (data.success ? 'Deleted' : 'Delete failed'), !data.success);
  if (data.success) {
    closeTrailInfoPanel();
    await loadTrails();
  }
}

// ══════════════════════════════════════════════════════════════════════
// GEOTAG MODAL
// ══════════════════════════════════════════════════════════════════════
const geotagModalOverlay = document.getElementById('geotagModalOverlay');
let geotagLocationRequestId = 0;

document.getElementById('btnAddGeotag').addEventListener('click', () => openAddGeotag());
document.getElementById('btnUseCurrentLocation').addEventListener('click', () => setGeotagToCurrentLocation());

function setGeotagToCurrentLocation() {
  const requestId = ++geotagLocationRequestId;
  const status = document.getElementById('geotagLocationStatus');
  const secureHelp = document.getElementById('geotagSecureHelp');
  const secureContext = window.isSecureContext;
  let permissionState = navigator.permissions ? 'checking' : 'unavailable';
  let locationResult = 'Requesting the phone/device position...';
  const renderLocationDiagnostics = () => {
    status.textContent = `Website URL: ${window.location.href}\nSecure context: ${window.isSecureContext}\nGeolocation permission state: ${permissionState}\n${locationResult}`;
  };
  secureHelp.hidden = secureContext;
  renderLocationDiagnostics();

  if (navigator.permissions) {
    navigator.permissions.query({ name: 'geolocation' })
      .then((permission) => {
        if (requestId !== geotagLocationRequestId || !geotagModalOverlay.classList.contains('open')) return;
        permissionState = permission.state;
        renderLocationDiagnostics();
      })
      .catch((error) => {
        if (requestId !== geotagLocationRequestId || !geotagModalOverlay.classList.contains('open')) return;
        permissionState = `query failed: ${error.message}`;
        renderLocationDiagnostics();
      });
  }

  if (!navigator.geolocation) {
    locationResult = secureContext
      ? 'This browser does not provide the Geolocation API.'
      : 'No location result: Chrome requires HTTPS for geolocation on a LAN IP.';
    renderLocationDiagnostics();
    showToast(locationResult, true);
    return;
  }

  navigator.geolocation.getCurrentPosition(
    (position) => {
      if (requestId !== geotagLocationRequestId || !geotagModalOverlay.classList.contains('open')) return;
      const latitude = position.coords.latitude;
      const longitude = position.coords.longitude;
      document.getElementById('geo_lat').value = latitude.toFixed(7);
      document.getElementById('geo_lng').value = longitude.toFixed(7);
      const latlng = [latitude, longitude];
      if (!currentLocationMarker) {
        currentLocationMarker = L.circleMarker(latlng, {
          radius: 9,
          color: '#ffffff',
          weight: 3,
          fillColor: '#1565c0',
          fillOpacity: 1,
        }).addTo(map).bindPopup('Your device location');
      } else {
        currentLocationMarker.setLatLng(latlng);
      }
      map.setView(latlng, Math.max(map.getZoom(), 15));
      locationResult = `Phone/device location received successfully.\nLatitude: ${latitude.toFixed(7)}\nLongitude: ${longitude.toFixed(7)}\nAccuracy: ${Math.round(position.coords.accuracy)} m`;
      renderLocationDiagnostics();
    },
    (error) => {
      if (requestId !== geotagLocationRequestId || !geotagModalOverlay.classList.contains('open')) return;
      const errorTypes = {
        1: 'PERMISSION_DENIED',
        2: 'POSITION_UNAVAILABLE',
        3: 'TIMEOUT',
      };
      const errorType = errorTypes[error.code] || 'UNKNOWN_ERROR';
      const errorMessage = error.message || 'No browser error message was provided.';
      let explanation = '';
      if (!window.isSecureContext) {
        explanation = 'Chrome requires a secure context for geolocation. This HTTP LAN IP is not secure; open the HTTPS page and trust its development certificate.';
      } else if (error.code === 1) {
        explanation = 'The browser rejected this origin’s request. Code 1 alone does not prove that Android Location is off or that permission is permanently denied; check Chrome site permission, Android app-level permission, and browser policy.';
      } else if (error.code === 2) {
        explanation = 'The device could not determine a position; verify that device location services are available.';
      } else if (error.code === 3) {
        explanation = 'The device did not return a position before the request timed out.';
      }
      locationResult = `Geolocation error code: ${error.code} (${errorType})\nGeolocation error message: ${errorMessage}${explanation ? `\n${explanation}` : ''}`;
      renderLocationDiagnostics();
      showToast(`Could not get location: ${errorType} (code ${error.code}).`, true);
    },
    { enableHighAccuracy: true, maximumAge: 0, timeout: 30000 }
  );
}

function openAddGeotag(lat, lng) {
  document.getElementById('geotagModalTitle').textContent = 'Add Geotagged Location';
  document.getElementById('geotagForm').reset();
  document.getElementById('geotag_id').value = '';
  geotagLocationRequestId++;
  const locationStatus = document.getElementById('geotagLocationStatus');
  if (Number.isFinite(lat) && Number.isFinite(lng)) {
    document.getElementById('geo_lat').value = lat.toFixed(7);
    document.getElementById('geo_lng').value = lng.toFixed(7);
    locationStatus.textContent = 'Using the location selected on the map.';
  } else {
    document.getElementById('geo_lat').value = '';
    document.getElementById('geo_lng').value = '';
    locationStatus.textContent = '';
  }
  document.getElementById('existingGeoImgNote').textContent = '';
  renderImagePreview(document.getElementById('geo_image'), document.getElementById('geotagImagePreview'));
  geotagModalOverlay.classList.add('open');
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) setGeotagToCurrentLocation();
}

function openEditGeotag(geotagId) {
  const g = geotagsCache.find((x) => String(x.geotag_id) === String(geotagId));
  if (!g) return;
  geotagLocationRequestId++;
  document.getElementById('geotagModalTitle').textContent = 'Edit Geotagged Location';
  document.getElementById('geotag_id').value = g.geotag_id;
  document.getElementById('geo_lat').value = g.latitude;
  document.getElementById('geo_lng').value = g.longitude;
  document.getElementById('geo_name').value = g.name || '';
  document.getElementById('geo_description').value = g.description || '';
  document.getElementById('geo_image').value = '';
  document.getElementById('geo_camera_image').value = '';
  document.getElementById('geotagLocationStatus').textContent = 'Using the saved geotag location.';
  renderImagePreview(document.getElementById('geo_image'), document.getElementById('geotagImagePreview'), Array.isArray(g.images) ? g.images.map((path) => Api.geotagImageUrl(path)) : (g.image_path ? [Api.geotagImageUrl(g.image_path)] : []));
  document.getElementById('existingGeoImgNote').textContent = Array.isArray(g.images) && g.images.length
    ? `Current images: ${g.images.length} uploaded (new selection replaces them)`
    : (g.image_path ? `Current image: ${g.image_path} (new selection replaces it)` : '');
  geotagModalOverlay.classList.add('open');
}

function closeGeotagModal() {
  geotagLocationRequestId++;
  geotagModalOverlay.classList.remove('open');
}

document.getElementById('geotagForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const geotagId = document.getElementById('geotag_id').value;
  const isEdit = !!geotagId;
  const btn = document.getElementById('geotagSubmitBtn');

  const fd = new FormData();
  if (isEdit) fd.append('geotag_id', geotagId);
  fd.append('name', document.getElementById('geo_name').value.trim());
  fd.append('description', document.getElementById('geo_description').value.trim());
  fd.append('latitude', document.getElementById('geo_lat').value);
  fd.append('longitude', document.getElementById('geo_lng').value);
  const latitudeValue = String(fd.get('latitude') || '').trim();
  const longitudeValue = String(fd.get('longitude') || '').trim();
  const latitude = Number(latitudeValue);
  const longitude = Number(longitudeValue);
  if (!fd.get('name')) {
    showToast('Location name is required.', true);
    return;
  }
  if (!latitudeValue || !longitudeValue ||
      !Number.isFinite(latitude) || latitude < -90 || latitude > 90 ||
      !Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
    showToast('Select a valid map location or use your current location before saving.', true);
    return;
  }
  const imageFiles = [
    ...Array.from(document.getElementById('geo_image').files || []),
    ...Array.from(document.getElementById('geo_camera_image').files || []),
  ];
  imageFiles.forEach((file) => fd.append('geotag_images[]', file));

  btn.disabled = true; btn.textContent = 'Saving...';
  try {
    const data = await Api.postForm(isEdit ? 'update_geotag.php' : 'add_geotag.php', fd);
    if (data.success) {
      showToast(data.message || 'Saved');
      closeGeotagModal();
      loadGeotags();
    } else {
      showToast(data.message || 'Save failed', true);
    }
  } catch (err) {
    showToast('Network error while saving location', true);
  } finally {
    btn.disabled = false; btn.textContent = 'Save Location';
  }
});

async function deleteGeotag(geotagId) {
  if (!confirm('Delete this geotagged location?')) return;
  const data = await Api.postJson('delete_geotag.php', { geotag_id: geotagId });
  showToast(data.message || (data.success ? 'Deleted' : 'Delete failed'), !data.success);
  if (data.success) loadGeotags();
}

document.getElementById('trail_image').addEventListener('change', (e) => {
  renderImagePreview(e.target, document.getElementById('trailImagePreview'));
});

document.getElementById('geo_image').addEventListener('change', (e) => {
  renderImagePreview(e.target, document.getElementById('geotagImagePreview'), [], [
    document.getElementById('geo_camera_image'),
  ]);
});

document.getElementById('btnCaptureGeotagPhoto').addEventListener('click', () => {
  document.getElementById('geo_camera_image').click();
});

document.getElementById('geo_camera_image').addEventListener('change', (e) => {
  renderImagePreview(document.getElementById('geo_image'), document.getElementById('geotagImagePreview'), [], [e.target]);
});

// ── Init ─────────────────────────────────────────────────────────────────
loadTrails();
loadGeotags();
