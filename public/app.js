const form = document.getElementById('task-form');
const titleInput = document.getElementById('task-title');
const prioritySelect = document.getElementById('task-priority');
const taskList = document.getElementById('task-list');
const emptyState = document.getElementById('empty-state');
const filterBar = document.getElementById('filter-bar');
const countTip = document.getElementById('count-tip');

let currentFilter = '全部';

const PRIORITY_CLASS = { 高: 'high', 中: 'mid', 低: 'low' };

function formatTime(iso) {
  const d = new Date(iso);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

async function fetchTasks() {
  const params = new URLSearchParams({ priority: currentFilter });
  const res = await fetch(`/api/tasks?${params}`);
  const data = await res.json();
  return data.tasks || [];
}

function render(tasks) {
  taskList.querySelectorAll('.task-item').forEach((el) => el.remove());

  if (!tasks.length) {
    emptyState.style.display = 'block';
    emptyState.textContent =
      currentFilter === '全部' ? '暂无任务，先添加一条吧' : `没有「${currentFilter}」优先级的任务`;
  } else {
    emptyState.style.display = 'none';
  }

  tasks.forEach((task) => {
    const item = document.createElement('div');
    item.className = `task-item${task.completed ? ' completed' : ''}`;

    const main = document.createElement('div');
    main.className = 'task-main';

    const title = document.createElement('div');
    title.className = 'task-title';
    title.textContent = task.title;

    const meta = document.createElement('div');
    meta.className = 'task-meta';

    const badge = document.createElement('span');
    badge.className = `badge ${PRIORITY_CLASS[task.priority] || 'mid'}`;
    badge.textContent = `${task.priority}优先级`;

    const status = document.createElement('span');
    status.className = task.completed ? 'status-done' : 'status-todo';
    status.textContent = task.completed ? '已完成' : '未完成';

    const time = document.createElement('span');
    time.textContent = formatTime(task.created_at);

    meta.append(badge, status, time);
    main.append(title, meta);

    const actions = document.createElement('div');
    actions.className = 'task-actions';

    const toggleBtn = document.createElement('button');
    toggleBtn.className = `btn btn-toggle${task.completed ? ' done' : ''}`;
    toggleBtn.textContent = task.completed ? '恢复为未完成' : '标记完成';
    toggleBtn.addEventListener('click', async () => {
      await fetch(`/api/tasks/${task.id}/toggle`, { method: 'PATCH' });
      refresh();
    });

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'btn btn-delete';
    deleteBtn.textContent = '删除';
    deleteBtn.addEventListener('click', async () => {
      await fetch(`/api/tasks/${task.id}`, { method: 'DELETE' });
      refresh();
    });

    actions.append(toggleBtn, deleteBtn);
    item.append(main, actions);
    taskList.appendChild(item);
  });

  countTip.textContent = `共 ${tasks.length} 条任务`;
}

async function refresh() {
  try {
    const tasks = await fetchTasks();
    render(tasks);
  } catch (err) {
    console.error(err);
    alert('加载任务失败，请检查服务是否正常');
  }
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const title = titleInput.value.trim();
  if (!title) return;
  await fetch('/api/tasks', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title, priority: prioritySelect.value })
  });
  titleInput.value = '';
  refresh();
});

filterBar.addEventListener('click', (e) => {
  const chip = e.target.closest('.filter-chip');
  if (!chip) return;
  currentFilter = chip.dataset.priority;
  document.querySelectorAll('.filter-chip').forEach((c) =>
    c.classList.toggle('active', c === chip)
  );
  refresh();
});

refresh();
//（注：内容由AI生成）
