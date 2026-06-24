/* ============================================
   RENT TRACKER — Application Logic
   Uses localStorage for persistence
   ============================================ */

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const STORAGE_KEY = 'rentTrackerData';

// --- State ---
let state = {
  year: new Date().getFullYear(),
  owners: []
};

// --- DOM References ---
const ownersContainer = document.getElementById('ownersContainer');
const emptyState = document.getElementById('emptyState');
const yearDisplay = document.getElementById('yearDisplay');

// Owner modal
const ownerModal = document.getElementById('ownerModal');
const ownerNameInput = document.getElementById('ownerNameInput');
const modalTitle = document.getElementById('modalTitle');

// Property modal
const propertyModal = document.getElementById('propertyModal');
const propNoInput = document.getElementById('propNoInput');
const renterNameInput = document.getElementById('renterNameInput');

// Confirm modal
const confirmModal = document.getElementById('confirmModal');
const confirmMsg = document.getElementById('confirmMsg');

let editingOwnerId = null;
let addingPropertyToOwnerId = null;
let confirmCallback = null;

// --- Toast Container ---
const toastContainer = document.createElement('div');
toastContainer.className = 'toast-container';
document.body.appendChild(toastContainer);

// =============================================
// Persistence
// =============================================
function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.warn('Could not save to localStorage', e);
  }
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      state = parsed;
    }
  } catch (e) {
    console.warn('Could not load from localStorage', e);
  }
}

// =============================================
// Unique IDs
// =============================================
function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

// =============================================
// Toast Notifications
// =============================================
function showToast(message, type = 'success') {
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  const icons = {
    success: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>`,
    error: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
    info: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>`
  };
  toast.innerHTML = `${icons[type] || icons.info} <span>${message}</span>`;
  toastContainer.appendChild(toast);
  setTimeout(() => {
    if (toast.parentNode) toast.remove();
  }, 3000);
}

// =============================================
// Modal Helpers
// =============================================
function openModal(modal) {
  modal.classList.add('active');
  const firstInput = modal.querySelector('input');
  if (firstInput) setTimeout(() => firstInput.focus(), 200);
}

function closeModal(modal) {
  modal.classList.remove('active');
}

