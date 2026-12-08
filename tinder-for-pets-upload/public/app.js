const state = {
  users: [],
  shelters: [],
  breeds: [],
  pets: [],
  deck: [],
  queries: [],
};

const SPECIES_EMOJI = {
  Dog: '🐶',
  Cat: '🐱',
  Rabbit: '🐰',
  Bird: '🦜',
  Other: '🐾',
};

function showToast(message, isError = false) {
  const el = document.getElementById('toast');
  el.textContent = message;
  el.className = isError ? 'toast toast-error' : 'toast';
  setTimeout(() => el.classList.add('hidden'), 3600);
}

async function api(url, options = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

function escapeHtml(value) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ---------------------------------------------------------------------------
// Navigation & Health
// ---------------------------------------------------------------------------
document.querySelectorAll('.tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
    document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(`tab-${btn.dataset.tab}`).classList.add('active');
  });
});

async function checkHealthAndStats() {
  const badge = document.getElementById('db-status');
  try {
    const health = await api('/api/health');
    if (health.database !== 'connected') {
      throw new Error(health.error || 'Database not connected');
    }
    badge.textContent = health.engine === 'sqlite' ? 'SQLite DB Connected (Auto)' : 'MySQL Connected';
    badge.className = 'status-pill status-ok';

    const stats = await api('/api/stats');
    document.getElementById('stat-available').textContent = stats.availablePets ?? 0;
    document.getElementById('stat-matches').textContent = stats.totalMatches ?? 0;
    document.getElementById('stat-pending').textContent = stats.pendingApplications ?? 0;
    document.getElementById('stat-adoptions').textContent = stats.completedAdoptions ?? 0;
    document.getElementById('stat-rating').textContent = stats.avgRating ? `${stats.avgRating} ★` : 'N/A';
  } catch (err) {
    badge.textContent = 'MySQL Disconnected';
    badge.className = 'status-pill status-err';
    showToast(`Database error: ${err.message}`, true);
  }
}

// ---------------------------------------------------------------------------
// Load Reference Data (Users, Shelters, Breeds)
// ---------------------------------------------------------------------------
async function loadReferenceData() {
  const [users, shelters, breeds] = await Promise.all([
    api('/api/users'),
    api('/api/shelters'),
    api('/api/breeds'),
  ]);
  state.users = users;
  state.shelters = shelters;
  state.breeds = breeds;

  const activeSel = document.getElementById('active-user-select');
  const prevUser = activeSel.value;
  activeSel.innerHTML = users
    .map((u) => `<option value="${u.user_id}">${escapeHtml(u.full_name)} (${escapeHtml(u.city)} • Pref: ${escapeHtml(u.preferred_species)})</option>`)
    .join('');
  if (prevUser && users.some((u) => String(u.user_id) === prevUser)) {
    activeSel.value = prevUser;
  }

  const matchFilter = document.getElementById('matches-user-filter');
  matchFilter.innerHTML = `<option value="">All Adopters</option>` +
    users.map((u) => `<option value="${u.user_id}">${escapeHtml(u.full_name)}</option>`).join('');

  document.getElementById('pet-shelter').innerHTML = shelters
    .map((s) => `<option value="${s.shelter_id}">${escapeHtml(s.shelter_name)} (${escapeHtml(s.city)})</option>`)
    .join('');

  document.getElementById('pet-breed').innerHTML = breeds
    .map((b) => `<option value="${b.breed_id}">${escapeHtml(b.species)} — ${escapeHtml(b.breed_name)} (${escapeHtml(b.size_category)})</option>`)
    .join('');

  renderUsersTable();
  renderSheltersTable();
}

// ---------------------------------------------------------------------------
// Discover & Swipe Deck
// ---------------------------------------------------------------------------
async function loadDiscoverDeck() {
  const userId = document.getElementById('active-user-select').value;
  if (!userId) return;
  const species = document.getElementById('discover-species').value;
  const size = document.getElementById('discover-size').value;
  const params = new URLSearchParams({ species, size });
  state.deck = await api(`/api/discover/${userId}?${params}`);
  renderSwipeCard();
}

