const API_URL = '/api';

let token = localStorage.getItem('token') || '';
let currentUser = JSON.parse(localStorage.getItem('user') || 'null');
let projects = [];
let tasks = [];

const view = document.getElementById('view');
const message = document.getElementById('message');
const logoutBtn = document.getElementById('logoutBtn');

function showMessage(text, error = false) {
  message.innerHTML = `<div class="message ${error ? 'error' : ''}">${escapeHtml(text)}</div>`;
  setTimeout(() => {
    message.innerHTML = '';
  }, 2500);
}

function escapeHtml(text) {
  return String(text ?? '').replace(/[&<>'"]/g, (char) => {
    return {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      "'": '&#039;',
      '"': '&quot;',
    }[char];
  });
}

function pageTemplate(id) {
  return document.getElementById(id).content.cloneNode(true);
}

async function api(path, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(API_URL + path, {
    ...options,
    headers,
  });

  let data = null;
  try {
    data = await response.json();
  } catch (error) {
    data = null;
  }

  if (!response.ok) {
    if (response.status === 401) {
      logout(false);
    }
    const errorMessage = Array.isArray(data?.message)
      ? data.message.join(', ')
      : data?.message || data?.error || 'Request error';
    throw new Error(errorMessage);
  }

  return data;
}

function saveLogin(data) {
  token = data.accessToken;
  currentUser = data.user || { name: 'User', email: 'user@example.com' };
  localStorage.setItem('token', token);
  localStorage.setItem('user', JSON.stringify(currentUser));
}

function logout(show = true) {
  token = '';
  currentUser = null;
  projects = [];
  tasks = [];
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  location.hash = '#/login';
  if (show) showMessage('Logged out');
}

function checkLogin() {
  if (!token) {
    location.hash = '#/login';
    return false;
  }
  return true;
}

async function loadData() {
  projects = await api('/projects');
  tasks = await api('/tasks');
}

function renderLogin() {
  view.replaceChildren(pageTemplate('loginPage'));

  document.getElementById('loginForm').addEventListener('submit', async (event) => {
    event.preventDefault();
    const body = Object.fromEntries(new FormData(event.target));

    try {
      const data = await api('/auth/login', {
        method: 'POST',
        body: JSON.stringify(body),
      });
      saveLogin(data);
      showMessage('Login berhasil');
      location.hash = '#/projects';
    } catch (error) {
      showMessage(error.message, true);
    }
  });

  document.getElementById('registerForm').addEventListener('submit', async (event) => {
    event.preventDefault();
    const body = Object.fromEntries(new FormData(event.target));

    try {
      const data = await api('/auth/register', {
        method: 'POST',
        body: JSON.stringify(body),
      });
      saveLogin(data);
      showMessage('Register berhasil');
      location.hash = '#/projects';
    } catch (error) {
      showMessage(error.message, true);
    }
  });
}

async function renderProjects() {
  if (!checkLogin()) return;

  view.replaceChildren(pageTemplate('projectsPage'));
  await loadData();

  const form = document.getElementById('projectForm');
  const list = document.getElementById('projectList');
  const cancelBtn = document.getElementById('cancelProjectBtn');

  function resetForm() {
    form.reset();
    form.id.value = '';
  }

  function showProjects() {
    if (projects.length === 0) {
      list.innerHTML = '<p class="empty">Belum ada project.</p>';
      return;
    }

    list.innerHTML = projects.map((project) => {
      const taskCount = tasks.filter((task) => task.projectId === project.id).length;
      return `
        <div class="item">
          <h3>${escapeHtml(project.name)}</h3>
          <p>${escapeHtml(project.description || '-')}</p>
          <span class="badge">${taskCount} task</span>
          <div class="item-actions">
            <a class="button" href="#/projects/${project.id}">Detail</a>
            <button type="button" data-edit="${project.id}">Edit</button>
            <button type="button" class="danger" data-delete="${project.id}">Delete</button>
          </div>
        </div>
      `;
    }).join('');
  }

  showProjects();

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const formData = Object.fromEntries(new FormData(form));
    const body = {
      name: formData.name,
      description: formData.description,
    };

    try {
      if (formData.id) {
        await api(`/projects/${formData.id}`, {
          method: 'PATCH',
          body: JSON.stringify(body),
        });
        showMessage('Project berhasil diupdate');
      } else {
        await api('/projects', {
          method: 'POST',
          body: JSON.stringify(body),
        });
        showMessage('Project berhasil ditambah');
      }

      resetForm();
      await loadData();
      showProjects();
    } catch (error) {
      showMessage(error.message, true);
    }
  });

  cancelBtn.addEventListener('click', resetForm);

  list.addEventListener('click', async (event) => {
    const editId = event.target.dataset.edit;
    const deleteId = event.target.dataset.delete;

    if (editId) {
      const project = projects.find((item) => item.id === Number(editId));
      form.id.value = project.id;
      form.name.value = project.name;
      form.description.value = project.description || '';
    }

    if (deleteId) {
      if (!confirm('Hapus project ini?')) return;

      try {
        await api(`/projects/${deleteId}`, { method: 'DELETE' });
        showMessage('Project berhasil dihapus');
        await loadData();
        showProjects();
      } catch (error) {
        showMessage(error.message, true);
      }
    }
  });
}

