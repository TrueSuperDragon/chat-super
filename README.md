# Chat IM Workspace

`NestJS + Vue3 + TypeScript` 的单仓 IM 示例项目。

## 项目结构

- `apps/server`: NestJS API + WebSocket + Prisma
- `apps/web`: Vue3 SPA IM 客户端

## 快速开始

1. 安装依赖：`pnpm install`
2. 复制环境变量：
   - `apps/server/.env.example` -> `apps/server/.env`
   - `apps/web/.env.example` -> `apps/web/.env`
3. 准备数据库：
   - MySQL 8+
4. 生成 Prisma 客户端：`pnpm --filter @chat/server prisma:generate`
5. 迁移数据库：`pnpm --filter @chat/server prisma:migrate`
6. 启动开发：
   - `pnpm --filter @chat/server dev`
   - `pnpm --filter @chat/web dev`

## 说明

- 语音消息通过上传文件后再发送消息实现。
- 前端为 SPA，不做 SSR。
- 当前实现优先覆盖 v1 聊天主链路，方便后续扩展。
- 开发环境如需一键拉起 MySQL，可直接使用根目录 `docker-compose.yml`。

## 生产部署

生产环境可直接使用 Docker Compose 打包并部署前后端，见 `docs/deployment.md`。
