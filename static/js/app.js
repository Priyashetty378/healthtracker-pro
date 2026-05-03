/* ─── app.js — Dashboard logic: Logs, Goals, Charts ─── */

// ── Global state ──
let allLogs  = [];
let allGoals = [];
let charts   = {};   // stores Chart.js instances so we can destroy/recreate

// ══════════════════════════════════════════
// INIT — Run on page load
// ══════════════════════════════════════════
window.addEventListener('DOMContentLoaded', async () => {
  await loadUser();
  await loadDashboard();
  setGreeting();
  setTodayDate();
});

// ── Set "Good morning/afternoon/evening" greeting ──
function setGreeting() {
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening';
  document.getElementById('greeting').textContent = greeting;
}

// ── Set today's date as default in the log modal ──
function setTodayDate() {
  const today = new Date().toISOString().split('T')[0];
  document.getElementById('logDate').value = today;
}

// ── Load current user info ──
async function loadUser() {
  const res  = await fetch('/api/auth/me');
  if (res.status === 401) return window.location.href = '/';
  const user = await res.json();
  document.getElementById('sidebarUsername').textContent = user.name.split(' ')[0];
  document.getElementById('headerName').textContent = user.name.split(' ')[0];
}

// ── Load all data for the overview tab ──
async function loadDashboard() {
  await Promise.all([loadLogs(), loadGoals(), loadAnalytics()]);
}

// ══════════════════════════════════════════
// TAB NAVIGATION
// ══════════════════════════════════════════
function showTab(tabName) {
  // Hide all tabs
  document.querySelectorAll('.tab-section').forEach(s => s.classList.add('hidden'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));

  // Show selected tab
  document.getElementById(tabName + 'Tab').classList.remove('hidden');
  document.getElementById('tab-' + tabName).classList.add('active');
}

// ══════════════════════════════════════════
// HEALTH LOGS — CRUD
// ══════════════════════════════════════════

async function loadLogs() {
  const res  = await fetch('/api/logs');
  allLogs    = await res.json();
  renderLogsTable();
}

function renderLogsTable() {
  const tbody = document.getElementById('logsBody');

  if (!allLogs.length) {
    tbody.innerHTML = '<tr><td colspan="8" class="empty-row">No logs yet. Add your first health log!</td></tr>';
    return;
  }

  tbody.innerHTML = allLogs.map(l => `
    <tr>
      <td>${formatDate(l.log_date)}</td>
      <td>${l.weight_kg ?? '—'}</td>
      <td>${l.calories ?? '—'}</td>
      <td>${l.water_ml ?? '—'}</td>
      <td>${l.steps ? l.steps.toLocaleString() : '—'}</td>
      <td>${l.sleep_hours ?? '—'}</td>
      <td>${l.mood ? `<span class="mood-badge mood-${l.mood}">${moodEmoji(l.mood)} ${l.mood}</span>` : '—'}</td>
      <td style="display:flex;gap:6px;">
        <button class="btn-icon" onclick="editLog(${l.id})"><i class="fa-solid fa-pen"></i></button>
        <button class="btn-danger" onclick="deleteLog(${l.id})"><i class="fa-solid fa-trash"></i></button>
      </td>
    </tr>
  `).join('');
}

// ── Open blank log modal for adding ──
function openLogModal(prefillId = null) {
  clearLogForm();
  document.getElementById('logModalTitle').textContent = 'Add Health Log';
  document.getElementById('logId').value = '';
  setTodayDate();
  showModal('logModal');
}

// ── Populate form with existing data for editing ──
function editLog(id) {
  const log = allLogs.find(l => l.id === id);
  if (!log) return;

  document.getElementById('logModalTitle').textContent = 'Edit Health Log';
  document.getElementById('logId').value     = id;
  document.getElementById('logDate').value   = log.log_date;
  document.getElementById('logWeight').value = log.weight_kg || '';
  document.getElementById('logCalories').value = log.calories || '';
  document.getElementById('logWater').value  = log.water_ml || '';
  document.getElementById('logSteps').value  = log.steps || '';
  document.getElementById('logSleep').value  = log.sleep_hours || '';
  document.getElementById('logMood').value   = log.mood || '';
  document.getElementById('logNotes').value  = log.notes || '';

  showModal('logModal');
}

