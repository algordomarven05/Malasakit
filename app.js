const STORAGE_KEY = 'malasakitQueueSystem';

const defaultState = {
  programs: [
    { id: 'pcso', name: 'PCSO', code: 'PCSO' },
    { id: 'dswd', name: 'DSWD', code: 'DSWD' },
    { id: 'maifip-doh', name: 'MAIFIP from DOH', code: 'MAIFIP' },
    { id: 'maip', name: 'MAIP', code: 'MAIP' },
    { id: 'philhealth', name: 'PhilHealth', code: 'PHIL' },
    { id: 'other', name: 'Other Assistance', code: 'OTH' }
  ],
  tickets: [],
  counters: {},
  date: new Date().toLocaleDateString('en-CA')
};

function loadState() {
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
  const today = new Date().toLocaleDateString('en-CA');
  if (!saved) return structuredClone(defaultState);

  const oldPrograms = saved.programs;
  if (oldPrograms && oldPrograms.some(program => program.id === 'medical' || program.id === 'diyos')) {
    saved.programs = structuredClone(defaultState.programs);
  }

  if (saved.date !== today) {
    saved.date = today;
    saved.tickets = [];
    saved.counters = {};
  }
  return saved;
}

let state = loadState();

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function todayTickets(programId) {
  return state.tickets.filter(ticket => ticket.programId === programId);
}

function nextTicketNumber(program) {
  const used = todayTickets(program.id).map(ticket => ticket.sequence);
  return used.length ? Math.max(...used) + 1 : 1;
}