function renderSwipeCard() {
  const card = document.getElementById('swipe-card');
  if (!state.deck.length) {
    card.innerHTML = `
      <div class="pet-body" style="text-align:center; padding: 40px 20px;">
        <div style="font-size:3rem;">🎉</div>
        <h3>No more unswiped pets match these filters!</h3>
        <p class="hint">Try changing filters, switching the active adopter, or clicking "Reset Passed Pets".</p>
      </div>
    `;
    return;
  }

  const pet = state.deck[0];
  const emoji = SPECIES_EMOJI[pet.species] || '🐾';
  card.innerHTML = `
    <div class="pet-banner">
      <span class="pet-fee-badge">₹${Number(pet.adoption_fee).toFixed(0)} Fee</span>
      <span class="pet-emoji">${emoji}</span>
      <span class="badge badge-blue">${escapeHtml(pet.species)} • ${escapeHtml(pet.breed_name)}</span>
    </div>
    <div class="pet-body">
      <div class="pet-title-row">
        <h3>${escapeHtml(pet.pet_name)}, ${pet.age_months}m</h3>
        <span class="hint">${escapeHtml(pet.gender)} • ${pet.weight_kg} kg</span>
      </div>
      <p class="hint" style="margin:4px 0 8px;">${escapeHtml(pet.shelter_name)} • ${escapeHtml(pet.shelter_city)}, ${escapeHtml(pet.shelter_state)}</p>
      <p style="margin:0 0 10px;">${escapeHtml(pet.description || 'Friendly companion looking for a loving home.')}</p>
      <div class="badge-row">
        <span class="badge">${escapeHtml(pet.size_category)} Size</span>
        <span class="badge">${escapeHtml(pet.care_level)} Care</span>
        <span class="badge ${pet.vaccinated ? 'badge-green' : 'badge-amber'}">${pet.vaccinated ? '✓ Vaccinated' : 'Not Vaccinated'}</span>
        <span class="badge ${pet.neutered_spayed ? 'badge-green' : 'badge-amber'}">${pet.neutered_spayed ? '✓ Neutered/Spayed' : 'Intact'}</span>
        ${pet.microchipped ? '<span class="badge badge-green">✓ Microchipped</span>' : ''}
        ${pet.good_with_kids ? '<span class="badge">Kid-Friendly</span>' : ''}
        ${pet.special_needs ? `<span class="badge badge-red">Special Needs: ${escapeHtml(pet.special_needs)}</span>` : ''}
      </div>
      ${pet.health_notes ? `<p class="hint" style="margin:6px 0 0;"><strong>Vet Note:</strong> ${escapeHtml(pet.health_notes)}</p>` : ''}
    </div>
    <div class="swipe-actions">
      <button class="swipe-btn swipe-pass" onclick="handleSwipe(${pet.pet_id}, 'Pass')">✕ Pass</button>
      <button class="swipe-btn swipe-like" onclick="handleSwipe(${pet.pet_id}, 'Like')">♥ Like</button>
      <button class="swipe-btn swipe-super" onclick="handleSwipe(${pet.pet_id}, 'SuperLike')">★ SuperLike</button>
    </div>
  `;
}

window.handleSwipe = async function (petId, action) {
  const userId = Number(document.getElementById('active-user-select').value);
  try {
    const res = await api('/api/swipes', {
      method: 'POST',
      body: JSON.stringify({ user_id: userId, pet_id: petId, action }),
    });
    state.deck.shift();
    renderSwipeCard();
    if (res.isMatch) {
      showToast(`It's a Match! (${action}) — check Matches & Applications tab.`);
    } else {
      showToast(`Recorded ${action} in swipes table.`);
    }
    await Promise.all([checkHealthAndStats(), loadMatchesAndApps()]);
  } catch (err) {
    showToast(err.message, true);
  }
};

document.getElementById('active-user-select').addEventListener('change', loadDiscoverDeck);
document.getElementById('discover-species').addEventListener('change', loadDiscoverDeck);
document.getElementById('discover-size').addEventListener('change', loadDiscoverDeck);
document.getElementById('reset-passes-btn').addEventListener('click', async () => {
  const userId = document.getElementById('active-user-select').value;
  if (!userId) return;
  try {
    const res = await api(`/api/swipes/${userId}/passes`, { method: 'DELETE' });
    showToast(`Cleared ${res.clearedPasses} passed swipe(s).`);
    await loadDiscoverDeck();
  } catch (err) {
    showToast(err.message, true);
  }
});