// ── Save (create or update) a log ──
async function saveLog() {
  hideError('logError');

  const id = document.getElementById('logId').value;
  const payload = {
    log_date:    document.getElementById('logDate').value,
    weight_kg:   parseFloat(document.getElementById('logWeight').value)   || null,
    calories:    parseInt(document.getElementById('logCalories').value)   || null,
    water_ml:    parseInt(document.getElementById('logWater').value)      || null,
    steps:       parseInt(document.getElementById('logSteps').value)      || null,
    sleep_hours: parseFloat(document.getElementById('logSleep').value)    || null,
    mood:        document.getElementById('logMood').value                 || null,
    notes:       document.getElementById('logNotes').value               || null,
  };

  if (!payload.log_date) return showError('logError', 'Please select a date.');

  const url    = id ? `/api/logs/${id}` : '/api/logs';
  const method = id ? 'PUT' : 'POST';

  const res  = await fetch(url, { method, headers: {'Content-Type':'application/json'}, body: JSON.stringify(payload) });
  const data = await res.json();

  if (!res.ok) return showError('logError', data.error || 'Failed to save log.');

  hideModal('logModal');
  showToast(id ? 'Log updated!' : 'Log added!', 'success');
  await loadDashboard();
}

// ── Delete a log ──
async function deleteLog(id) {
  if (!confirm('Delete this log?')) return;

  const res = await fetch(`/api/logs/${id}`, { method: 'DELETE' });
  if (res.ok) {
    showToast('Log deleted', 'success');
    await loadDashboard();
  }
}

function clearLogForm() {
  ['logWeight','logCalories','logWater','logSteps','logSleep','logNotes'].forEach(id => document.getElementById(id).value = '');
  document.getElementById('logMood').value = '';
}

// ══════════════════════════════════════════
// GOALS — CRUD
// ══════════════════════════════════════════

async function loadGoals() {
  const res  = await fetch('/api/goals');
  allGoals   = await res.json();
  renderGoals();
}

function renderGoals() {
  const grid = document.getElementById('goalsGrid');

  if (!allGoals.length) {
    grid.innerHTML = `<div class="empty-state"><i class="fa-solid fa-bullseye"></i><p>No goals yet. Set your first health goal!</p></div>`;
    return;
  }

  grid.innerHTML = allGoals.map(g => `
    <div class="goal-card ${g.achieved ? 'achieved' : ''}">
      <div class="goal-title">
        ${g.achieved ? '✅' : '🎯'} ${g.title}
      </div>
      <div class="goal-meta">
        ${g.target_type ? `<strong>Target:</strong> ${g.target_value} ${g.target_type}` : ''}
        ${g.deadline ? ` &nbsp;|&nbsp; <strong>Deadline:</strong> ${formatDate(g.deadline)}` : ''}
      </div>
      <div class="goal-actions">
        ${!g.achieved ? `<button class="btn-success" onclick="markGoalDone(${g.id})"><i class="fa-solid fa-check"></i> Done</button>` : '<span style="color:var(--green);font-size:0.85rem;font-weight:600;">Achieved! 🎉</span>'}
        <button class="btn-danger" onclick="deleteGoal(${g.id})"><i class="fa-solid fa-trash"></i></button>
      </div>
    </div>
  `).join('');
}

function openGoalModal() {
  document.getElementById('goalTitle').value    = '';
  document.getElementById('goalType').value     = '';
  document.getElementById('goalValue').value    = '';
  document.getElementById('goalDeadline').value = '';
  hideError('goalError');
  showModal('goalModal');
}

async function saveGoal() {
  hideError('goalError');

  const title = document.getElementById('goalTitle').value.trim();
  if (!title) return showError('goalError', 'Goal title is required.');

  const payload = {
    title,
    target_type:  document.getElementById('goalType').value    || null,
    target_value: parseFloat(document.getElementById('goalValue').value) || null,
    deadline:     document.getElementById('goalDeadline').value || null,
  };

  const res  = await fetch('/api/goals', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify(payload) });
  const data = await res.json();

  if (!res.ok) return showError('goalError', data.error || 'Failed to create goal.');

  hideModal('goalModal');
  showToast('Goal created! 🎯', 'success');
  await loadGoals();
}

async function markGoalDone(id) {
  await fetch(`/api/goals/${id}`, { method: 'PUT', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ achieved: true }) });
  showToast('Goal achieved! 🎉', 'success');
  await loadGoals();
}

async function deleteGoal(id) {
  if (!confirm('Delete this goal?')) return;
  await fetch(`/api/goals/${id}`, { method: 'DELETE' });
  showToast('Goal deleted', 'success');
  await loadGoals();
}

