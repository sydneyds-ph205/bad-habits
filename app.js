const STORAGE_SETTINGS = 'smokefree_settings';
const STORAGE_LOGS = 'smokefree_logs';

const ILLNESSES = [
  'chronic obstructive pulmonary disease (COPD)',
  'coronary heart disease and stroke',
  'lung, throat, and mouth cancers',
  'emphysema and permanent airway damage',
  'peripheral artery disease and poor circulation',
  'chronic bronchitis and recurring lung infections',
  'accelerated skin aging and gum disease'
];

const setupScreen = document.getElementById('setupScreen');
const dashboard = document.getElementById('dashboard');
const settingsBtn = document.getElementById('settingsBtn');
const saveSettingsBtn = document.getElementById('saveSettingsBtn');
const resetDataBtn = document.getElementById('resetDataBtn');
const logBtn = document.getElementById('logBtn');

const quitDateInput = document.getElementById('quitDateInput');
const cigsPerDayInput = document.getElementById('cigsPerDayInput');
const pricePerStickInput = document.getElementById('pricePerStickInput');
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

function formatQty(num) {
  return Number(num).toFixed(1).replace(/\.0$/, '');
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

function buildReminder(outcome, amount, indexForRotation) {
  const illness = ILLNESSES[indexForRotation % ILLNESSES.length];
  const dayNum = Math.max(1, indexForRotation + 1);
  if (outcome === 'Lapsed') {
    const qty = formatQty(amount || 1);
    return `Day ${dayNum}: Smoked ${qty} pcs. Do better. Did you know that smoking causes ${illness}?`;
  }
  return `Day ${dayNum} - Did not smoke - Did you know that smoking causes ${illness}? Congrats on your progress.`;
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
    pricePerStickInput.value = settings.pricePerStick;
    currencyInput.value = settings.currency;
  } else {
    quitDateInput.value = toLocalInputValue(Date.now());
  }
}

function updateStats() {
  const settings = getSettings();
  if (!settings) return;

  const logs = getLogs();
  const cigsPerDay = Number(settings.cigsPerDay) || 10;
  const pricePerStick = Number(settings.pricePerStick) || 10;
  const currency = settings.currency || '₱';

  const smokedQty = logs
    .filter((l) => l.outcome === 'Lapsed')
    .reduce((sum, l) => sum + (Number(l.amount) || 1), 0);

  const diffMs = Math.max(0, Date.now() - new Date(settings.quitDate).getTime());
  const totalMinutes = Math.floor(diffMs / 60000);
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;

  const daysFloat = diffMs / (1000 * 60 * 60 * 24);
  const baselineDailySpend = cigsPerDay * pricePerStick;
  const cigsAvoided = Math.max(0, daysFloat * cigsPerDay - smokedQty);

  const moneySpent = smokedQty * pricePerStick;
  const moneySaved = Math.max(0, daysFloat * baselineDailySpend - moneySpent);

  document.getElementById('timeDisplay').textContent = `${days}d ${hours}h ${minutes}m`;
  document.getElementById('baselineDisplay').textContent =
    `Baseline: ${currency}${baselineDailySpend.toFixed(2)} / day (${formatQty(cigsPerDay)} × ${currency}${pricePerStick})`;
  document.getElementById('savedDisplay').textContent = `${currency}${moneySaved.toFixed(2)}`;
  document.getElementById('spentDisplay').textContent = `${currency}${moneySpent.toFixed(2)}`;
  document.getElementById('cigsDisplay').textContent = `${formatQty(cigsAvoided)} cigs`;

  const reminderCard = document.getElementById('reminderCard');
  const reminderText = document.getElementById('reminderText');

  if (logs.length === 0) {
    reminderCard.classList.remove('alert');
    reminderText.textContent = `Baseline set to ${currency}${baselineDailySpend.toFixed(2)}/day. Log an entry to start your health reminders.`;
  } else {
    const latest = logs[0];
    reminderCard.classList.toggle('alert', latest.outcome === 'Lapsed');
    reminderText.textContent = latest.reminder || buildReminder(latest.outcome, latest.amount, logs.length - 1);
  }
}

function renderLogs() {
  const list = document.getElementById('logList');
  const logs = getLogs();
  list.innerHTML = '';

  if (logs.length === 0) {
    list.innerHTML = '<li class="subtitle">No logs yet. Stay strong!</li>';
    return;
  }

  const chronological = [...logs].sort((a, b) => a.timestamp - b.timestamp);

  logs.forEach((log, index) => {
    const li = document.createElement('li');
    const date = new Date(log.timestamp).toLocaleString([], {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
    const isLapsed = log.outcome === 'Lapsed';
    const qty = isLapsed ? Number(log.amount) || 1 : null;
    const badgeClass = isLapsed ? 'lapsed' : 'resisted';
    const badgeText = isLapsed ? `Smoked ${formatQty(qty)} pcs` : 'Resisted';

    const chronoIndex = chronological.findIndex((item) => item === log);
    const reminder = log.reminder || buildReminder(log.outcome, qty, chronoIndex >= 0 ? chronoIndex : index);

    li.innerHTML = `
      <div>
        <strong>${log.trigger}</strong>
        <div class="subtitle">${date}</div>
        <div class="log-note">${reminder}</div>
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
    pricePerStick: Number(pricePerStickInput.value) || 10,
    currency: currencyInput.value || '₱'
  };
  localStorage.setItem(STORAGE_SETTINGS, JSON.stringify(settings));
  showDashboard();
});

resetDataBtn.addEventListener('click', () => {
  const confirmed = confirm('Delete all saved logs and reset your tracker settings?');
  if (!confirmed) return;

  localStorage.removeItem(STORAGE_LOGS);
  localStorage.removeItem(STORAGE_SETTINGS);
  editingIndex = null;
  showSetup(null);
});

logBtn.addEventListener('click', () => {
  const logs = getLogs();
  const timestamp = logDateInput.value ? new Date(logDateInput.value).getTime() : Date.now();
  const outcome = outcomeInput.value;
  const amount = outcome === 'Lapsed' ? Number(amountInput.value) || 1 : 0;

  const draft = logs.slice();
  if (editingIndex !== null) {
    draft[editingIndex] = { timestamp, trigger: triggerInput.value, outcome, amount };
  } else {
    draft.push({ timestamp, trigger: triggerInput.value, outcome, amount });
  }
  draft.sort((a, b) => a.timestamp - b.timestamp);
  const rotationIdx = draft.findIndex((item) => item.timestamp === timestamp && item.outcome === outcome);

  const entry = {
    timestamp,
    trigger: triggerInput.value,
    outcome,
    amount,
    reminder: buildReminder(outcome, amount, rotationIdx >= 0 ? rotationIdx : draft.length - 1)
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
