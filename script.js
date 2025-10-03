// Constants and state
const INR = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 2 }); // Currency formatter [web:55][web:52][web:51]

const appointmentTypes = {
    'conveyance-sale': 'મિલ્કત ફેરખત/વેચાણ (Conveyance / Sale)',
    'mortgage': 'ગીરો ખત (Mortgage)',
    'gift': 'બક્ષિસ (Gift)',
    'lease': 'ભાડા કરાર/ પટ્ટો (Lease)',
    'cancellation': 'રદ્દીકરણ (Cancellation)',
    'partnership-deed': 'ભાગીદારી ખત (Partnership Deed)',
    'poa': 'કુલમુખત્યારનામુ (Power Of Attorney)',
    'trust': 'ટ્રસ્ટ (Trust)',
    'settlement': 'વ્યવસ્થાપત્ર (Settlement)',
    'agreement': 'કરાર (Agreement)',
    'bond': 'બોન્ડ (Bond)',
    'release': 'ફારગતી (Release)',
    'adoption-deed': 'દત્તક ખત (Adoption Deed)',
    'divorce': 'છુટા-છેડા (Divorce)',
    'will': 'વસીયત (Will)',
    'partition': 'વહેચણી (Partition)',
    'duplicate-counterpart': 'સામો લેખ અથવા બીજી નકલ (Duplicate or Counterpart)',
}; // Single source of truth [web:52]

let transactions = JSON.parse(localStorage.getItem('transactions')) || [];

// Elements
const typeExpense = document.getElementById('typeExpense');
const typeIncome = document.getElementById('typeIncome');
const incomeSubTypeWrapper = document.getElementById('incomeSubTypeWrapper');
const incomeSubType = document.getElementById('incomeSubType');

const purpose = document.getElementById('purpose');
const amountEl = document.getElementById('amount');
const dateTime = document.getElementById('dateTime');
const notes = document.getElementById('notes');

const officeTypeWrapper = document.getElementById('officeTypeWrapper');
const officeType = document.getElementById('officeType');

// Appointments
const appointmentTypeWrapper = document.getElementById('appointmentTypeWrapper');
const appointmentType = document.getElementById('appointmentType');
const documentsFromWrapper = document.getElementById('documentsFromWrapper');
const documentsFrom = document.getElementById('documentsFrom');
const documentsClientWrapper = document.getElementById('documentsClientWrapper');
const clientName = document.getElementById('clientName');

const labelPurpose = document.getElementById('labelPurpose');

const transactionsList = document.getElementById('transactionsList');
const clearAllBtn = document.getElementById('clearAll');

const totalIncomeEl = document.getElementById('totalIncome');
const totalExpensesEl = document.getElementById('totalExpenses');
const netBalanceEl = document.getElementById('netBalance');
const officeIncomeEl = document.getElementById('officeIncome');
const appointmentsIncomeEl = document.getElementById('appointmentsIncome');
const otherIncomeEl = document.getElementById('otherIncome');

const todaySpendingEl = document.getElementById('todaySpending');
const weeklyAvgEl = document.getElementById('weeklyAvg');
const topSpendingEl = document.getElementById('topSpending');
const savingsRateEl = document.getElementById('savingsRate');

const exportSpinner = document.getElementById('exportSpinner');

const filterType = document.getElementById('filterType');
const filterFrom = document.getElementById('filterFrom');
const filterTo = document.getElementById('filterTo');
const searchText = document.getElementById('searchText');
const applyFiltersBtn = document.getElementById('applyFilters');
const resetFiltersBtn = document.getElementById('resetFilters');

const exportCsvBtn = document.getElementById('exportCsv');
const exportOfficeCsv = document.getElementById('exportOfficeCsv');
const exportAppointmentsCsv = document.getElementById('exportAppointmentsCsv');
const exportOtherCsv = document.getElementById('exportOtherCsv');
const exportExpenseCsv = document.getElementById('exportExpenseCsv');
const exportAllTypeWiseCsv = document.getElementById('exportAllTypeWiseCsv');
const exportJsonBtn = document.getElementById('exportJson');
const importJsonInput = document.getElementById('importJson');

// State
let selectedType = 'expense';

