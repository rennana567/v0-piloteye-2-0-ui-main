# PilotEye Frontend

## 1. 环境准备

在 `frontend` 目录执行：

```bash
cd frontend
node -v
npm -v
```

建议 Node.js 20+。

## 2. 配置环境变量

新建 `frontend/.env.local`：

```bash
cat > .env.local << 'EOF'
NEXT_PUBLIC_COPILOT_API_BASE=http://localhost:8000
EOF
```

说明：

- `NEXT_PUBLIC_COPILOT_API_BASE` 指向后端地址（默认本地 `8000` 端口）。

## 3. 安装依赖

```bash
npm ci
```

## 4. 启动开发环境

```bash
npm run dev
```

默认访问地址：

- `http://localhost:3000`

## 5. 代码检查

```bash
npm run lint
```

## 6. 构建与生产启动

```bash
npm run build
npm run start
```

## 7. 与后端联调（推荐顺序）

1. 先启动后端（`http://localhost:8000`）
2. 再启动前端（`http://localhost:3000`）
3. 打开前端页面，登录会调用后端 `/api/auth/*` 接口