// ---------------------------------------------------------------------------
// Matches & Applications
// ---------------------------------------------------------------------------
async function loadMatchesAndApps() {
  const userId = document.getElementById('matches-user-filter').value;
  const query = userId ? `?user_id=${userId}` : '';
  const [matches, apps] = await Promise.all([
    api(`/api/matches${query}`),
    api('/api/applications'),
  ]);

  const mWrap = document.getElementById('matches-list');
  if (!matches.length) {
    mWrap.innerHTML = '<p class="hint">No matches found.</p>';
  } else {
    mWrap.innerHTML = `
      <table>
        <thead>
          <tr><th>Match</th><th>Adopter</th><th>Pet</th><th>Swipe</th><th>Status</th><th>Action</th></tr>
        </thead>
        <tbody>
          ${matches.map((m) => `
            <tr>
              <td>#${m.match_id}</td>
              <td>${escapeHtml(m.adopter_name)}<br><span class="hint">${escapeHtml(m.adopter_city)}</span></td>
              <td>${escapeHtml(m.pet_name)} (${escapeHtml(m.species)})<br><span class="hint">${escapeHtml(m.shelter_name)}</span></td>
              <td><span class="badge badge-blue">${escapeHtml(m.swipe_action)}</span></td>
              <td><span class="badge ${m.match_status === 'Adopted' ? 'badge-green' : 'badge-amber'}">${escapeHtml(m.match_status)}</span></td>
              <td>
                ${!m.application_id && m.pet_status !== 'Adopted'
                  ? `<button class="btn btn-primary btn-sm" onclick="openApplyModal(${m.match_id}, '${escapeHtml(m.pet_name)}', '${escapeHtml(m.adopter_name)}')">Apply</button>`
                  : `<span class="hint">${m.approval_status || m.pet_status}</span>`}
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  }

  const aWrap = document.getElementById('applications-list');
  if (!apps.length) {
    aWrap.innerHTML = '<p class="hint">No adoption applications yet.</p>';
  } else {
    aWrap.innerHTML = `
      <table>
        <thead>
          <tr><th>ID</th><th>Applicant</th><th>Pet</th><th>Status</th><th>Actions</th></tr>
        </thead>
        <tbody>
          ${apps.map((a) => `
            <tr>
              <td>#${a.application_id}</td>
              <td>${escapeHtml(a.applicant_name)}<br><span class="hint">${escapeHtml(a.home_type)} • ${escapeHtml(a.applicant_city)}</span></td>
              <td>${escapeHtml(a.pet_name)} (${escapeHtml(a.breed_name)})<br><span class="hint">Fee: ₹${Number(a.adoption_fee).toFixed(0)}</span></td>
              <td><span class="badge ${a.approval_status === 'Approved' ? 'badge-green' : a.approval_status === 'Rejected' ? 'badge-red' : 'badge-amber'}">${escapeHtml(a.approval_status)}</span></td>
              <td>
                ${['Pending', 'Under Review'].includes(a.approval_status) && a.pet_status !== 'Adopted'
                  ? `<button class="btn btn-success btn-sm" onclick="approveApplication(${a.application_id}, ${a.adoption_fee})">Approve (TX)</button>
                     <button class="btn btn-danger btn-sm" onclick="rejectApplication(${a.application_id})">Reject</button>`
                  : `<span class="hint">${a.adoption_date ? `Adopted ${String(a.adoption_date).slice(0, 10)}` : (a.reviewer_notes || '-')}</span>`}
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  }
}

document.getElementById('matches-user-filter').addEventListener('change', loadMatchesAndApps);

window.openApplyModal = function (matchId, petName, adopterName) {
  openModal(`Submit Adoption Application — ${petName}`, `
    <form id="apply-form" class="form-grid">
      <p class="full-row hint">Applicant: <strong>${escapeHtml(adopterName)}</strong> (Match #${matchId})</p>
      <label class="full-row">Living Situation Notes *
        <textarea id="apply-living" rows="2" required placeholder="E.g. Fenced yard, work from home..."></textarea>
      </label>
      <label class="full-row">Reason for Adoption *
        <textarea id="apply-reason" rows="2" required placeholder="Why this pet is a great match..."></textarea>
      </label>
      <button type="submit" class="btn btn-primary full-row">Submit Application</button>
    </form>
  `);

  document.getElementById('apply-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api('/api/applications', {
        method: 'POST',
        body: JSON.stringify({
          match_id: matchId,
          living_situation_notes: document.getElementById('apply-living').value,
          reason_for_adoption: document.getElementById('apply-reason').value,
        }),
      });
      closeModal();
      showToast('Adoption application submitted!');
      await Promise.all([checkHealthAndStats(), loadMatchesAndApps(), loadPets(), loadDiscoverDeck()]);
    } catch (err) {
      showToast(err.message, true);
    }
  });
};

