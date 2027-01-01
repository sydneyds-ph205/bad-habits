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

function getSettings() {
  return JSON.parse(localStorage.getItem(STORAGE_SETTINGS));
}

function getLogs() {
  return JSON.parse(localStorage.getItem(STORAGE_LOGS)) || [];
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
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    quitDateInput.value = now.toISOString().slice(0, 16);
  }
}

function updateStats() {
  const settings = getSettings();
  if (!settings) return;

  const logs = getLogs();
  const lapsedCount = logs.filter((l) => l.outcome === 'Lapsed').length;

  const diffMs = Math.max(0, Date.now() - new Date(settings.quitDate).getTime());
  const totalMinutes = Math.floor(diffMs / 60000);
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;

  const daysFloat = diffMs / (1000 * 60 * 60 * 24);
  const cigsAvoided = Math.max(0, Math.floor(daysFloat * settings.cigsPerDay) - lapsedCount);
  const moneySaved = (cigsAvoided / settings.cigsPerPack) * settings.pricePerPack;

  document.getElementById('timeDisplay').textContent = `${days}d ${hours}h ${minutes}m`;
  document.getElementById('cigsDisplay').textContent = `${cigsAvoided} cigs`;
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

  logs.slice(0, 15).forEach((log) => {
    const li = document.createElement('li');
    const date = new Date(log.timestamp).toLocaleString([], {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
    const badgeClass = log.outcome === 'Resisted' ? 'resisted' : 'lapsed';

    li.innerHTML = `
      <div>
        <strong>${log.trigger}</strong>
        <div class="subtitle">${date}</div>
      </div>
      <span class="badge ${badgeClass}">${log.outcome}</span>
    `;
    list.appendChild(li);
  });
}

function showDashboard() {
  setupScreen.classList.add('hidden');
  dashboard.classList.remove('hidden');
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
  logs.unshift({
    timestamp: Date.now(),
    trigger: document.getElementById('triggerInput').value,
    outcome: document.getElementById('outcomeInput').value
  });
  localStorage.setItem(STORAGE_LOGS, JSON.stringify(logs));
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