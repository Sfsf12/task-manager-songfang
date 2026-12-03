/**
 * 数据存储层
 * - 配置了 SUPABASE_URL 与密钥时，使用 Supabase 存储；
 * - 未配置时自动降级为内存存储，便于本地演示与测试（重启后数据清空）。
 */
const { createClient } = require('@supabase/supabase-js');

const PRIORITIES = ['高', '中', '低'];

function normalizePriority(priority) {
  return PRIORITIES.includes(priority) ? priority : '中';
}

/* ---------------- Supabase 存储 ---------------- */
class SupabaseStorage {
  constructor(url, key) {
    this.client = createClient(url, key, {
      auth: { persistSession: false }
    });
    this.table = 'tasks';
  }

  async list(priority) {
    let query = this.client
      .from(this.table)
      .select('id, title, priority, completed, created_at')
      .order('created_at', { ascending: false });
    if (priority && priority !== '全部') {
      query = query.eq('priority', priority);
    }
    const { data, error } = await query;
    if (error) throw error;
    return data || [];
  }

  async create({ title, priority }) {
    const payload = {
      title: title.trim(),
      priority: normalizePriority(priority),
      completed: false
    };
    const { data, error } = await this.client
      .from(this.table)
      .insert(payload)
      .select('id, title, priority, completed, created_at')
      .single();
    if (error) throw error;
    return data;
  }

  async toggle(id) {
    // 先取出当前完成状态，再取反
    const { data: current, error: fetchErr } = await this.client
      .from(this.table)
      .select('completed')
      .eq('id', id)
      .single();
    if (fetchErr) throw fetchErr;
    if (!current) {
      const err = new Error('任务不存在');
      err.status = 404;
      throw err;
    }
    const { data, error } = await this.client
      .from(this.table)
      .update({ completed: !current.completed })
      .eq('id', id)
      .select('id, title, priority, completed, created_at')
      .single();
    if (error) throw error;
    return data;
  }

  async remove(id) {
    const { error, count } = await this.client
      .from(this.table)
      .delete({ count: 'exact' })
      .eq('id', id);
    if (error) throw error;
    if (!count) {
      const err = new Error('任务不存在');
      err.status = 404;
      throw err;
    }
  }
}

/* ---------------- 内存存储（本地兜底） ---------------- */
class MemoryStorage {
  constructor() {
    this.tasks = [];
    this.seq = 1;
  }

  async list(priority) {
    let result = this.tasks;
    if (priority && priority !== '全部') {
      result = result.filter((t) => t.priority === priority);
    }
    return [...result].sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  }

  async create({ title, priority }) {
    const task = {
      id: this.seq++,
      title: title.trim(),
      priority: normalizePriority(priority),
      completed: false,
      created_at: new Date().toISOString()
    };
    this.tasks.push(task);
    return task;
  }

  async toggle(id) {
    const task = this.tasks.find((t) => t.id === Number(id));
    if (!task) {
      const err = new Error('任务不存在');
      err.status = 404;
      throw err;
    }
    task.completed = !task.completed;
    return task;
  }

  async remove(id) {
    const index = this.tasks.findIndex((t) => t.id === Number(id));
    if (index === -1) {
      const err = new Error('任务不存在');
      err.status = 404;
      throw err;
    }
    this.tasks.splice(index, 1);
  }
}

function createStorage() {
  const url = process.env.SUPABASE_URL;
  // 服务端优先使用 service_role key；未配置时回退 anon key
  const key = process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_ANON_KEY;

  if (url && key) {
    console.log('[存储] 已连接 Supabase 数据源');
    return new SupabaseStorage(url, key);
  }
  console.log('[存储] 未检测到 Supabase 凭据，使用内存存储（仅本地演示）');
  return new MemoryStorage();
}

module.exports = { createStorage, PRIORITIES };
//（注：内容由AI生成）