window.approveApplication = async function (applicationId, fee) {
  try {
    const res = await api(`/api/applications/${applicationId}/approve`, {
      method: 'POST',
      body: JSON.stringify({ final_fee_paid: fee, reviewer_notes: 'Approved via web portal (ACID transaction).' }),
    });
    showToast(res.message);
    await Promise.all([checkHealthAndStats(), loadMatchesAndApps(), loadPets(), loadAdoptions(), loadDiscoverDeck()]);
  } catch (err) {
    showToast(err.message, true);
  }
};

window.rejectApplication = async function (applicationId) {
  try {
    await api(`/api/applications/${applicationId}/reject`, {
      method: 'POST',
      body: JSON.stringify({ reviewer_notes: 'Application declined by shelter.' }),
    });
    showToast('Application rejected and pet availability updated.');
    await Promise.all([checkHealthAndStats(), loadMatchesAndApps(), loadPets(), loadDiscoverDeck()]);
  } catch (err) {
    showToast(err.message, true);
  }
};

// ---------------------------------------------------------------------------
// Pets & Medical CRUD
// ---------------------------------------------------------------------------
async function loadPets() {
  const search = document.getElementById('pets-search').value;
  const species = document.getElementById('pets-filter-species').value;
  const status = document.getElementById('pets-filter-status').value;
  const params = new URLSearchParams({ search, species, status });
  state.pets = await api(`/api/pets?${params}`);

  const wrap = document.getElementById('pets-table-wrap');
  if (!state.pets.length) {
    wrap.innerHTML = '<p class="hint">No pets match the selected filters.</p>';
    return;
  }

  wrap.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>ID</th><th>Pet</th><th>Breed</th><th>Shelter</th><th>Fee</th><th>Medical</th><th>Status</th><th>Actions</th>
        </tr>
      </thead>
      <tbody>
        ${state.pets.map((p) => `
          <tr>
            <td>#${p.pet_id}</td>
            <td><strong>${escapeHtml(p.pet_name)}</strong><br><span class="hint">${p.age_months}m • ${escapeHtml(p.gender)} • ${p.weight_kg}kg</span></td>
            <td>${escapeHtml(p.species)} — ${escapeHtml(p.breed_name)}</td>
            <td>${escapeHtml(p.shelter_name)}<br><span class="hint">${escapeHtml(p.shelter_city)}</span></td>
            <td>₹${Number(p.adoption_fee).toFixed(0)}</td>
            <td>
              ${p.vaccinated ? '<span class="badge badge-green">Vac</span>' : '<span class="badge badge-amber">NoVac</span>'}
              ${p.neutered_spayed ? '<span class="badge badge-green">Fixed</span>' : ''}
              ${p.microchipped ? '<span class="badge badge-blue">Chip</span>' : ''}
            </td>
            <td><span class="badge ${p.status === 'Available' ? 'badge-green' : p.status === 'Pending' ? 'badge-amber' : 'badge-blue'}">${escapeHtml(p.status)}</span></td>
            <td>
              <button class="btn btn-secondary btn-sm" onclick="editPet(${p.pet_id})">Edit</button>
              <button class="btn btn-danger btn-sm" onclick="deletePet(${p.pet_id})">Del</button>
            </td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
}

document.getElementById('pet-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const editId = document.getElementById('pet-edit-id').value;
  const payload = {
    pet_name: document.getElementById('pet-name').value,
    shelter_id: document.getElementById('pet-shelter').value,
    breed_id: document.getElementById('pet-breed').value,
    age_months: document.getElementById('pet-age').value,
    gender: document.getElementById('pet-gender').value,
    color: document.getElementById('pet-color').value,
    weight_kg: document.getElementById('pet-weight').value,
    adoption_fee: document.getElementById('pet-fee').value,
    status: document.getElementById('pet-status').value,
    vet_name: document.getElementById('pet-vet').value,
    last_checkup_date: document.getElementById('pet-checkup').value || null,
    special_needs: document.getElementById('pet-special').value || null,
    description: document.getElementById('pet-desc').value,
    health_notes: document.getElementById('pet-health').value,
    good_with_kids: document.getElementById('pet-kids').checked,
    good_with_pets: document.getElementById('pet-other-pets').checked,
    vaccinated: document.getElementById('pet-vaccinated').checked,
    neutered_spayed: document.getElementById('pet-neutered').checked,
    microchipped: document.getElementById('pet-microchipped').checked,
  };

  try {
    if (editId) {
      await api(`/api/pets/${editId}`, { method: 'PUT', body: JSON.stringify(payload) });
      showToast('Pet & medical record updated!');
    } else {
      await api('/api/pets', { method: 'POST', body: JSON.stringify(payload) });
      showToast('New pet & medical record created!');
    }
    resetPetForm();
    await Promise.all([checkHealthAndStats(), loadPets(), loadDiscoverDeck()]);
  } catch (err) {
    showToast(err.message, true);
  }
});

function resetPetForm() {
  document.getElementById('pet-form').reset();
  document.getElementById('pet-edit-id').value = '';
  document.getElementById('pet-form-title').textContent = 'Add New Pet & Medical Profile';
  document.getElementById('pet-submit-btn').textContent = 'Save Pet';
  document.getElementById('pet-cancel-btn').classList.add('hidden');
}

document.getElementById('pet-cancel-btn').addEventListener('click', resetPetForm);

window.editPet = function (petId) {
  const p = state.pets.find((x) => x.pet_id === petId);
  if (!p) return;
  document.getElementById('pet-edit-id').value = p.pet_id;
  document.getElementById('pet-name').value = p.pet_name;
  document.getElementById('pet-shelter').value = p.shelter_id;
  document.getElementById('pet-breed').value = p.breed_id;
  document.getElementById('pet-age').value = p.age_months;
  document.getElementById('pet-gender').value = p.gender;
  document.getElementById('pet-color').value = p.color;
  document.getElementById('pet-weight').value = p.weight_kg;
  document.getElementById('pet-fee').value = p.adoption_fee;
  document.getElementById('pet-status').value = p.status;
  document.getElementById('pet-vet').value = p.vet_name || '';
  document.getElementById('pet-checkup').value = p.last_checkup_date ? String(p.last_checkup_date).slice(0, 10) : '';
  document.getElementById('pet-special').value = p.special_needs || '';
  document.getElementById('pet-desc').value = p.description || '';
  document.getElementById('pet-health').value = p.health_notes || '';
  document.getElementById('pet-kids').checked = Boolean(p.good_with_kids);
  document.getElementById('pet-other-pets').checked = Boolean(p.good_with_pets);
  document.getElementById('pet-vaccinated').checked = Boolean(p.vaccinated);
  document.getElementById('pet-neutered').checked = Boolean(p.neutered_spayed);
  document.getElementById('pet-microchipped').checked = Boolean(p.microchipped);
  document.getElementById('pet-form-title').textContent = `Edit Pet #${p.pet_id} (${p.pet_name})`;
  document.getElementById('pet-submit-btn').textContent = 'Update Pet';
  document.getElementById('pet-cancel-btn').classList.remove('hidden');
};

window.deletePet = async function (petId) {
  if (!confirm(`Delete Pet #${petId}? Associated swipes/matches will cascade.`)) return;
  try {
    await api(`/api/pets/${petId}`, { method: 'DELETE' });
    showToast(`Deleted pet #${petId}.`);
    await Promise.all([checkHealthAndStats(), loadPets(), loadDiscoverDeck()]);
  } catch (err) {
    showToast(err.message, true);
  }
};

document.getElementById('pets-search').addEventListener('input', loadPets);
document.getElementById('pets-filter-species').addEventListener('change', loadPets);
document.getElementById('pets-filter-status').addEventListener('change', loadPets);

// ---------------------------------------------------------------------------
// Users & Shelters CRUD
// ---------------------------------------------------------------------------
function renderUsersTable() {
  const wrap = document.getElementById('users-table-wrap');
  wrap.innerHTML = `
    <table>
      <thead><tr><th>ID</th><th>Name</th><th>City</th><th>Home</th><th>Pref</th><th>Action</th></tr></thead>
      <tbody>
        ${state.users.map((u) => `
          <tr>
            <td>#${u.user_id}</td>
            <td><strong>${escapeHtml(u.full_name)}</strong><br><span class="hint">${escapeHtml(u.email)}</span></td>
            <td>${escapeHtml(u.city)}</td>
            <td>${escapeHtml(u.home_type)} (${u.has_yard ? 'Yard' : 'No yard'})</td>
            <td>${escapeHtml(u.preferred_species)}</td>
            <td><button class="btn btn-danger btn-sm" onclick="deleteUser(${u.user_id})">Del</button></td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
}

function renderSheltersTable() {
  const wrap = document.getElementById('shelters-table-wrap');
  wrap.innerHTML = `
    <table>
      <thead><tr><th>ID</th><th>Shelter / Owner</th><th>Type</th><th>City</th><th>Pets</th></tr></thead>
      <tbody>
        ${state.shelters.map((s) => `
          <tr>
            <td>#${s.shelter_id}</td>
            <td><strong>${escapeHtml(s.shelter_name)}</strong><br><span class="hint">${escapeHtml(s.contact_name)}</span></td>
            <td>${escapeHtml(s.owner_type)}</td>
            <td>${escapeHtml(s.city)}</td>
            <td>${s.pet_count}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
}

document.getElementById('user-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await api('/api/users', {
      method: 'POST',
      body: JSON.stringify({
        full_name: document.getElementById('user-name').value,
        email: document.getElementById('user-email').value,
        phone: document.getElementById('user-phone').value,
        city: document.getElementById('user-city').value,
        state: document.getElementById('user-state').value,
        home_type: document.getElementById('user-home').value,
        experience_level: document.getElementById('user-exp').value,
        preferred_species: document.getElementById('user-pref').value,
        has_yard: document.getElementById('user-yard').checked,
        bio: document.getElementById('user-bio').value,
      }),
    });
    e.target.reset();
    showToast('New adopter registered!');
    await Promise.all([loadReferenceData(), checkHealthAndStats()]);
  } catch (err) {
    showToast(err.message, true);
  }
});

