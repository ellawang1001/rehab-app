# 生产环境部署指南

## 数据库重置与初始化

### 方法一：使用 Prisma 命令（推荐）

```bash
cd apps/api

# 1. 重置数据库（删除所有数据并重新迁移）
npx prisma migrate reset --force

# 2. 插入管理员账号
npx tsx scripts/seed-admin.ts
```

### 方法二：使用重置脚本

**Linux/Mac:**
```bash
cd apps/api
chmod +x scripts/reset_production.sh
./scripts/reset_production.sh
```

**Windows (PowerShell):**
```powershell
cd apps/api
npx prisma migrate reset --force
npx prisma migrate deploy
npx prisma generate
npx tsx scripts/seed-admin.ts
```

## 管理员账号

| 字段 | 值 |
|------|------|
| Email | `admin@localhost` |
| 密码 | `wangok1` |

## 部署后验证

```bash
# 检查 API 是否正常运行
curl http://<your-api-url>/health

# 检查管理员账号是否存在
curl -X POST http://<your-api-url>/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@localhost","password":"wangok1"}'
```

## 环境变量配置

确保生产环境配置了以下变量：

```env
DATABASE_URL=postgresql://user:password@host:5432/database
PORT=3000
JWT_SECRET=<your-secret-key>
NODE_ENV=production
```
