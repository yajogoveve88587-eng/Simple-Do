# Vercel 部署指南

本指南将帮助你将 SimpleDoApp 部署到 Vercel。

## 方法一：使用 Vercel CLI（推荐）

### 1. 安装 Vercel CLI

```bash
npm install -g vercel
```

### 2. 登录 Vercel

```bash
vercel login
```

按照提示完成登录流程。

### 3. 部署应用

在项目根目录运行：

```bash
vercel
```

按照提示配置：
- Project name: simpledoapp（或你喜欢的名称）
- Framework: Other
- Build Command: npm run build
- Output Directory: dist

### 4. 设置生产环境变量（可选）

如果你的 Supabase 配置需要环境变量：

```bash
vercel env add SUPABASE_URL
vercel env add SUPABASE_ANON_KEY
```

## 方法二：使用 Vercel 网站界面

### 1. 推送代码到 GitHub

1. 在 GitHub 上创建一个新仓库
2. 推送你的代码到该仓库

```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/你的用户名/你的仓库名.git
git push -u origin main
```

### 2. 连接到 Vercel

1. 访问 [vercel.com](https://vercel.com)
2. 点击 "Add New Project"
3. 选择你的 GitHub 仓库
4. 配置项目设置：
   - Framework Preset: Other
   - Build Command: `npm run build`
   - Output Directory: `dist`
5. 点击 "Deploy"

## 方法三：使用 Vercel CLI 一键部署

如果你已经登录 Vercel，可以直接运行：

```bash
vercel --prod
```

这将直接部署到生产环境。

## 部署后配置

### 设置环境变量

如果你的 Supabase 配置使用环境变量，更新 `lib/supabase.js`：

```javascript
const supabaseUrl = process.env.SUPABASE_URL || '你的_SUPABASE_URL';
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || '你的_SUPABASE_ANON_KEY';
```

然后在 Vercel 项目设置中添加这些环境变量。

## 自定义域名（可选）

1. 在 Vercel 项目设置中，点击 "Domains"
2. 添加你的自定义域名
3. 按照提示配置 DNS 记录

## 监控部署

- 访问 Vercel 仪表板查看部署状态
- 查看日志和错误信息
- 设置部署通知

## 故障排除

### 构建失败

确保：
- `package.json` 中有正确的 build 脚本
- 所有依赖都已安装
- `vercel.json` 配置正确

### 环境变量问题

确保：
- 环境变量名称正确
- 变量值正确设置
- 在正确的环境中设置（Preview/Production）

### 静态资源问题

检查：
- `dist` 目录包含所有必要的文件
- 静态资源路径正确
- `.vercelignore` 配置正确

## 更新部署

### 使用 CLI

```bash
vercel --prod
```

### 使用 Git

推送新代码到 GitHub，Vercel 会自动部署。

## 更多信息

- [Vercel 文档](https://vercel.com/docs)
- [Expo 部署指南](https://docs.expo.dev/deploy/overview/)
