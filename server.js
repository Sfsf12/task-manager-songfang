require('dotenv').config();
const path = require('path');
const express = require('express');
const { createStorage, PRIORITIES } = require('./src/storage');

const app = express();
const PORT = process.env.PORT || 3000;
const storage = createStorage();

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

/* ---------- API ---------- */

// 获取任务列表：?priority=全部|高|中|低，按创建时间倒序
app.get('/api/tasks', async (req, res) => {
  try {
    const { priority } = req.query;
    const tasks = await storage.list(priority);
    res.json({ tasks });
  } catch (err) {
    console.error('获取任务失败:', err.message);
    res.status(500).json({ error: '获取任务失败，请检查 Supabase 配置' });
  }
});

// 新增任务
app.post('/api/tasks', async (req, res) => {
  try {
    const { title, priority } = req.body || {};
    if (!title || !title.trim()) {
      return res.status(400).json({ error: '任务标题不能为空' });
    }
    if (priority && !PRIORITIES.includes(priority)) {
      return res.status(400).json({ error: '优先级只能为 高 / 中 / 低' });
    }
    const task = await storage.create({ title, priority });
    res.status(201).json({ task });
  } catch (err) {
    console.error('新增任务失败:', err.message);
    res.status(500).json({ error: '新增任务失败' });
  }
});

// 切换完成 / 未完成
app.patch('/api/tasks/:id/toggle', async (req, res) => {
  try {
    const task = await storage.toggle(req.params.id);
    res.json({ task });
  } catch (err) {
    if (err.status === 404) {
      return res.status(404).json({ error: err.message });
    }
    console.error('切换状态失败:', err.message);
    res.status(500).json({ error: '切换任务状态失败' });
  }
});

// 删除任务
app.delete('/api/tasks/:id', async (req, res) => {
  try {
    await storage.remove(req.params.id);
    res.json({ success: true });
  } catch (err) {
    if (err.status === 404) {
      return res.status(404).json({ error: err.message });
    }
    console.error('删除任务失败:', err.message);
    res.status(500).json({ error: '删除任务失败' });
  }
});

app.listen(PORT, () => {
  console.log(`智能任务管理系统已启动：http://localhost:${PORT}`);
});
//（注：内容由AI生成）