window.deleteUser = async function (userId) {
  if (!confirm(`Delete adopter #${userId}?`)) return;
  try {
    await api(`/api/users/${userId}`, { method: 'DELETE' });
    showToast(`Deleted user #${userId}.`);
    await Promise.all([loadReferenceData(), checkHealthAndStats(), loadDiscoverDeck()]);
  } catch (err) {
    showToast(err.message, true);
  }
};

document.getElementById('shelter-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await api('/api/shelters', {
      method: 'POST',
      body: JSON.stringify({
        shelter_name: document.getElementById('shelter-name').value,
        owner_type: document.getElementById('shelter-type').value,
        contact_name: document.getElementById('shelter-contact').value,
        email: document.getElementById('shelter-email').value,
        phone: document.getElementById('shelter-phone').value,
        city: document.getElementById('shelter-city').value,
        state: document.getElementById('shelter-state').value,
        verified: document.getElementById('shelter-verified').checked,
      }),
    });
    e.target.reset();
    showToast('New shelter/owner registered!');
    await Promise.all([loadReferenceData(), checkHealthAndStats()]);
  } catch (err) {
    showToast(err.message, true);
  }
});

// ---------------------------------------------------------------------------
// Adoptions & Reviews
// ---------------------------------------------------------------------------
async function loadAdoptions() {
  const rows = await api('/api/adoptions');
  const wrap = document.getElementById('adoptions-table-wrap');
  if (!rows.length) {
    wrap.innerHTML = '<p class="hint">No completed adoptions yet.</p>';
    return;
  }

  wrap.innerHTML = `
    <table>
      <thead>
        <tr><th>Adoption ID</th><th>Date</th><th>Adopter</th><th>Pet</th><th>Shelter</th><th>Fee Paid</th><th>Review</th></tr>
      </thead>
      <tbody>
        ${rows.map((r) => `
          <tr>
            <td>#${r.adoption_id}</td>
            <td>${String(r.adoption_date).slice(0, 10)}</td>
            <td>${escapeHtml(r.adopter_name)} (${escapeHtml(r.adopter_city)})</td>
            <td>${escapeHtml(r.pet_name)} (${escapeHtml(r.breed_name)})</td>
            <td>${escapeHtml(r.shelter_name)}</td>
            <td>₹${Number(r.final_fee_paid).toFixed(2)}</td>
            <td>
              ${r.review_id
                ? `<strong>${r.rating} ★ — ${escapeHtml(r.review_title)}</strong><br><span class="hint">${escapeHtml(r.review_comment)}</span>`
                : `<button class="btn btn-accent btn-sm" onclick="openReviewModal(${r.adoption_id}, '${escapeHtml(r.pet_name)}')">Leave Review</button>`}
            </td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
}