// Utilities
function formatINR(n) { return INR.format(n || 0); } // [web:55][web:52]
function escapeHtml(str) { if (!str) return ''; return String(str).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": "&#39;" }[m])); } // XSS guard
function startOfDay(d) { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; } // normalize date
function sameDay(a, b) { return startOfDay(a).getTime() === startOfDay(b).getTime(); } // robust today compare [web:57]
function toYMD(d) { const x = new Date(d); const y = x.getFullYear(); const m = String(x.getMonth() + 1).padStart(2, '0'); const dd = String(x.getDate()).padStart(2, '0'); return `${y}-${m}-${dd}`; } // filter helpers
function clampAmount(v) { return Math.max(0, Number(v) || 0); }

// Filters
function getTransactionsByType(type, subType) {
    return transactions.filter(t => {
        if (type && t.type !== type) return false;
        if (subType && t.subType !== subType) return false;
        return true;
    });
} // reusable [web:52]

// Populate appointment types select from map
function populateAppointmentSelect() {
    appointmentType.innerHTML = '';
    Object.entries(appointmentTypes).forEach(([value, label]) => {
        const opt = document.createElement('option');
        opt.value = value;
        opt.textContent = label;
        appointmentType.appendChild(opt);
    });
} // single source [web:52]

// Initialize dateTime default, preserve on submit
function presetDateTime() {
    const now = new Date();
    const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000); // adjust to local for datetime-local [web:67]
    dateTime.value = local.toISOString().slice(0, 16); // YYYY-MM-DDTHH:mm [web:57]
}

// Type selector
function setActiveType(type) {
    selectedType = type;
    if (type === 'income') {
        typeIncome.classList.add('active');
        typeExpense.classList.remove('active');
        incomeSubTypeWrapper.style.display = 'block';
        updateIncomeSubTypeUI();
    } else {
        typeExpense.classList.add('active');
        typeIncome.classList.remove('active');
        incomeSubTypeWrapper.style.display = 'none';
        officeTypeWrapper.style.display = 'none';
        appointmentTypeWrapper.style.display = 'none';
        documentsFromWrapper.style.display = 'none';
        documentsClientWrapper.style.display = 'none';
        labelPurpose.textContent = 'Purpose / Where used';
    }
}

typeExpense.addEventListener('click', () => setActiveType('expense'));
typeIncome.addEventListener('click', () => setActiveType('income'));
typeExpense.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') setActiveType('expense'); });
typeIncome.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') setActiveType('income'); });

// Subtype UI + validation toggles
incomeSubType.addEventListener('change', updateIncomeSubTypeUI);
function updateIncomeSubTypeUI() {
    const v = incomeSubType.value;
    officeTypeWrapper.style.display = 'none';
    appointmentTypeWrapper.style.display = 'none';
    documentsFromWrapper.style.display = 'none';
    documentsClientWrapper.style.display = 'none';

    // reset requirements
    documentsFrom.required = false;
    clientName.required = false;
    purpose.required = false;

    if (v === 'office') {
        officeTypeWrapper.style.display = 'block';
        labelPurpose.textContent = 'Description (office)';
        purpose.required = true;
    } else if (v === 'appointments') {
        appointmentTypeWrapper.style.display = 'block';
        documentsFromWrapper.style.display = 'block';
        documentsClientWrapper.style.display = 'block';
        labelPurpose.textContent = 'Description (appointments)';
        documentsFrom.required = true;
        clientName.required = true;
        purpose.required = true;
    } else {
        labelPurpose.textContent = 'Description';
        purpose.required = true;
    }
}

// Validation helper
function validateForm() {
    const amt = clampAmount(amountEl.value);
    if (!amt || amt < 0.01) {
        alert('Enter a valid amount (≥ 0.01)');
        amountEl.focus();
        return false;
    }
    if (selectedType === 'income') {
        const st = incomeSubType.value;
        if (st === 'appointments') {
            if (!documentsFrom.value.trim()) { alert('From is required for Appointments'); documentsFrom.focus(); return false; }
            if (!clientName.value.trim()) { alert('Client Name is required for Appointments'); clientName.focus(); return false; }
        }
        if (!purpose.value.trim()) { alert('Description is required'); purpose.focus(); return false; }
    } else {
        if (!purpose.value.trim()) { alert('Purpose is required'); purpose.focus(); return false; }
    }
    return true;
}