// =============================================
// Rendering
// =============================================
function render() {
  yearDisplay.textContent = state.year;

  if (state.owners.length === 0) {
    ownersContainer.innerHTML = '';
    emptyState.classList.add('visible');
    return;
  }

  emptyState.classList.remove('visible');
  ownersContainer.innerHTML = '';

  state.owners.forEach((owner, ownerIdx) => {
    const card = document.createElement('div');
    card.className = 'owner-card';
    card.style.animationDelay = `${ownerIdx * 0.08}s`;

    const initials = owner.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();

    // Calculate stats
    let totalCells = 0;
    let paidCells = 0;
    owner.properties.forEach(prop => {
      MONTHS.forEach((_, mi) => {
        totalCells++;
        const key = `${state.year}-${mi}`;
        if (prop.payments && prop.payments[key]) paidCells++;
      });
    });
    const unpaidCells = totalCells - paidCells;
    const paidPercent = totalCells > 0 ? Math.round((paidCells / totalCells) * 100) : 0;

    // Current month index
    const now = new Date();
    const currentMonthIdx = now.getFullYear() === state.year ? now.getMonth() : -1;

    card.innerHTML = `
      <div class="owner-header">
        <div class="owner-name-section">
          <div class="owner-avatar">${initials}</div>
          <span class="owner-name">${escapeHtml(owner.name)}</span>
        </div>
        <div class="owner-actions">
          <button class="btn btn-sm btn-ghost add-prop-btn" data-owner="${owner.id}" title="Add property">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            Add Property
          </button>
          <button class="btn-icon btn-edit edit-owner-btn" data-owner="${owner.id}" title="Edit owner name">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          </button>
          <button class="btn-icon delete-owner-btn" data-owner="${owner.id}" title="Delete owner">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
          </button>
        </div>
      </div>

      ${owner.properties.length > 0 ? `
        <div class="table-wrapper">
          <table class="rent-table" id="table-${owner.id}">
            <thead>
              <tr>
                <th>Property No.</th>
                <th>Renter's Name</th>
                ${MONTHS.map((m, mi) => `<th class="${mi === currentMonthIdx ? 'current-month' : ''}">${m}</th>`).join('')}
                <th></th>
              </tr>
            </thead>
            <tbody>
              ${owner.properties.map(prop => `
                <tr data-prop="${prop.id}">
                  <td>${escapeHtml(prop.propNo)}</td>
                  <td>${escapeHtml(prop.renterName)}</td>
                  ${MONTHS.map((_, mi) => {
                    const key = `${state.year}-${mi}`;
                    const checked = prop.payments && prop.payments[key] ? 'checked' : '';
                    return `
                      <td>
                        <div class="check-cell">
                          <input type="checkbox" class="rent-check" id="chk-${owner.id}-${prop.id}-${mi}"
                            data-owner="${owner.id}" data-prop="${prop.id}" data-month="${mi}" ${checked} />
                          <label class="check-visual" for="chk-${owner.id}-${prop.id}-${mi}">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
                              <polyline points="20 6 9 17 4 12"/>
                            </svg>
                          </label>
                        </div>
                      </td>
                    `;
                  }).join('')}
                  <td class="action-cell">
                    <button class="btn-icon delete-prop-btn" data-owner="${owner.id}" data-prop="${prop.id}" title="Remove property">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                    </button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      ` : `
        <div class="add-property-row">
          <button class="add-property-btn add-prop-btn" data-owner="${owner.id}">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            Add your first property
          </button>
        </div>
      `}

      ${owner.properties.length > 0 ? `
        <div class="owner-stats">
          <div class="stat-item">
            <span class="stat-dot green"></span>
            Paid: <span class="stat-value">${paidCells}</span>
          </div>
          <div class="stat-item">
            <span class="stat-dot red"></span>
            Unpaid: <span class="stat-value">${unpaidCells}</span>
          </div>
          <div class="stat-item">
            <span class="stat-dot amber"></span>
            Collection: <span class="stat-value">${paidPercent}%</span>
          </div>
        </div>
      ` : ''}
    `;

    ownersContainer.appendChild(card);
  });
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// =============================================
// Event Handlers
// =============================================

// --- Year Navigation ---
document.getElementById('prevYear').addEventListener('click', () => {
  state.year--;
  saveState();
  render();
});

document.getElementById('nextYear').addEventListener('click', () => {
  state.year++;
  saveState();
  render();
});

// --- Add Owner ---
document.getElementById('addOwnerBtn').addEventListener('click', () => {
  editingOwnerId = null;
  modalTitle.textContent = 'Add New Owner';
  ownerNameInput.value = '';
  openModal(ownerModal);
});

// Save owner
document.getElementById('modalSave').addEventListener('click', saveOwner);
ownerNameInput.addEventListener('keydown', e => { if (e.key === 'Enter') saveOwner(); });

function saveOwner() {
  const name = ownerNameInput.value.trim();
  if (!name) {
    ownerNameInput.style.borderColor = 'var(--accent-red)';
    ownerNameInput.focus();
    setTimeout(() => ownerNameInput.style.borderColor = '', 1500);
    return;
  }

  if (editingOwnerId) {
    const owner = state.owners.find(o => o.id === editingOwnerId);
    if (owner) {
      owner.name = name;
      showToast('Owner updated');
    }
  } else {
    state.owners.push({
      id: uid(),
      name: name,
      properties: []
    });
    showToast('Owner added');
  }

  saveState();
  render();
  closeModal(ownerModal);
}

// Close owner modal
document.getElementById('modalClose').addEventListener('click', () => closeModal(ownerModal));
document.getElementById('modalCancel').addEventListener('click', () => closeModal(ownerModal));

// --- Property Modal ---
document.getElementById('propModalSave').addEventListener('click', saveProperty);
renterNameInput.addEventListener('keydown', e => { if (e.key === 'Enter') saveProperty(); });

function saveProperty() {
  const propNo = propNoInput.value.trim();
  const renter = renterNameInput.value.trim();

  if (!propNo || !renter) {
    if (!propNo) {
      propNoInput.style.borderColor = 'var(--accent-red)';
      propNoInput.focus();
      setTimeout(() => propNoInput.style.borderColor = '', 1500);
    }
    if (!renter) {
      renterNameInput.style.borderColor = 'var(--accent-red)';
      if (propNo) renterNameInput.focus();
      setTimeout(() => renterNameInput.style.borderColor = '', 1500);
    }
    return;
  }

  const owner = state.owners.find(o => o.id === addingPropertyToOwnerId);
  if (owner) {
    owner.properties.push({
      id: uid(),
      propNo: propNo,
      renterName: renter,
      payments: {}
    });
    saveState();
    render();
    showToast('Property added');
  }

  closeModal(propertyModal);
}

document.getElementById('propModalClose').addEventListener('click', () => closeModal(propertyModal));
document.getElementById('propModalCancel').addEventListener('click', () => closeModal(propertyModal));

// --- Confirm modal ---
document.getElementById('confirmModalClose').addEventListener('click', () => closeModal(confirmModal));
document.getElementById('confirmCancel').addEventListener('click', () => closeModal(confirmModal));
document.getElementById('confirmYes').addEventListener('click', () => {
  if (confirmCallback) confirmCallback();
  closeModal(confirmModal);
});

function showConfirm(msg, cb) {
  confirmMsg.textContent = msg;
  confirmCallback = cb;
  openModal(confirmModal);
}

// --- Delegated events on owners container ---
ownersContainer.addEventListener('click', (e) => {
  const target = e.target.closest('button');
  if (!target) return;

  // Add property
  if (target.classList.contains('add-prop-btn')) {
    addingPropertyToOwnerId = target.dataset.owner;
    propNoInput.value = '';
    renterNameInput.value = '';
    openModal(propertyModal);
    return;
  }

  // Edit owner
  if (target.classList.contains('edit-owner-btn')) {
    const ownerId = target.dataset.owner;
    const owner = state.owners.find(o => o.id === ownerId);
    if (owner) {
      editingOwnerId = ownerId;
      modalTitle.textContent = 'Edit Owner Name';
      ownerNameInput.value = owner.name;
      openModal(ownerModal);
    }
    return;
  }

  // Delete owner
  if (target.classList.contains('delete-owner-btn')) {
    const ownerId = target.dataset.owner;
    const owner = state.owners.find(o => o.id === ownerId);
    if (owner) {
      showConfirm(`Delete owner "${owner.name}" and all their properties?`, () => {
        state.owners = state.owners.filter(o => o.id !== ownerId);
        saveState();
        render();
        showToast('Owner deleted', 'error');
      });
    }
    return;
  }

  // Delete property
  if (target.classList.contains('delete-prop-btn')) {
    const ownerId = target.dataset.owner;
    const propId = target.dataset.prop;
    const owner = state.owners.find(o => o.id === ownerId);
    if (owner) {
      const prop = owner.properties.find(p => p.id === propId);
      if (prop) {
        showConfirm(`Remove property "${prop.propNo}" (${prop.renterName})?`, () => {
          owner.properties = owner.properties.filter(p => p.id !== propId);
          saveState();
          render();
          showToast('Property removed', 'error');
        });
      }
    }
    return;
  }
});

// --- Checkbox changes (rent paid/unpaid) ---
ownersContainer.addEventListener('change', (e) => {
  if (!e.target.classList.contains('rent-check')) return;

  const { owner: ownerId, prop: propId, month } = e.target.dataset;
  const owner = state.owners.find(o => o.id === ownerId);
  if (!owner) return;

  const prop = owner.properties.find(p => p.id === propId);
  if (!prop) return;

  if (!prop.payments) prop.payments = {};

  const key = `${state.year}-${month}`;
  if (e.target.checked) {
    prop.payments[key] = true;
  } else {
    delete prop.payments[key];
  }

  saveState();

  // Re-render stats for this owner without full re-render
  // We do a full re-render for simplicity & stat accuracy
  render();
});

// --- Close modals on overlay click ---
[ownerModal, propertyModal, confirmModal].forEach(modal => {
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal(modal);
  });
});

// --- Keyboard: Escape closes modals ---
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    [ownerModal, propertyModal, confirmModal].forEach(closeModal);
  }
});

// =============================================
// Initialize
// =============================================
loadState();
render();