window.openReviewModal = function (adoptionId, petName) {
  openModal(`Review Adoption — ${petName}`, `
    <form id="review-form" class="form-grid">
      <label class="full-row">Rating (1-5) *
        <select id="rev-rating">
          <option value="5">5 ★ — Excellent</option>
          <option value="4">4 ★ — Great</option>
          <option value="3">3 ★ — Good</option>
          <option value="2">2 ★ — Fair</option>
          <option value="1">1 ★ — Poor</option>
        </select>
      </label>
      <label class="full-row">Review Title *<input type="text" id="rev-title" required /></label>
      <label class="full-row">Comment<textarea id="rev-comment" rows="3"></textarea></label>
      <button type="submit" class="btn btn-primary full-row">Submit Review</button>
    </form>
  `);

  document.getElementById('review-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api('/api/reviews', {
        method: 'POST',
        body: JSON.stringify({
          adoption_id: adoptionId,
          rating: document.getElementById('rev-rating').value,
          review_title: document.getElementById('rev-title').value,
          review_comment: document.getElementById('rev-comment').value,
        }),
      });
      closeModal();
      showToast('Review saved to MySQL!');
      await Promise.all([loadAdoptions(), checkHealthAndStats()]);
    } catch (err) {
      showToast(err.message, true);
    }
  });
};

