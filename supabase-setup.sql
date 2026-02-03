-- 创建 tasks 表
CREATE TABLE IF NOT EXISTS tasks (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  is_completed BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 启用行级安全性（可选）
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;

-- 允许所有操作（仅用于开发环境）
CREATE POLICY "Enable all access for all users" ON tasks
  FOR ALL
  USING (true)
  WITH CHECK (true);
