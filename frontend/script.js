const API = 'http://localhost:5001/api';
let token = localStorage.getItem('token');
let allTasks = [];

// On load
window.onload = () => {
  if (token) showDashboard();
};

// Auth tabs
function showTab(tab) {
  document.getElementById('login-form').style.display = tab === 'login' ? 'block' : 'none';
  document.getElementById('register-form').style.display = tab === 'register' ? 'block' : 'none';
  document.querySelectorAll('.tab-btn').forEach((b, i) => {
    b.classList.toggle('active', (tab === 'login' && i === 0) || (tab === 'register' && i === 1));
  });
}

// Register
async function register() {
  const name = document.getElementById('reg-name').value;
  const email = document.getElementById('reg-email').value;
  const password = document.getElementById('reg-password').value;
  try {
    const res = await fetch(`${API}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password })
    });
    const data = await res.json();
    if (!res.ok) return showError(data.message);
    saveAuth(data);
  } catch (err) { showError('Server error'); }
}

// Login
async function login() {
  const email = document.getElementById('login-email').value;
  const password = document.getElementById('login-password').value;
  try {
    const res = await fetch(`${API}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    if (!res.ok) return showError(data.message);
    saveAuth(data);
  } catch (err) { showError('Server error'); }
}

function saveAuth(data) {
  token = data.token;
  localStorage.setItem('token', token);
  localStorage.setItem('userName', data.name);
  showDashboard();
}

function showDashboard() {
  document.getElementById('auth-page').style.display = 'none';
  document.getElementById('dashboard').style.display = 'block';
  document.getElementById('user-name').textContent = localStorage.getItem('userName') || '';
  loadTasks();
}

function logout() {
  localStorage.removeItem('token');
  localStorage.removeItem('userName');
  token = null;
  document.getElementById('auth-page').style.display = 'flex';
  document.getElementById('dashboard').style.display = 'none';
}

function showError(msg) {
  document.getElementById('auth-error').textContent = msg;
}

// Load tasks
async function loadTasks() {
  try {
    const res = await fetch(`${API}/tasks`, {
      headers: { 'Authorization': token }
    });
    allTasks = await res.json();
    renderTasks(allTasks);
    updateStats(allTasks);
  } catch (err) { console.log(err); }
}

// Add task
async function addTask() {
  const title = document.getElementById('task-title').value.trim();
  if (!title) return alert('Please enter a task title');
  const body = {
    title,
    description: document.getElementById('task-desc').value,
    priority: document.getElementById('task-priority').value,
    dueDate: document.getElementById('task-due').value
  };
  try {
    const res = await fetch(`${API}/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': token },
      body: JSON.stringify(body)
    });
    if (res.ok) {
      document.getElementById('task-title').value = '';
      document.getElementById('task-desc').value = '';
      document.getElementById('task-due').value = '';
      loadTasks();
    }
  } catch (err) { console.log(err); }
}

// Update status
async function updateStatus(id, status) {
  await fetch(`${API}/tasks/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', 'Authorization': token },
    body: JSON.stringify({ status })
  });
  loadTasks();
}

// Delete task
async function deleteTask(id) {
  await fetch(`${API}/tasks/${id}`, {
    method: 'DELETE',
    headers: { 'Authorization': token }
  });
  loadTasks();
}

// Filter
function filterTasks(status, btn) {
  document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  const filtered = status === 'all' ? allTasks : allTasks.filter(t => t.status === status);
  renderTasks(filtered);
}

// Render
function renderTasks(tasks) {
  const list = document.getElementById('task-list');
  if (tasks.length === 0) {
    list.innerHTML = '<p style="text-align:center;color:#aaa;padding:40px">No tasks found</p>';
    return;
  }
  list.innerHTML = tasks.map(task => `
    <div class="task-card ${task.priority} ${task.status === 'done' ? 'done-card' : ''}">
      <div class="task-left">
        <h4 class="${task.status === 'done' ? 'done-text' : ''}">${task.title}</h4>
        <p>${task.description || ''}</p>
        <div class="task-meta">
          <span class="badge badge-${task.status}">${task.status === 'inprogress' ? 'In Progress' : task.status === 'todo' ? 'To Do' : 'Done'}</span>
          <span class="badge badge-${task.priority}">${task.priority}</span>
          ${task.dueDate ? `<span class="due-date">Due: ${new Date(task.dueDate).toLocaleDateString()}</span>` : ''}
        </div>
      </div>
      <div class="task-right">
        <select onchange="updateStatus('${task._id}', this.value)">
          <option value="todo" ${task.status === 'todo' ? 'selected' : ''}>To Do</option>
          <option value="inprogress" ${task.status === 'inprogress' ? 'selected' : ''}>In Progress</option>
          <option value="done" ${task.status === 'done' ? 'selected' : ''}>Done</option>
        </select>
        <button class="btn-delete" onclick="deleteTask('${task._id}')">Delete</button>
      </div>
    </div>
  `).join('');
}

// Stats
function updateStats(tasks) {
  document.getElementById('stat-todo').textContent = tasks.filter(t => t.status === 'todo').length;
  document.getElementById('stat-inprogress').textContent = tasks.filter(t => t.status === 'inprogress').length;
  document.getElementById('stat-done').textContent = tasks.filter(t => t.status === 'done').length;
  document.getElementById('stat-total').textContent = tasks.length;
}