// CSV utils
function toCsv(rows) {
    const esc = v => {
        if (v === null || v === undefined) return '';
        const s = String(v).replace(/"/g, '""');
        return /[",\n]/.test(s) ? `"${s}"` : s;
    };
    return rows.map(r => r.map(esc).join(',')).join('\n');
} // [web:70]

function downloadCsv(filename, rows) {
    const csv = toCsv(rows);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
} // Blob pattern [web:70]

function buildRows(list) {
    const header = ['id', 'type', 'subType', 'description', 'officeType', 'appointmentType', 'from', 'clientName', 'amount', 'date', 'notes'];
    const rows = [header];
    list.forEach(t => {
        rows.push([
            t.id,
            t.type,
            t.subType,
            t.description || '',
            t.officeType || '',
            t.appointmentType || '',
            t.documentsFrom || '',
            t.clientName || '',
            t.amount,
            t.date,
            t.notes || ''
        ]);
    });
    return rows;
}

// Backup/restore JSON
function downloadJson(filename, data) {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
} // [web:58][web:63]

exportJsonBtn.addEventListener('click', () => {
    downloadJson('transactions_backup.json', { version: 1, exportedAt: new Date().toISOString(), transactions });
});

importJsonInput.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
        const text = await file.text();
        const payload = JSON.parse(text);
        if (!payload || !Array.isArray(payload.transactions)) throw new Error('Invalid backup format');
        transactions = payload.transactions;
        localStorage.setItem('transactions', JSON.stringify(transactions));
        renderTransactions();
        updateStats();
        alert('Restore successful');
    } catch (err) {
        alert('Failed to restore: ' + err.message);
    } finally {
        importJsonInput.value = '';
    }
}); // [web:58][web:63]

// Form submit
document.getElementById('transactionForm').addEventListener('submit', function (e) {
    e.preventDefault();
    if (!validateForm()) return;

    const amt = clampAmount(amountEl.value);
    const currentDT = dateTime.value ? new Date(dateTime.value) : new Date();
    const dtISO = currentDT.toISOString(); // store ISO [web:57]

    const tx = {
        id: Date.now(),
        type: selectedType, // 'income' | 'expense'
        subType: selectedType === 'income' ? incomeSubType.value : 'expense',
        description: purpose.value.trim() || (selectedType === 'income' ? (incomeSubType.value + ' income') : 'Expense'),
        officeType: officeType.value.trim() || null,
        appointmentType: (selectedType === 'income' && incomeSubType.value === 'appointments') ? (appointmentType.value || null) : null,
        documentsFrom: documentsFrom.value.trim() || null,
        clientName: clientName.value.trim() || null,
        amount: amt,
        date: dtISO,
        notes: notes.value.trim()
    };

    transactions.push(tx);
    localStorage.setItem('transactions', JSON.stringify(transactions));

    // Keep current datetime convenience
    const currentDTLocal = dateTime.value;

    this.reset();
    setActiveType('expense');
    if (currentDTLocal) dateTime.value = currentDTLocal; else presetDateTime();

    renderTransactions();
    updateStats();
});

// Render list with icons and filters
function txIcon(tx) {
    if (tx.type === 'income') {
        if (tx.subType === 'office') return '<i class="fas fa-briefcase text-success" aria-hidden="true"></i>';
        if (tx.subType === 'appointments') return '<i class="fas fa-file-signature text-success" aria-hidden="true"></i>';
        return '<i class="fas fa-coins text-success" aria-hidden="true"></i>';
    }
    return '<i class="fas fa-receipt text-danger" aria-hidden="true"></i>';
}

function formatTxMeta(tx) {
    const d = new Date(tx.date);
    const dateStr = d.toLocaleString();
    if (tx.type === 'expense') {
        return `Expense • ${dateStr}`;
    }
    if (tx.subType === 'office') {
        return `Office${tx.officeType ? ' • ' + escapeHtml(tx.officeType) : ''} • ${dateStr}`;
    }
    if (tx.subType === 'appointments') {
        const label = appointmentTypes[tx.appointmentType] || 'Appointments';
        return `${label}${tx.documentsFrom ? ' • ' + escapeHtml(tx.documentsFrom) : ''}${tx.clientName ? ' • ' + escapeHtml(tx.clientName) : ''} • ${dateStr}`;
    }
    return `Other • ${dateStr}`;
} // reused map [web:52]