// ══════════════════════════════════════════
// ANALYTICS — Charts
// ══════════════════════════════════════════

async function loadAnalytics() {
  const res  = await fetch('/api/analytics/summary');
  const data = await res.json();

  if (!data.trend) return;

  // Update stat cards
  document.getElementById('statSteps').textContent  = data.total_steps?.toLocaleString()  || '—';
  document.getElementById('statWeight').textContent = data.avg_weight  || '—';
  document.getElementById('statSleep').textContent  = data.avg_sleep   || '—';
  document.getElementById('statWater').textContent  = data.avg_water   || '—';

  const labels = data.trend.map(d => formatDateShort(d.date));

  // ── Steps bar chart (overview) ──
  drawChart('stepsChart', 'bar', labels, data.trend.map(d => d.steps || 0), 'Steps', '#6C63FF');

  // ── Mood doughnut chart ──
  const moodCounts = {};
  data.trend.forEach(d => { if (d.mood) moodCounts[d.mood] = (moodCounts[d.mood] || 0) + 1; });
  const moodColors = { happy:'#22c55e', neutral:'#3b82f6', stressed:'#f97316', tired:'#a855f7' };
  if (Object.keys(moodCounts).length) {
    drawDoughnut('moodChart', Object.keys(moodCounts), Object.values(moodCounts), Object.keys(moodCounts).map(m => moodColors[m]));
  }

  // ── Analytics tab charts ──
  drawChart('weightChart', 'line', labels, data.trend.map(d => d.weight || null), 'Weight (kg)', '#3b82f6');
  drawChart('sleepChart',  'bar',  labels, data.trend.map(d => d.sleep  || 0),    'Sleep (hrs)', '#a855f7');
  drawChart('waterChart',  'bar',  labels, data.trend.map(d => d.water  || 0),    'Water (ml)',  '#f97316');
}

// Generic chart drawer
function drawChart(canvasId, type, labels, data, label, color) {
  const ctx = document.getElementById(canvasId);
  if (!ctx) return;
  if (charts[canvasId]) charts[canvasId].destroy();  // destroy previous instance

  charts[canvasId] = new Chart(ctx, {
    type,
    data: {
      labels,
      datasets: [{
        label,
        data,
        backgroundColor: type === 'bar' ? color + '66' : color + '22',
        borderColor: color,
        borderWidth: 2,
        borderRadius: type === 'bar' ? 6 : 0,
        fill: type === 'line',
        tension: 0.4,
        pointBackgroundColor: color,
        spanGaps: true,
      }]
    },
    options: {
      responsive: true,
      plugins: { legend: { display: false } },
      scales: {
        x: { grid: { color: '#2a2f45' }, ticks: { color: '#8892a4' } },
        y: { grid: { color: '#2a2f45' }, ticks: { color: '#8892a4' } }
      }
    }
  });
}

function drawDoughnut(canvasId, labels, data, colors) {
  const ctx = document.getElementById(canvasId);
  if (!ctx) return;
  if (charts[canvasId]) charts[canvasId].destroy();

  charts[canvasId] = new Chart(ctx, {
    type: 'doughnut',
    data: { labels, datasets: [{ data, backgroundColor: colors, borderWidth: 0, hoverOffset: 6 }] },
    options: { responsive: true, plugins: { legend: { position: 'bottom', labels: { color: '#8892a4', padding: 12 } } } }
  });
}

// ══════════════════════════════════════════
// UI HELPERS
// ══════════════════════════════════════════

function showModal(id)  { document.getElementById(id).classList.remove('hidden'); }
function hideModal(id)  { document.getElementById(id).classList.add('hidden'); }
function hideError(id)  { document.getElementById(id).classList.add('hidden'); }
function showError(id, msg) {
  const el = document.getElementById(id);
  el.textContent = msg;
  el.classList.remove('hidden');
}

function showToast(message, type = 'success') {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.className   = `toast ${type}`;
  toast.classList.remove('hidden');
  setTimeout(() => toast.classList.add('hidden'), 3000);
}

// Format ISO date to "12 Jan 2025"
function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

// Short format for charts: "12 Jan"
function formatDateShort(iso) {
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

function moodEmoji(mood) {
  return { happy:'😊', neutral:'😐', stressed:'😰', tired:'😴' }[mood] || '';
}

// ── Logout ──
async function doLogout() {
  await fetch('/api/auth/logout', { method: 'POST' });
  window.location.href = '/';
}
