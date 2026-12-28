const $ = (id) => document.getElementById(id);
let user = null;
let registering = false;

// Calls our API with the saved token and returns the JSON reply.
async function api(method, path, body) {
  const headers = { 'Content-Type': 'application/json' };
  const token = localStorage.getItem('token');
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`/api${path}`, { method, headers, body: body && JSON.stringify(body) });
  const data = await res.json();
  if (!res.ok) {
    if (res.status === 401 && user) logout();
    throw new Error(data.error);
  }
  return data;
}

// Runs an action and shows its error, if any.
async function run(action) {
  $('message').textContent = '';
  try { await action(); } catch (err) { $('message').textContent = err.message; }
}

// Builds an element. Text is set with textContent, so user input is never run as HTML.
function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

function showView() {
  $('login-view').hidden = !!user;
  $('app-view').hidden = !user;
  $('admin').hidden = user?.role !== 'admin';
  if (user) $('who').textContent = `${user.name} (${user.role})`;
}

function logout() {
  localStorage.removeItem('token');
  user = null;
  $('tasks').replaceChildren();
  $('users').replaceChildren();
  $('weather').textContent = '';
  showView();
}

async function openApp() {
  showView();
  await loadTasks();
  if (user.role === 'admin') await loadUsers();
}

async function loadTasks() {
  const tasks = await api('GET', '/tasks');
  $('tasks').replaceChildren(...tasks.map(taskRow));
  if (!tasks.length) $('tasks').append(el('li', { textContent: 'No tasks yet.' }));
}

function taskRow(task) {
  const change = (method, body) => run(async () => {
    try { await api(method, `/tasks/${task._id}`, body); } finally { if (user) await loadTasks(); }
  });
  const text = el('span', { className: task.done ? 'text done' : 'text', textContent: task.title });
  if (user.role === 'admin') text.append(' ', el('small', { textContent: `by ${task.owner?.name}` }));
  return el('li', {},
    el('input', {
      type: 'checkbox', checked: task.done, ariaLabel: `Done: ${task.title}`,
      onchange: (e) => change('PUT', { done: e.target.checked }),
    }),
    text,
    el('button', {
      className: 'link', textContent: 'Edit',
      onclick: () => {
        const title = prompt('Edit task', task.title);
        if (title !== null) change('PUT', { title });
      },
    }),
    el('button', { className: 'link', textContent: 'Delete', onclick: () => change('DELETE') }));
}

async function loadUsers() {
  const users = await api('GET', '/users');
  $('users').replaceChildren(...users.map((u) => {
    const row = el('li', {}, el('span', { className: 'text', textContent: `${u.name} - ${u.email} (${u.role})` }));
    if (u._id !== user.id) {
      row.append(el('button', {
        className: 'link', textContent: 'Delete',
        onclick: () => confirm(`Delete ${u.name} and all their tasks?`) && run(async () => {
          await api('DELETE', `/users/${u._id}`);
          await openApp();
        }),
      }));
    }
    return row;
  }));
}

$('auth-switch').onclick = () => {
  registering = !registering;
  $('name-field').hidden = !registering;
  $('auth-form').elements.name.required = registering;
  $('auth-title').textContent = $('auth-submit').textContent = registering ? 'Create account' : 'Log in';
  $('auth-switch').textContent = registering ? 'I already have an account' : 'Create an account';
};

$('auth-form').onsubmit = (e) => {
  e.preventDefault();
  run(async () => {
    const body = Object.fromEntries(new FormData(e.target));
    const data = await api('POST', registering ? '/auth/register' : '/auth/login', body);
    localStorage.setItem('token', data.token);
    user = data.user;
    e.target.reset();
    await openApp();
  });
};

$('task-form').onsubmit = (e) => {
  e.preventDefault();
  run(async () => {
    await api('POST', '/tasks', { title: e.target.elements.title.value });
    e.target.reset();
    await loadTasks();
  });
};

$('weather-form').onsubmit = (e) => {
  e.preventDefault();
  run(async () => {
    $('weather').textContent = 'Loading...';
    try {
      const w = await api('GET', `/weather?city=${encodeURIComponent(e.target.elements.city.value)}`);
      $('weather').textContent = `${w.city}, ${w.country}: ${w.temperatureC} C, wind ${w.windKmh} km/h`;
    } catch (err) {
      $('weather').textContent = '';
      throw err;
    }
  });
};

$('logout').onclick = logout;

// On page load, reuse the saved login if it is still valid.
(async () => {
  if (localStorage.getItem('token')) {
    try { user = await api('GET', '/auth/me'); } catch { localStorage.removeItem('token'); }
  }
  if (user) run(openApp); else showView();
})();
