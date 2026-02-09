// ─── Constants ──────────────────────────────────────
const SIZE_COINS = { S: 10, M: 25, L: 50, XL: 100 };

const APPS = [
  { id: 'instagram', name: 'Instagram', emoji: '📷', glowColor: 'rgba(225, 48, 108, 0.5)' },
  { id: 'tiktok', name: 'TikTok', emoji: '🎵', glowColor: 'rgba(0, 242, 234, 0.5)' },
  { id: 'youtube', name: 'YouTube', emoji: '▶️', glowColor: 'rgba(255, 0, 0, 0.5)' },
  { id: 'twitter', name: 'X / Twitter', emoji: '🐦', glowColor: 'rgba(29, 161, 242, 0.5)' },
  { id: 'snapchat', name: 'Snapchat', emoji: '👻', glowColor: 'rgba(255, 252, 0, 0.5)' },
  { id: 'discord', name: 'Discord', emoji: '💬', glowColor: 'rgba(88, 101, 242, 0.5)' },
  { id: 'reddit', name: 'Reddit', emoji: '🤖', glowColor: 'rgba(255, 69, 0, 0.5)' },
  { id: 'netflix', name: 'Netflix', emoji: '🎬', glowColor: 'rgba(229, 9, 20, 0.5)' },
];

const STORAGE_KEY = 'productivityUnlockData';

// ─── Utilities ──────────────────────────────────────
function generateId() {
  if (crypto && crypto.randomUUID) return crypto.randomUUID();
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

// ─── Data Layer ─────────────────────────────────────
function getDefaultData() {
  return { classes: [], bank: 0, unlockedApps: [] };
}

function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultData();
    const data = JSON.parse(raw);
    // Ensure shape
    if (!Array.isArray(data.classes)) data.classes = [];
    if (typeof data.bank !== 'number') data.bank = 0;
    if (!Array.isArray(data.unlockedApps)) data.unlockedApps = [];
    return data;
  } catch {
    return getDefaultData();
  }
}