async function renderProjectDetail(id) {
  if (!checkLogin()) return;

  view.replaceChildren(pageTemplate('projectDetailPage'));
  await loadData();

  const project = projects.find((item) => item.id === Number(id));
  if (!project) {
    view.innerHTML = '<div class="box">Project tidak ditemukan.</div>';
    return;
  }

  document.getElementById('projectTitle').textContent = project.name;
  document.getElementById('projectDescription').textContent = project.description || '-';

  const form = document.getElementById('taskForm');
  const list = document.getElementById('taskList');
  const cancelBtn = document.getElementById('cancelTaskBtn');
  form.projectId.value = project.id;

  function resetForm() {
    form.reset();
    form.id.value = '';
    form.projectId.value = project.id;
    form.status.value = 'TODO';
  }

  function showTasks() {
    const projectTasks = tasks.filter((task) => task.projectId === project.id);

    if (projectTasks.length === 0) {
      list.innerHTML = '<p class="empty">Belum ada task untuk project ini.</p>';
      return;
    }

    list.innerHTML = projectTasks.map((task) => `
      <div class="item">
        <h4>${escapeHtml(task.title)}</h4>
        <p>${escapeHtml(task.description || '-')}</p>
        <span class="badge">${escapeHtml(task.status)}</span>
        <div class="item-actions">
          <button type="button" data-edit="${task.id}">Edit</button>
          <button type="button" class="danger" data-delete="${task.id}">Delete</button>
        </div>
      </div>
    `).join('');
  }

  showTasks();

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const formData = Object.fromEntries(new FormData(form));
    const body = {
      title: formData.title,
      description: formData.description,
      status: formData.status,
      projectId: Number(formData.projectId),
    };

    try {
      if (formData.id) {
        await api(`/tasks/${formData.id}`, {
          method: 'PATCH',
          body: JSON.stringify(body),
        });
        showMessage('Task berhasil diupdate');
      } else {
        await api('/tasks', {
          method: 'POST',
          body: JSON.stringify(body),
        });
        showMessage('Task berhasil ditambah');
      }

      resetForm();
      await loadData();
      showTasks();
    } catch (error) {
      showMessage(error.message, true);
    }
  });

  cancelBtn.addEventListener('click', resetForm);

  list.addEventListener('click', async (event) => {
    const editId = event.target.dataset.edit;
    const deleteId = event.target.dataset.delete;

    if (editId) {
      const task = tasks.find((item) => item.id === Number(editId));
      form.id.value = task.id;
      form.projectId.value = task.projectId;
      form.title.value = task.title;
      form.description.value = task.description || '';
      form.status.value = task.status;
    }

    if (deleteId) {
      if (!confirm('Hapus task ini?')) return;

      try {
        await api(`/tasks/${deleteId}`, { method: 'DELETE' });
        showMessage('Task berhasil dihapus');
        await loadData();
        showTasks();
      } catch (error) {
        showMessage(error.message, true);
      }
    }
  });
}

async function renderAllTasks() {
  if (!checkLogin()) return;

  view.replaceChildren(pageTemplate('tasksPage'));
  await loadData();

  const list = document.getElementById('allTaskList');
  if (tasks.length === 0) {
    list.innerHTML = '<p class="empty">Belum ada task.</p>';
    return;
  }

  list.innerHTML = tasks.map((task) => {
    const project = projects.find((item) => item.id === task.projectId);
    return `
      <div class="item">
        <h4>${escapeHtml(task.title)}</h4>
        <p>${escapeHtml(task.description || '-')}</p>
        <p>Project: ${escapeHtml(project?.name || '-')}</p>
        <span class="badge">${escapeHtml(task.status)}</span>
        ${project ? `<p><a href="#/projects/${project.id}">Buka project</a></p>` : ''}
      </div>
    `;
  }).join('');
}

function router() {
  const hash = location.hash || (token ? '#/projects' : '#/login');

  if (hash === '#/login') return renderLogin();
  if (hash === '#/projects') return renderProjects();
  if (hash.startsWith('#/projects/')) return renderProjectDetail(hash.split('/')[2]);
  if (hash === '#/tasks') return renderAllTasks();

  location.hash = token ? '#/projects' : '#/login';
}

logoutBtn.addEventListener('click', () => logout(true));
window.addEventListener('hashchange', router);
router();
