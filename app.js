const STORAGE_SETTINGS = 'smokefree_settings';
const STORAGE_LOGS = 'smokefree_logs';

const setupScreen = document.getElementById('setupScreen');
const dashboard = document.getElementById('dashboard');
const settingsBtn = document.getElementById('settingsBtn');
const saveSettingsBtn = document.getElementById('saveSettingsBtn');
const logBtn = document.getElementById('logBtn');

const quitDateInput = document.getElementById('quitDateInput');
const cigsPerDayInput = document.getElementById('cigsPerDayInput');
const cigsPerPackInput = document.getElementById('cigsPerPackInput');
const pricePerPackInput = document.getElementById('pricePerPackInput');
const currencyInput = document.getElementById('currencyInput');

const logDateInput = document.getElementById('logDateInput');
const triggerInput = document.getElementById('triggerInput');
const outcomeInput = document.getElementById('outcomeInput');
const amountLabel = document.getElementById('amountLabel');
const amountInput = document.getElementById('amountInput');

let editingIndex = null;

function toLocalInputValue(timestamp) {
  const d = new Date(timestamp);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

function getSettings() {
  return JSON.parse(localStorage.getItem(STORAGE_SETTINGS));
}

function getLogs() {
  return JSON.parse(localStorage.getItem(STORAGE_LOGS)) || [];
}

function saveLogs(logs) {
  logs.sort((a, b) => b.timestamp - a.timestamp);
  localStorage.setItem(STORAGE_LOGS, JSON.stringify(logs));
}

function toggleAmountField() {
  if (outcomeInput.value === 'Lapsed') {
    amountLabel.classList.remove('hidden');
  } else {
    amountLabel.classList.add('hidden');
  }
}

outcomeInput.addEventListener('change', toggleAmountField);

function resetLogForm() {
  editingIndex = null;
  logDateInput.value = toLocalInputValue(Date.now());
  outcomeInput.value = 'Resisted';
  amountInput.value = '1';
  logBtn.textContent = 'Log Entry';
  toggleAmountField();
}

function showSetup(settings) {
  dashboard.classList.add('hidden');
  setupScreen.classList.remove('hidden');

  if (settings) {
    quitDateInput.value = settings.quitDate;
    cigsPerDayInput.value = settings.cigsPerDay;
    cigsPerPackInput.value = settings.cigsPerPack;
    pricePerPackInput.value = settings.pricePerPack;
    currencyInput.value = settings.currency;
  } else {
    quitDateInput.value = toLocalInputValue(Date.now());
  }
}

function updateStats() {
  const settings = getSettings();
  if (!settings) return;

  const logs = getLogs();
  const lapsedCount = logs
    .filter((l) => l.outcome === 'Lapsed')
    .reduce((sum, l) => sum + (Number(l.amount) || 1), 0);

  const diffMs = Math.max(0, Date.now() - new Date(settings.quitDate).getTime());
  const totalMinutes = Math.floor(diffMs / 60000);
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;

  const daysFloat = diffMs / (1000 * 60 * 60 * 24);
  const cigsAvoided = Math.max(0, daysFloat * settings.cigsPerDay - lapsedCount);
  const moneySaved = (cigsAvoided / settings.cigsPerPack) * settings.pricePerPack;

  document.getElementById('timeDisplay').textContent = `${days}d ${hours}h ${minutes}m`;
  document.getElementById('cigsDisplay').textContent = `${cigsAvoided.toFixed(1).replace(/\.0$/, '')} cigs`;
  document.getElementById('moneyDisplay').textContent = `${settings.currency}${moneySaved.toFixed(2)}`;
}

function renderLogs() {
  const list = document.getElementById('logList');
  const logs = getLogs();
  list.innerHTML = '';

  if (logs.length === 0) {
    list.innerHTML = '<li class="subtitle">No logs yet. Stay strong!</li>';
    return;
  }

  logs.forEach((log, index) => {
    const li = document.createElement('li');
    const date = new Date(log.timestamp).toLocaleString([], {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
    const badgeClass = log.outcome === 'Resisted' ? 'resisted' : 'lapsed';
    const qty = log.outcome === 'Lapsed' ? Number(log.amount) || 1 : null;
    const badgeText = qty ? `Smoked ${qty}` : 'Resisted';

    li.innerHTML = `
      <div>
        <strong>${log.trigger}</strong>
        <div class="subtitle">${date}</div>
      </div>
      <div class="log-actions">
        <span class="badge ${badgeClass}">${badgeText}</span>
        <button class="small-btn" data-edit="${index}">Edit</button>
        <button class="small-btn delete" data-del="${index}">✕</button>
      </div>
    `;
    list.appendChild(li);
  });

  list.querySelectorAll('[data-edit]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.edit);
      const log = getLogs()[idx];
      editingIndex = idx;
      logDateInput.value = toLocalInputValue(log.timestamp);
      triggerInput.value = log.trigger;
      outcomeInput.value = log.outcome;
      amountInput.value = log.amount || 1;
      toggleAmountField();
      logBtn.textContent = 'Save Changes';
      document.getElementById('logCard').scrollIntoView({ behavior: 'smooth' });
    });
  });

  list.querySelectorAll('[data-del]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const logs = getLogs();
      logs.splice(Number(btn.dataset.del), 1);
      saveLogs(logs);
      updateStats();
      renderLogs();
    });
  });
}

function showDashboard() {
  setupScreen.classList.add('hidden');
  dashboard.classList.remove('hidden');
  resetLogForm();
  updateStats();
  renderLogs();
}

settingsBtn.addEventListener('click', () => showSetup(getSettings()));

saveSettingsBtn.addEventListener('click', () => {
  const settings = {
    quitDate: quitDateInput.value,
    cigsPerDay: Number(cigsPerDayInput.value) || 10,
    cigsPerPack: Number(cigsPerPackInput.value) || 20,
    pricePerPack: Number(pricePerPackInput.value) || 180,
    currency: currencyInput.value || '₱'
  };
  localStorage.setItem(STORAGE_SETTINGS, JSON.stringify(settings));
  showDashboard();
});

logBtn.addEventListener('click', () => {
  const logs = getLogs();
  const entry = {
    timestamp: logDateInput.value ? new Date(logDateInput.value).getTime() : Date.now(),
    trigger: triggerInput.value,
    outcome: outcomeInput.value,
    amount: outcomeInput.value === 'Lapsed' ? Number(amountInput.value) || 1 : 0
  };

  if (editingIndex !== null) {
    logs[editingIndex] = entry;
  } else {
    logs.push(entry);
  }

  saveLogs(logs);
  resetLogForm();
  updateStats();
  renderLogs();
});

const initialSettings = getSettings();
if (initialSettings) {
  showDashboard();
} else {
  showSetup(null);
}
setInterval(updateStats, 30000);

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js');
  });
}
