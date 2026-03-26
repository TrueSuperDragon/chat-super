# 生产部署

这个项目现在可以直接通过 Docker Compose 打包前后端并部署到服务器。

## 1. 服务器准备

- 安装 Docker
- 安装 Docker Compose
- 开放对外端口，默认是 `80`

## 2. 上传代码

把整个仓库上传到服务器，例如：

```bash
scp -r ./chat user@your-server:/srv/chat
```

## 3. 配置生产环境变量

在服务器项目根目录复制生产环境模板：

```bash
cp .env.production.example .env.production
```

至少要改这些值：

- `MYSQL_PASSWORD`
- `MYSQL_ROOT_PASSWORD`
- `JWT_ACCESS_SECRET`
- `JWT_REFRESH_SECRET`
- `CORS_ORIGIN`

如果你用域名，`CORS_ORIGIN` 写成 `http://你的域名` 或 `https://你的域名`。

## 4. 启动服务

在项目根目录执行：

```bash
docker compose --env-file .env.production -f docker-compose.prod.yml up -d --build
```

或者直接用仓库脚本：

```bash
pnpm deploy:build
pnpm deploy:up
```

首次启动会自动完成这些动作：

- 构建前端镜像
- 构建后端镜像
- 启动 MySQL
- 执行 Prisma 生产迁移
- 启动 NestJS 服务
- 启动 Nginx 并提供前端静态页面

## 5. 访问方式

- 前端页面：`http://服务器IP` 或你的域名
- 前端请求路径：`/api`
- WebSocket 路径：`/socket.io/`
- 上传文件路径：`/uploads/`

Nginx 会自动做这些转发：

- `/api/*` -> `server:3000/*`
- `/socket.io/*` -> `server:3000/socket.io/*`
- `/uploads/*` -> `server:3000/uploads/*`

## 6. 常用命令

查看日志：

```bash
docker compose --env-file .env.production -f docker-compose.prod.yml logs -f
```

停止服务：

```bash
docker compose --env-file .env.production -f docker-compose.prod.yml down
```

重新部署：

```bash
git pull
docker compose --env-file .env.production -f docker-compose.prod.yml up -d --build
```

如果你用脚本：

```bash
git pull
pnpm deploy:build
pnpm deploy:up
```

## 7. 持久化目录

以下数据会持久化：

- MySQL 数据：`mysql_data`
- 上传文件：`uploads_data`

## 8. 说明

- 前端生产环境默认使用同域名部署，不再默认直连 `localhost:3000`
- 当前生产部署只依赖 MySQL，仓库里的开发版 `docker-compose.yml` 中 `redis` 和 `minio` 不参与这套生产部署