function applyCurrentFilters(list) {
    const t = filterType.value;
    const from = filterFrom.value ? new Date(filterFrom.value) : null;
    const to = filterTo.value ? new Date(filterTo.value) : null;
    const q = searchText.value.trim().toLowerCase();
    return list.filter(tx => {
        if (t !== 'all' && tx.type !== t) return false;
        const d = new Date(tx.date);
        if (from && d < startOfDay(from)) return false;
        if (to && d > new Date(startOfDay(to).getTime() + 86400000 - 1)) return false;
        if (q) {
            const hay = `${tx.description || ''} ${tx.documentsFrom || ''} ${tx.clientName || ''}`.toLowerCase();
            if (!hay.includes(q)) return false;
        }
        return true;
    });
}

function renderTransactions() {
    const list = applyCurrentFilters(transactions);
    transactionsList.innerHTML = '';
    if (list.length === 0) {
        transactionsList.innerHTML = '<div style="opacity:0.85">No transactions found.</div>';
        return;
    }

    list.slice().reverse().forEach(tx => {
        const wrapper = document.createElement('div');
        wrapper.className = 'transaction-item';

        const left = document.createElement('div');
        left.innerHTML = `<div style="font-weight:600; display:flex; align-items:center; gap:8px;">
        ${txIcon(tx)} <span>${escapeHtml(tx.description)}</span>
      </div>
      <div style="font-size:12px;opacity:0.8;margin-top:4px">${formatTxMeta(tx)}</div>`;

        const right = document.createElement('div');
        right.style.display = 'flex';
        right.style.alignItems = 'center';
        right.style.gap = '8px';

        const amt = document.createElement('div');
        amt.innerHTML = `<span class="badge-light" style="color:${tx.type === 'income' ? '#10b981' : '#ef4444'}">${formatINR(tx.amount)}</span>`;

        const del = document.createElement('button');
        del.className = 'btn btn-sm btn-outline-light';
        del.setAttribute('aria-label', 'Delete transaction');
        del.innerHTML = '<i class="fas fa-trash" aria-hidden="true"></i>';
        del.addEventListener('click', () => { if (confirm('Delete this transaction?')) deleteTransaction(tx.id); });

        right.appendChild(amt);
        right.appendChild(del);

        wrapper.appendChild(left);
        wrapper.appendChild(right);
        transactionsList.appendChild(wrapper);
    });
}

// Delete
function deleteTransaction(id) {
    transactions = transactions.filter(t => t.id !== id);
    localStorage.setItem('transactions', JSON.stringify(transactions));
    renderTransactions();
    updateStats();
}

// Stats
function updateStats() {
    const income = getTransactionsByType('income').reduce((s, t) => s + t.amount, 0);
    const expenses = getTransactionsByType('expense').reduce((s, t) => s + t.amount, 0);
    const net = income - expenses;

    const officeIncome = getTransactionsByType('income', 'office').reduce((s, t) => s + t.amount, 0);
    const appointmentsIncome = getTransactionsByType('income', 'appointments').reduce((s, t) => s + t.amount, 0);
    const otherIncome = getTransactionsByType('income', 'other').reduce((s, t) => s + t.amount, 0);

    totalIncomeEl.textContent = formatINR(income);
    totalExpensesEl.textContent = formatINR(expenses);
    netBalanceEl.textContent = formatINR(net);
    officeIncomeEl.textContent = formatINR(officeIncome);
    appointmentsIncomeEl.textContent = formatINR(appointmentsIncome);
    otherIncomeEl.textContent = formatINR(otherIncome);

    // Today expenses robust
    const today = new Date();
    const todayExpenses = getTransactionsByType('expense').filter(t => sameDay(new Date(t.date), today));
    const todaySpent = todayExpenses.reduce((s, t) => s + t.amount, 0);
    todaySpendingEl.textContent = formatINR(todaySpent); // robust compare [web:57]

    // Weekly average by active days
    const sevenDaysAgo = startOfDay(new Date(Date.now() - 6 * 86400000));
    const last7 = getTransactionsByType('expense').filter(t => startOfDay(new Date(t.date)) >= sevenDaysAgo);
    const byDay = new Map();
    last7.forEach(t => {
        const key = toYMD(t.date);
        byDay.set(key, (byDay.get(key) || 0) + t.amount);
    });
    const total7 = Array.from(byDay.values()).reduce((s, v) => s + v, 0);
    const daysWithSpend = byDay.size || 1;
    const weeklyAvg = total7 / daysWithSpend;
    weeklyAvgEl.textContent = formatINR(weeklyAvg);

    // Top spending by simple category -> use description lowercased trimmed
    const catMap = {};
    getTransactionsByType('expense').forEach(t => {
        const key = (t.description || 'other').trim().toLowerCase();
        catMap[key] = (catMap[key] || 0) + t.amount;
    });
    const sorted = Object.entries(catMap).sort((a, b) => b[1] - a[1]);
    topSpendingEl.textContent = sorted.length ? sorted[0][0] : '-';

    const savingsRate = income > 0 ? ((income - expenses) / income) * 100 : 0;
    savingsRateEl.textContent = `${savingsRate.toFixed(1)}%`;
}

