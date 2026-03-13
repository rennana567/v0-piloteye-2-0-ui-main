# PilotEye Frontend

## 1. 环境准备

在 `frontend` 目录执行：

```bash
cd frontend
node -v
pnpm -v
```

建议 Node.js 20+。

## 2. 配置环境变量

新建 `frontend/.env.local`：

```bash
cat > .env.local << 'EOF'
NEXT_PUBLIC_COPILOT_API_BASE=http://127.0.0.1:8000
EOF
```

说明：

- `NEXT_PUBLIC_COPILOT_API_BASE` 指向后端地址（默认本地 `8000` 端口）。
- 登录流程使用后端发起的 Bohrium OAuth 跳转，不再支持手动输入 `AccessKey` 或任何本地绕过入口。

## 3. 安装依赖

```bash
pnpm install
```

## 4. 启动开发环境

开发模式启动命令：

```bash
cd frontend
pnpm dev
```

默认访问地址：

- `http://localhost:3000`
- 该命令会以 Next.js 开发模式启动前端，适合本地调试和热更新。

## 5. 代码检查

```bash
pnpm lint
```

## 6. 构建与生产启动

```bash
pnpm build
pnpm start
```

## 7. 与后端联调（推荐顺序）

1. 先启动后端（`http://127.0.0.1:8000`）
2. 再启动前端（`http://localhost:3000`）
3. 打开前端页面，登录会调用后端 `/api/auth/*` 接口
