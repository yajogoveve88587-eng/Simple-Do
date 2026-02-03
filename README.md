# SimpleDoApp

一个基于 Expo 和 React Native 的待办事项应用，支持实时数据同步和跨平台运行。

## 功能特性

- 添加、完成和删除待办事项
- Supabase 实时数据同步
- 向左滑动删除任务（移动端）
- 渐入加载动画
- 触觉反馈
- 跨平台支持（iOS、Android、Web）

## 技术栈

- Expo SDK 54
- React Native 0.81.5
- React 19.1.0
- Supabase 2.93.3
- React Native Reanimated 4.1.1
- Lucide React Native 0.563.0

## 安装步骤

### 前置要求

- Node.js 18 或更高版本
- npm 或 yarn
- Expo Go 应用（用于移动端测试）

### 安装依赖

```bash
npm install
```

## 配置 Supabase

### 1. 创建 Supabase 项目

1. 访问 [supabase.com](https://supabase.com) 并创建一个新项目
2. 等待项目创建完成

### 2. 创建数据库表

在 Supabase 控制台的 SQL Editor 中运行以下命令：

```sql
CREATE TABLE IF NOT EXISTS tasks (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  is_completed BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Enable all access for all users" ON tasks
  FOR ALL
  USING (true)
  WITH CHECK (true);
```

### 3. 配置应用

打开 `lib/supabase.js` 文件，替换以下占位符：

```javascript
const supabaseUrl = '你的_SUPABASE_URL';
const supabaseAnonKey = '你的_SUPABASE_ANON_KEY';
```

你可以在 Supabase 控制台的 Settings > API 中找到这些值。

## 运行应用

### Web 版本

```bash
npm run web
```

或

```bash
npx expo start --web
```

然后在浏览器中访问 http://localhost:8081

### iOS 模拟器

```bash
npm run ios
```

或

```bash
npx expo start --ios
```

### Android 模拟器

```bash
npm run android
```

或

```bash
npx expo start --android
```

### 使用 Expo Go

1. 运行 `npx expo start`
2. 使用 Expo Go 应用扫描 QR 码

## 项目结构

```
SimpleDoApp/
├── App.js                 # 主应用组件
├── lib/
│   └── supabase.js        # Supabase 客户端配置
├── assets/                # 静态资源
├── package.json           # 项目依赖
├── app.json              # Expo 配置
├── babel.config.js        # Babel 配置
└── README.md             # 项目文档
```

## 使用说明

### 添加任务

1. 在底部输入框中输入任务内容
2. 点击蓝色 "+" 按钮添加任务

### 完成任务

点击任务左侧的圆圈图标来标记任务为完成或未完成。

### 删除任务

- **移动端**：向左滑动任务，滑动超过一定距离后任务将被删除
- **Web 端**：点击任务右侧的红色垃圾桶图标

## 故障排除

### 依赖冲突

如果遇到依赖冲突，尝试使用 `--legacy-peer-deps` 标志：

```bash
npm install --legacy-peer-deps
```

### Metro Bundler 错误

清除缓存并重新启动：

```bash
npx expo start -c
```

### Supabase 连接错误

确保：
1. Supabase URL 和 Anon Key 配置正确
2. 数据库表已创建
3. 行级安全策略已设置

## 开发

### 代码风格

项目遵循 React Native 和 Expo 的最佳实践。

### 测试

在提交更改前，请在所有目标平台上测试应用。

## 许可证

MIT License