function saveData(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

// ── Class CRUD ──
function addClass(name) {
  const data = loadData();
  const maxOrder = data.classes.reduce((m, c) => Math.max(m, c.order), -1);
  data.classes.push({ id: generateId(), name, order: maxOrder + 1, assignments: [] });
  saveData(data);
}

function updateClass(id, name) {
  const data = loadData();
  const cls = data.classes.find(c => c.id === id);
  if (cls) cls.name = name;
  saveData(data);
}

function deleteClass(id) {
  const data = loadData();
  data.classes = data.classes.filter(c => c.id !== id);
  saveData(data);
}

function reorderClasses(orderedIds) {
  const data = loadData();
  orderedIds.forEach((id, i) => {
    const cls = data.classes.find(c => c.id === id);
    if (cls) cls.order = i;
  });
  saveData(data);
}

// ── Assignment CRUD ──
function addAssignment(classId, props) {
  const data = loadData();
  const cls = data.classes.find(c => c.id === classId);
  if (!cls) return;
  const maxOrder = cls.assignments.reduce((m, a) => Math.max(m, a.order), -1);
  cls.assignments.push({
    id: generateId(),
    title: props.title,
    description: props.description || '',
    image: props.image || null,
    dueDate: props.dueDate,
    size: props.size || 'M',
    completed: false,
    order: maxOrder + 1,
  });
  saveData(data);
}

function updateAssignment(classId, assignmentId, updates) {
  const data = loadData();
  const cls = data.classes.find(c => c.id === classId);
  if (!cls) return;
  const a = cls.assignments.find(a => a.id === assignmentId);
  if (!a) return;
  Object.assign(a, updates);
  saveData(data);
}

function deleteAssignment(classId, assignmentId) {
  const data = loadData();
  const cls = data.classes.find(c => c.id === classId);
  if (!cls) return;
  cls.assignments = cls.assignments.filter(a => a.id !== assignmentId);
  saveData(data);
}

function reorderAssignments(classId, orderedIds) {
  const data = loadData();
  const cls = data.classes.find(c => c.id === classId);
  if (!cls) return;
  orderedIds.forEach((id, i) => {
    const a = cls.assignments.find(a => a.id === id);
    if (a) a.order = i;
  });
  saveData(data);
}

function completeAssignment(classId, assignmentId) {
  const data = loadData();
  const cls = data.classes.find(c => c.id === classId);
  if (!cls) return false;
  const a = cls.assignments.find(a => a.id === assignmentId);
  if (!a || a.completed) return false;
  a.completed = true;
  data.bank += SIZE_COINS[a.size] || 0;
  saveData(data);
  return true;
}

// ── Bank ──
function getBank() {
  return loadData().bank;
}

function spendCoins(amount) {
  const data = loadData();
  if (amount <= 0 || amount > data.bank) return false;
  data.bank -= amount;
  saveData(data);
  return true;
}

// ── Unlocked Apps ──
function unlockApp(appId, coins) {
  const data = loadData();
  // Remove existing unlock for this app
  data.unlockedApps = data.unlockedApps.filter(u => u.appId !== appId);
  data.unlockedApps.push({
    appId,
    unlockedAt: new Date().toISOString(),
    durationMinutes: coins, // 1 coin = 1 minute
  });
  saveData(data);
}

function getUnlockedApps() {
  const data = loadData();
  const now = Date.now();
  return data.unlockedApps.filter(u => {
    const end = new Date(u.unlockedAt).getTime() + u.durationMinutes * 60000;
    return end > now;
  });
}

function getRemainingMs(entry) {
  const end = new Date(entry.unlockedAt).getTime() + entry.durationMinutes * 60000;
  return Math.max(0, end - Date.now());
}

// ─── UI State (ephemeral) ───────────────────────────
const expandedClasses = new Set();
let currentDrag = null; // { type: 'class'|'assignment', id, classId? }

// ─── Rendering ──────────────────────────────────────
function renderAll() {
  renderCoinBank();
  renderClasses();
  renderAppTiles();
}

function renderCoinBank() {
  const el = document.getElementById('coinBankDisplay');
  const bank = getBank();
  el.textContent = `${bank} coin${bank !== 1 ? 's' : ''}`;
}

function renderClasses() {
  const container = document.getElementById('classesList');
  const data = loadData();
  const sorted = [...data.classes].sort((a, b) => a.order - b.order);

  if (sorted.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state__icon">📚</div>
        <p>No classes yet. Add one to get started!</p>
      </div>`;
    return;
  }

  container.innerHTML = '';
  sorted.forEach(cls => {
    container.appendChild(createClassCard(cls));
  });
}

function createClassCard(cls) {
  const card = document.createElement('div');
  card.className = 'class-card' + (expandedClasses.has(cls.id) ? ' expanded' : '');
  card.dataset.classId = cls.id;
  card.draggable = true;

  const sortedAssignments = [...cls.assignments].sort((a, b) => a.order - b.order);

  const assignmentsHtml = sortedAssignments.length > 0
    ? sortedAssignments.map(a => createAssignmentRowHtml(a, cls.id)).join('')
    : '<div class="empty-state" style="padding:16px;font-size:0.82rem;">No assignments yet</div>';

  card.innerHTML = `
    <div class="class-card__header">
      <span class="class-card__drag-handle" title="Drag to reorder">⠿</span>
      <span class="class-card__name">${escapeHtml(cls.name)}</span>
      <span class="class-card__chevron">▶</span>
      <div class="class-card__actions">
        <button class="btn btn--icon" data-action="edit-class" data-class-id="${cls.id}" title="Edit class">✏️</button>
        <button class="btn btn--icon" data-action="add-assignment" data-class-id="${cls.id}" title="Add assignment">➕</button>
      </div>
    </div>
    <div class="class-card__body">
      <div class="class-card__assignments" data-class-id="${cls.id}">
        ${assignmentsHtml}
      </div>
    </div>`;

  return card;
}

function createAssignmentRowHtml(a, classId) {
  const isOverdue = !a.completed && a.dueDate && new Date(a.dueDate) < new Date();
  const classes = ['assignment-row'];
  if (a.completed) classes.push('completed');
  if (isOverdue) classes.push('overdue');

  return `
    <div class="${classes.join(' ')}" data-assignment-id="${a.id}" data-class-id="${classId}" draggable="true">
      <span class="assignment-row__drag-handle" title="Drag to reorder">⠿</span>
      <input type="checkbox" class="assignment-row__checkbox"
        ${a.completed ? 'checked disabled' : ''}
        data-action="complete-assignment" data-assignment-id="${a.id}" data-class-id="${classId}">
      <div class="assignment-row__info">
        <div class="assignment-row__title">${escapeHtml(a.title)}</div>
        ${a.dueDate ? `<div class="assignment-row__due">${formatDueDate(a.dueDate)}</div>` : ''}
      </div>
      <span class="assignment-row__size assignment-row__size--${a.size}">${a.size} · ${SIZE_COINS[a.size]}</span>
      <button class="btn btn--icon" data-action="edit-assignment" data-assignment-id="${a.id}" data-class-id="${classId}" title="Edit">✏️</button>
    </div>`;
}

function renderAppTiles() {
  const container = document.getElementById('appsGrid');
  const unlocked = getUnlockedApps();

  container.innerHTML = '';
  APPS.forEach(app => {
    const entry = unlocked.find(u => u.appId === app.id);
    container.appendChild(createAppTile(app, entry));
  });
}

function createAppTile(app, unlockEntry) {
  const tile = document.createElement('div');
  tile.className = 'app-tile ' + (unlockEntry ? 'unlocked' : 'locked');
  tile.dataset.appId = app.id;
  tile.style.setProperty('--glow-color', app.glowColor);

  let extra = '';
  if (unlockEntry) {
    const remaining = getRemainingMs(unlockEntry);
    extra = `<div class="app-tile__timer" data-timer-app="${app.id}">${formatTimeRemaining(remaining)}</div>`;
  } else {
    extra = '<div class="app-tile__lock">🔒</div>';
  }

  tile.innerHTML = `
    <div class="app-tile__icon">${app.emoji}</div>
    <div class="app-tile__name">${app.name}</div>
    ${extra}`;

  return tile;
}

// ─── Formatting ─────────────────────────────────────
function formatTimeRemaining(ms) {
  if (ms <= 0) return '0:00';
  const totalSec = Math.ceil(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) return `${h}:${pad(m)}:${pad(s)}`;
  return `${m}:${pad(s)}`;
}

function pad(n) {
  return n < 10 ? '0' + n : '' + n;
}

function formatDueDate(iso) {
  const d = new Date(iso);
  const now = new Date();
  const opts = { month: 'short', day: 'numeric' };
  if (d.getFullYear() !== now.getFullYear()) opts.year = 'numeric';
  const dateStr = d.toLocaleDateString(undefined, opts);
  const timeStr = d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  return `${dateStr}, ${timeStr}`;
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// ─── Modal Helpers ──────────────────────────────────
function openModal(id) {
  document.getElementById(id).classList.add('active');
}

function closeModal(id) {
  document.getElementById(id).classList.remove('active');
}

function closeAllModals() {
  document.querySelectorAll('.modal-overlay.active').forEach(m => m.classList.remove('active'));
}

// ─── Class Modal ────────────────────────────────────
function openClassModal(classId) {
  const isEdit = !!classId;
  document.getElementById('classModalTitle').textContent = isEdit ? 'Edit Class' : 'Add Class';
  document.getElementById('classId').value = classId || '';
  document.getElementById('deleteClassBtn').style.display = isEdit ? '' : 'none';

  if (isEdit) {
    const data = loadData();
    const cls = data.classes.find(c => c.id === classId);
    document.getElementById('className').value = cls ? cls.name : '';
  } else {
    document.getElementById('className').value = '';
  }

  openModal('classModal');
  document.getElementById('className').focus();
}

// ─── Assignment Modal ───────────────────────────────
let currentImageData = null;

function openAssignmentModal(classId, assignmentId) {
  const isEdit = !!assignmentId;
  document.getElementById('assignmentModalTitle').textContent = isEdit ? 'Edit Assignment' : 'Add Assignment';
  document.getElementById('assignmentClassId').value = classId;
  document.getElementById('assignmentId').value = assignmentId || '';
  document.getElementById('deleteAssignmentBtn').style.display = isEdit ? '' : 'none';
  document.getElementById('assignmentImage').value = '';

  if (isEdit) {
    const data = loadData();
    const cls = data.classes.find(c => c.id === classId);
    const a = cls ? cls.assignments.find(a => a.id === assignmentId) : null;
    if (a) {
      document.getElementById('assignmentTitle').value = a.title;
      document.getElementById('assignmentDescription').value = a.description || '';
      document.getElementById('assignmentDueDate').value = a.dueDate || '';
      document.getElementById('assignmentSize').value = a.size;
      currentImageData = a.image || null;
    }
  } else {
    document.getElementById('assignmentTitle').value = '';
    document.getElementById('assignmentDescription').value = '';
    document.getElementById('assignmentDueDate').value = '';
    document.getElementById('assignmentSize').value = 'M';
    currentImageData = null;
  }

  updateImagePreview();
  openModal('assignmentModal');
  document.getElementById('assignmentTitle').focus();
}

function updateImagePreview() {
  const preview = document.getElementById('imagePreview');
  const img = document.getElementById('imagePreviewImg');
  if (currentImageData) {
    img.src = currentImageData;
    preview.style.display = '';
  } else {
    preview.style.display = 'none';
    img.src = '';
  }
}

// ─── Purchase Modal ─────────────────────────────────
let purchaseAppId = null;

function openPurchaseModal(appId) {
  purchaseAppId = appId;
  const app = APPS.find(a => a.id === appId);
  if (!app) return;

  const bank = getBank();
  document.getElementById('purchaseAppIcon').textContent = app.emoji;
  document.getElementById('purchaseAppName').textContent = app.name;
  document.getElementById('purchaseBalance').textContent = bank;

  const input = document.getElementById('purchaseCoins');
  input.value = '';
  input.max = bank;
  updatePurchasePreview();

  openModal('purchaseModal');
  input.focus();
}

function updatePurchasePreview() {
  const input = document.getElementById('purchaseCoins');
  const val = parseInt(input.value) || 0;
  const bank = getBank();
  const preview = document.getElementById('purchasePreview');
  const btn = document.getElementById('purchaseUnlockBtn');

  preview.textContent = `= ${val} minute${val !== 1 ? 's' : ''} of screen time`;
  btn.disabled = val <= 0 || val > bank;
}

// ─── Events ─────────────────────────────────────────
function init() {
  renderAll();
  bindGlobalEvents();
  startTimerTick();
}

function bindGlobalEvents() {
  // Add class button
  document.getElementById('addClassBtn').addEventListener('click', () => openClassModal());

  // Class form
  document.getElementById('classForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const id = document.getElementById('classId').value;
    const name = document.getElementById('className').value.trim();
    if (!name) return;

    if (id) {
      updateClass(id, name);
    } else {
      addClass(name);
    }
    closeModal('classModal');
    renderAll();
  });

  // Delete class
  document.getElementById('deleteClassBtn').addEventListener('click', () => {
    const id = document.getElementById('classId').value;
    if (id && confirm('Delete this class and all its assignments?')) {
      deleteClass(id);
      closeModal('classModal');
      renderAll();
    }
  });

  // Assignment form
  document.getElementById('assignmentForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const classId = document.getElementById('assignmentClassId').value;
    const assignmentId = document.getElementById('assignmentId').value;
    const props = {
      title: document.getElementById('assignmentTitle').value.trim(),
      description: document.getElementById('assignmentDescription').value.trim(),
      dueDate: document.getElementById('assignmentDueDate').value,
      size: document.getElementById('assignmentSize').value,
      image: currentImageData,
    };
    if (!props.title) return;

    if (assignmentId) {
      updateAssignment(classId, assignmentId, props);
    } else {
      addAssignment(classId, props);
    }
    closeModal('assignmentModal');
    renderAll();
  });

  // Delete assignment
  document.getElementById('deleteAssignmentBtn').addEventListener('click', () => {
    const classId = document.getElementById('assignmentClassId').value;
    const assignmentId = document.getElementById('assignmentId').value;
    if (assignmentId && confirm('Delete this assignment?')) {
      deleteAssignment(classId, assignmentId);
      closeModal('assignmentModal');
      renderAll();
    }
  });

  // Image upload
  document.getElementById('assignmentImage').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 500 * 1024) {
      alert('Image must be under 500KB.');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      currentImageData = ev.target.result;
      updateImagePreview();
    };
    reader.readAsDataURL(file);
  });

  // Remove image
  document.getElementById('removeImageBtn').addEventListener('click', () => {
    currentImageData = null;
    document.getElementById('assignmentImage').value = '';
    updateImagePreview();
  });

  // Purchase input
  document.getElementById('purchaseCoins').addEventListener('input', updatePurchasePreview);

  // Purchase unlock
  document.getElementById('purchaseUnlockBtn').addEventListener('click', () => {
    const coins = parseInt(document.getElementById('purchaseCoins').value) || 0;
    if (coins <= 0 || !purchaseAppId) return;

    if (spendCoins(coins)) {
      unlockApp(purchaseAppId, coins);
      closeModal('purchaseModal');
      renderAll();
      // Bounce animation on coin bank
      const bankEl = document.getElementById('coinBankDisplay');
      bankEl.classList.add('bounce');
      setTimeout(() => bankEl.classList.remove('bounce'), 400);
    }
  });

  // Modal close buttons
  document.querySelectorAll('[data-close-modal]').forEach(btn => {
    btn.addEventListener('click', () => {
      btn.closest('.modal-overlay').classList.remove('active');
    });
  });

  // Close modal on overlay click
  document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) overlay.classList.remove('active');
    });
  });

  // Escape key closes modals
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeAllModals();
  });

  // Delegated clicks on classes list
  document.getElementById('classesList').addEventListener('click', (e) => {
    const target = e.target;

    // Expand/collapse
    const header = target.closest('.class-card__header');
    if (header && !target.closest('.class-card__actions') && !target.closest('.class-card__drag-handle')) {
      const card = header.closest('.class-card');
      const classId = card.dataset.classId;
      if (expandedClasses.has(classId)) {
        expandedClasses.delete(classId);
      } else {
        expandedClasses.add(classId);
      }
      card.classList.toggle('expanded');
      return;
    }

    // Edit class
    if (target.closest('[data-action="edit-class"]')) {
      e.stopPropagation();
      const classId = target.closest('[data-action="edit-class"]').dataset.classId;
      openClassModal(classId);
      return;
    }

    // Add assignment
    if (target.closest('[data-action="add-assignment"]')) {
      e.stopPropagation();
      const classId = target.closest('[data-action="add-assignment"]').dataset.classId;
      // Auto-expand the class
      expandedClasses.add(classId);
      openAssignmentModal(classId);
      return;
    }

    // Complete assignment
    if (target.closest('[data-action="complete-assignment"]')) {
      const el = target.closest('[data-action="complete-assignment"]');
      const classId = el.dataset.classId;
      const assignmentId = el.dataset.assignmentId;
      if (completeAssignment(classId, assignmentId)) {
        renderAll();
        // Bounce coin bank
        const bankEl = document.getElementById('coinBankDisplay');
        bankEl.classList.add('bounce');
        setTimeout(() => bankEl.classList.remove('bounce'), 400);
      }
      return;
    }

    // Edit assignment
    if (target.closest('[data-action="edit-assignment"]')) {
      const el = target.closest('[data-action="edit-assignment"]');
      const classId = el.dataset.classId;
      const assignmentId = el.dataset.assignmentId;
      openAssignmentModal(classId, assignmentId);
      return;
    }
  });

  // Delegated clicks on apps grid
  document.getElementById('appsGrid').addEventListener('click', (e) => {
    const tile = e.target.closest('.app-tile');
    if (!tile) return;
    if (tile.classList.contains('locked')) {
      openPurchaseModal(tile.dataset.appId);
    }
  });

  // ── Drag and Drop ──
  bindDragAndDrop();
}

// ─── Drag and Drop ──────────────────────────────────
function bindDragAndDrop() {
  const classesList = document.getElementById('classesList');

  classesList.addEventListener('dragstart', (e) => {
    const assignmentRow = e.target.closest('.assignment-row');
    const classCard = e.target.closest('.class-card');

    if (assignmentRow && e.target.closest('.assignment-row__drag-handle')) {
      currentDrag = {
        type: 'assignment',
        id: assignmentRow.dataset.assignmentId,
        classId: assignmentRow.dataset.classId,
      };
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', assignmentRow.dataset.assignmentId);
      requestAnimationFrame(() => assignmentRow.classList.add('dragging'));
    } else if (classCard && e.target.closest('.class-card__drag-handle')) {
      currentDrag = {
        type: 'class',
        id: classCard.dataset.classId,
      };
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', classCard.dataset.classId);
      requestAnimationFrame(() => classCard.classList.add('dragging'));
    } else {
      e.preventDefault();
    }
  });

  classesList.addEventListener('dragover', (e) => {
    if (!currentDrag) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';

    // Remove all existing drag-over
    classesList.querySelectorAll('.drag-over').forEach(el => el.classList.remove('drag-over'));

    if (currentDrag.type === 'class') {
      const card = e.target.closest('.class-card');
      if (card && card.dataset.classId !== currentDrag.id) {
        card.classList.add('drag-over');
      }
    } else if (currentDrag.type === 'assignment') {
      const row = e.target.closest('.assignment-row');
      if (row && row.dataset.assignmentId !== currentDrag.id && row.dataset.classId === currentDrag.classId) {
        row.classList.add('drag-over');
      }
    }
  });

  classesList.addEventListener('drop', (e) => {
    e.preventDefault();
    if (!currentDrag) return;

    if (currentDrag.type === 'class') {
      const target = e.target.closest('.class-card');
      if (target && target.dataset.classId !== currentDrag.id) {
        reorderClassesByDrop(currentDrag.id, target.dataset.classId);
        renderAll();
      }
    } else if (currentDrag.type === 'assignment') {
      const target = e.target.closest('.assignment-row');
      if (target && target.dataset.assignmentId !== currentDrag.id && target.dataset.classId === currentDrag.classId) {
        reorderAssignmentsByDrop(currentDrag.classId, currentDrag.id, target.dataset.assignmentId);
        renderAll();
      }
    }

    cleanupDrag();
  });

  classesList.addEventListener('dragend', () => {
    cleanupDrag();
  });

  // Prevent default drag on non-handle elements
  classesList.addEventListener('dragstart', (e) => {
    if (!e.target.closest('.class-card__drag-handle') && !e.target.closest('.assignment-row__drag-handle')) {
      // Already handled above, but double-check
    }
  });
}

function cleanupDrag() {
  currentDrag = null;
  document.querySelectorAll('.dragging').forEach(el => el.classList.remove('dragging'));
  document.querySelectorAll('.drag-over').forEach(el => el.classList.remove('drag-over'));
}

function reorderClassesByDrop(draggedId, targetId) {
  const data = loadData();
  const sorted = [...data.classes].sort((a, b) => a.order - b.order);
  const ids = sorted.map(c => c.id);

  const fromIdx = ids.indexOf(draggedId);
  const toIdx = ids.indexOf(targetId);
  if (fromIdx === -1 || toIdx === -1) return;

  ids.splice(fromIdx, 1);
  ids.splice(toIdx, 0, draggedId);
  reorderClasses(ids);
}

function reorderAssignmentsByDrop(classId, draggedId, targetId) {
  const data = loadData();
  const cls = data.classes.find(c => c.id === classId);
  if (!cls) return;

  const sorted = [...cls.assignments].sort((a, b) => a.order - b.order);
  const ids = sorted.map(a => a.id);

  const fromIdx = ids.indexOf(draggedId);
  const toIdx = ids.indexOf(targetId);
  if (fromIdx === -1 || toIdx === -1) return;

  ids.splice(fromIdx, 1);
  ids.splice(toIdx, 0, draggedId);
  reorderAssignments(classId, ids);
}

// ─── Timer System ───────────────────────────────────
let timerInterval = null;

function startTimerTick() {
  tickTimers();
  timerInterval = setInterval(tickTimers, 1000);
}

function tickTimers() {
  const unlocked = getUnlockedApps();
  const data = loadData();
  const allEntries = data.unlockedApps;
  let needsFullRender = false;

  // Check for expired entries
  const now = Date.now();
  const activeIds = unlocked.map(u => u.appId);
  const hadExpired = allEntries.some(u => {
    const end = new Date(u.unlockedAt).getTime() + u.durationMinutes * 60000;
    return end <= now;
  });

  if (hadExpired) {
    // Clean up expired entries
    data.unlockedApps = data.unlockedApps.filter(u => {
      const end = new Date(u.unlockedAt).getTime() + u.durationMinutes * 60000;
      return end > now;
    });
    saveData(data);
    needsFullRender = true;
  }

  if (needsFullRender) {
    renderAll();
    return;
  }

  // Just update timer text (lightweight)
  unlocked.forEach(entry => {
    const timerEl = document.querySelector(`[data-timer-app="${entry.appId}"]`);
    if (timerEl) {
      timerEl.textContent = formatTimeRemaining(getRemainingMs(entry));
    }
  });
}

// ─── Init ───────────────────────────────────────────
document.addEventListener('DOMContentLoaded', init);
