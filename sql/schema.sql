-- 智能任务管理系统：tasks 表
-- 在 Supabase 控制台 SQL Editor 中执行本脚本即可建表

create table if not exists public.tasks (
  id bigint generated always as identity primary key,
  title text not null check (char_length(trim(title)) > 0),
  priority text not null default '中' check (priority in ('高', '中', '低')),
  completed boolean not null default false,
  created_at timestamptz not null default now()
);

-- 按创建时间倒序的常用索引
create index if not exists tasks_created_at_desc_idx
  on public.tasks (created_at desc);

-- 开启行级访问（RLS）。本项目由 Node.js 后端通过服务端访问，
-- 前端不直接连接 Supabase，因此这里不开放匿名读写策略。
alter table public.tasks enable row level security;
-- （注：内容由AI生成）