// Clear all
clearAllBtn.addEventListener('click', () => {
    if (confirm('Delete all transactions?')) {
        transactions = [];
        localStorage.removeItem('transactions');
        renderTransactions();
        updateStats();
    }
});

// Filters
applyFiltersBtn.addEventListener('click', () => renderTransactions());
resetFiltersBtn.addEventListener('click', () => {
    filterType.value = 'all';
    filterFrom.value = '';
    filterTo.value = '';
    searchText.value = '';
    renderTransactions();
});

// CSV exports with spinner
function withSpinner(fn) {
    exportSpinner.classList.remove('visually-hidden');
    setTimeout(() => {
        try { fn(); } finally { exportSpinner.classList.add('visually-hidden'); }
    }, 0);
} // simple UI feedback for large datasets

exportCsvBtn.addEventListener('click', () => {
    if (!transactions.length) { alert('No transactions to export'); return; }
    withSpinner(() => downloadCsv('transactions.csv', buildRows(transactions)));
});

exportOfficeCsv.addEventListener('click', (e) => {
    e.preventDefault();
    const list = getTransactionsByType('income', 'office');
    if (!list.length) return alert('No Office income to export');
    withSpinner(() => downloadCsv('income_office.csv', buildRows(list)));
});

exportAppointmentsCsv.addEventListener('click', (e) => {
    e.preventDefault();
    const list = getTransactionsByType('income', 'appointments');
    if (!list.length) return alert('No Appointments income to export');
    withSpinner(() => downloadCsv('income_appointments.csv', buildRows(list)));
});

exportOtherCsv.addEventListener('click', (e) => {
    e.preventDefault();
    const list = getTransactionsByType('income', 'other');
    if (!list.length) return alert('No Other income to export');
    withSpinner(() => downloadCsv('income_other.csv', buildRows(list)));
});

exportExpenseCsv.addEventListener('click', (e) => {
    e.preventDefault();
    const list = getTransactionsByType('expense');
    if (!list.length) return alert('No expenses to export');
    withSpinner(() => downloadCsv('expenses.csv', buildRows(list)));
});

exportAllTypeWiseCsv.addEventListener('click', (e) => {
    e.preventDefault();
    const groups = [
        { name: 'income_office.csv', list: getTransactionsByType('income', 'office') },
        { name: 'income_appointments.csv', list: getTransactionsByType('income', 'appointments') },
        { name: 'income_other.csv', list: getTransactionsByType('income', 'other') },
        { name: 'expenses.csv', list: getTransactionsByType('expense') },
    ];
    let any = false;
    withSpinner(() => {
        groups.forEach(g => {
            if (g.list.length) {
                any = true;
                downloadCsv(g.name, buildRows(g.list));
            }
        });
        if (!any) alert('No transactions found in any category to export');
    });
});

// Init
(function init() {
    populateAppointmentSelect();
    presetDateTime();
    setActiveType('expense');
    renderTransactions();
    updateStats();
})();