function issueTicket(programId) {
  const program = state.programs.find(item => item.id === programId);
  if (!program) return;

  const sequence = nextTicketNumber(program);
  const ticket = {
    id: crypto.randomUUID(),
    programId,
    sequence,
    number: `${program.code}-${String(sequence).padStart(3, '0')}`,
    status: 'waiting',
    counter: null,
    createdAt: new Date().toISOString()
  };

  state.tickets.push(ticket);
  saveState();
  renderAll();

  document.getElementById('ticketProgram').textContent = program.name;
  document.getElementById('ticketNumber').textContent = ticket.number;
  document.getElementById('ticketTime').textContent = new Date(ticket.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  document.getElementById('ticketDialog').showModal();
}

function callNext(programId, counter) {
  const waiting = state.tickets
    .filter(ticket => ticket.programId === programId && ticket.status === 'waiting')
    .sort((a, b) => a.sequence - b.sequence);
  const next = waiting[0];
  if (!next) return;

  state.tickets
    .filter(ticket => ticket.status === 'serving' && ticket.counter === counter)
    .forEach(ticket => { ticket.status = 'completed'; });

  next.status = 'serving';
  next.counter = counter;
  saveState();
  renderAll();
}

function completeTicket(ticketId) {
  const ticket = state.tickets.find(item => item.id === ticketId);
  if (!ticket) return;
  ticket.status = 'completed';
  saveState();
  renderAll();
}

function recallTicket(ticketId) {
  const ticket = state.tickets.find(item => item.id === ticketId);
  if (!ticket) return;
  ticket.status = 'serving';
  saveState();
  renderAll();
}

function renderPrograms() {
  const grid = document.getElementById('programGrid');
  grid.innerHTML = state.programs.map(program => {
    const waiting = state.tickets.filter(ticket => ticket.programId === program.id && ticket.status === 'waiting').length;
    return `<button class="program-card" data-program-id="${program.id}">${escapeHtml(program.name)}<span>${waiting} waiting</span></button>`;
  }).join('');

  grid.querySelectorAll('[data-program-id]').forEach(button => {
    button.addEventListener('click', () => issueTicket(button.dataset.programId));
  });
}

function renderStaff() {
  const counter = document.getElementById('counterSelect').value;
  const content = document.getElementById('staffContent');

  content.innerHTML = `<div class="queue-panels">${state.programs.map(program => {
    const programTickets = todayTickets(program.id);
    const waiting = programTickets.filter(ticket => ticket.status === 'waiting').sort((a, b) => a.sequence - b.sequence);
    const serving = programTickets.find(ticket => ticket.status === 'serving' && ticket.counter === counter);

    return `<article class="queue-panel">
      <h3>${escapeHtml(program.name)}</h3>
      <div class="queue-number">${serving ? serving.number : '—'}</div>
      <p>${waiting.length} waiting</p>
      <div class="queue-actions">
        <button type="button" data-call="${program.id}">Call Next</button>
        ${serving ? `<button type="button" data-recall="${serving.id}">Recall</button><button type="button" class="danger" data-complete="${serving.id}">Complete</button>` : ''}
      </div>
    </article>`;
  }).join('')}</div>`;

  content.querySelectorAll('[data-call]').forEach(button => {
    button.addEventListener('click', () => callNext(button.dataset.call, counter));
  });
  content.querySelectorAll('[data-recall]').forEach(button => {
    button.addEventListener('click', () => recallTicket(button.dataset.recall));
  });
  content.querySelectorAll('[data-complete]').forEach(button => {
    button.addEventListener('click', () => completeTicket(button.dataset.complete));
  });
}

function renderDisplay() {
  const content = document.getElementById('displayContent');
  const serving = state.tickets.filter(ticket => ticket.status === 'serving');
  content.innerHTML = serving.length ? serving.map(ticket => {
    const program = state.programs.find(item => item.id === ticket.programId);
    return `<article class="serving-card"><h3>${escapeHtml(program?.name || 'Program')}</h3><strong>${ticket.number}</strong><p>${escapeHtml(ticket.counter || '')}</p></article>`;
  }).join('') : '<p>No clients are currently being served.</p>';
}

function renderProgramManagement() {
  const list = document.getElementById('programList');
  list.innerHTML = state.programs.map(program => `<div class="program-row"><div><strong>${escapeHtml(program.name)}</strong><br><small>Code: ${escapeHtml(program.code)}</small></div><button type="button" class="danger" data-remove="${program.id}">Remove</button></div>`).join('');
  list.querySelectorAll('[data-remove]').forEach(button => {
    button.addEventListener('click', () => {
      if (!confirm('Remove this program? Existing tickets remain in history.')) return;
      state.programs = state.programs.filter(program => program.id !== button.dataset.remove);
      saveState();
      renderAll();
    });
  });
}

function renderAll() {
  renderPrograms();
  renderStaff();
  renderDisplay();
  renderProgramManagement();
}

function escapeHtml(value) {
  const div = document.createElement('div');
  div.textContent = value;
  return div.innerHTML;
}

document.querySelectorAll('.bottom-nav button').forEach(button => {
  button.addEventListener('click', () => {
    document.querySelectorAll('.view').forEach(view => view.classList.remove('active'));
    document.querySelectorAll('.bottom-nav button').forEach(item => item.classList.remove('active'));
    document.getElementById(button.dataset.view).classList.add('active');
    button.classList.add('active');
  });
});

document.getElementById('counterSelect').addEventListener('change', renderStaff);

document.getElementById('programForm').addEventListener('submit', event => {
  event.preventDefault();
  const nameInput = document.getElementById('programName');
  const codeInput = document.getElementById('programCode');
  const name = nameInput.value.trim();
  const code = codeInput.value.trim().toUpperCase();
  if (!name || !code) return;

  state.programs.push({ id: crypto.randomUUID(), name, code });
  saveState();
  nameInput.value = '';
  codeInput.value = '';
  renderAll();
});

document.getElementById('closeTicket').addEventListener('click', () => document.getElementById('ticketDialog').close());
document.getElementById('printTicket').addEventListener('click', () => window.print());

function updateClock() {
  document.getElementById('clock').textContent = new Date().toLocaleString([], {
    weekday: 'short', year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit'
  });
}

updateClock();
setInterval(updateClock, 1000);
setInterval(() => {
  const today = new Date().toLocaleDateString('en-CA');
  if (state.date !== today) {
    state = loadState();
    saveState();
  }
  renderAll();
}, 30000);
renderAll();