// ---------------------------------------------------------------------------
// SQL Query Lab (Viva)
// ---------------------------------------------------------------------------
async function loadSqlQueries() {
  state.queries = await api('/api/queries');
  const sel = document.getElementById('sql-query-select');
  sel.innerHTML = state.queries.map((q) => `<option value="${q.id}">${escapeHtml(q.title)}</option>`).join('');
  updateSqlPreview();
}

function updateSqlPreview() {
  const id = document.getElementById('sql-query-select').value;
  const q = state.queries.find((x) => x.id === id);
  if (q) {
    document.getElementById('sql-preview').textContent = q.sql;
  }
}

document.getElementById('sql-query-select').addEventListener('change', updateSqlPreview);
document.getElementById('run-sql-btn').addEventListener('click', async () => {
  const id = document.getElementById('sql-query-select').value;
  try {
    const res = await api(`/api/queries/${id}/run`, { method: 'POST' });
    document.getElementById('sql-meta').textContent = `Category: ${res.category} • Returned ${res.rowCount} row(s) in ${res.durationMs} ms`;
    const wrap = document.getElementById('sql-result-wrap');
    if (!res.rows.length) {
      wrap.innerHTML = '<p class="hint">Query returned 0 rows.</p>';
      return;
    }
    const cols = Object.keys(res.rows[0]);
    wrap.innerHTML = `
      <table>
        <thead><tr>${cols.map((c) => `<th>${escapeHtml(c)}</th>`).join('')}</tr></thead>
        <tbody>
          ${res.rows.map((row) => `<tr>${cols.map((c) => `<td>${escapeHtml(row[c])}</td>`).join('')}</tr>`).join('')}
        </tbody>
      </table>
    `;
  } catch (err) {
    showToast(err.message, true);
  }
});

// ---------------------------------------------------------------------------
// Modal Helpers
// ---------------------------------------------------------------------------
function openModal(title, html) {
  document.getElementById('modal-title').textContent = title;
  document.getElementById('modal-body').innerHTML = html;
  document.getElementById('modal-backdrop').classList.remove('hidden');
}

function closeModal() {
  document.getElementById('modal-backdrop').classList.add('hidden');
}

document.getElementById('modal-close').addEventListener('click', closeModal);

// ---------------------------------------------------------------------------
// Boot
// ---------------------------------------------------------------------------
async function initApp() {
  await checkHealthAndStats();
  try {
    await loadReferenceData();
    await Promise.all([
      loadDiscoverDeck(),
      loadMatchesAndApps(),
      loadPets(),
      loadAdoptions(),
      loadSqlQueries(),
    ]);
  } catch (err) {
    showToast(`Could not load data: ${err.message}`, true);
  }
}

initApp();
