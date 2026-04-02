# 数据迁移指南 - 本地到部署环境

## 概述

本指南帮助你将在本地开发数据库中创建的数据（管理员、锻炼动作、康复模板等）迁移到部署环境（Railway + PostgreSQL）。

---

## 方法一：种子文件导出导入（推荐）

适用于：管理员账号、基础锻炼动作、康复模板等固定数据

### 步骤 1：导出数据

在本地环境运行：

```bash
cd /d/claude/rehab-project/apps/api
npx tsx scripts/export-seed.ts
```

**输出示例：**
```
📦 开始导出数据...

正在导出管理员账号...
  ✅ 已导出 1 个管理员
正在导出锻炼动作...
  ✅ 已导出 15 个锻炼动作
正在导出康复模板...
  ✅ 已导出 3 个康复模板
正在导出健身模板...
  ✅ 已导出 2 个健身模板

==================================================
✅ 数据导出完成！
==================================================
📁 文件位置：D:\claude\rehab-project\apps\api\prisma\seed-data.json
```

### 步骤 2：检查导出文件

打开 `apps/api/prisma/seed-data.json`，确认数据正确：

```json
{
  "exportedAt": "2026-04-02T12:00:00.000Z",
  "admins": [
    {
      "id": "xxx",
      "email": "admin@localhost",
      "name": "管理员",
      "passwordHash": "$2a$10$xxx...",
      "languagePreference": "ZH"
    }
  ],
  "exercises": [...],
  "rehabTemplates": [...],
  "fitnessTemplates": [...]
}
```

### 步骤 3：提交到 Git

```bash
git add apps/api/prisma/seed-data.json
git add apps/api/prisma/seed.ts
git add apps/api/scripts/export-seed.ts
git commit -m "添加基础数据种子文件"
git push origin main
```

### 步骤 4：在 Railway 运行种子导入

**方式 A：通过 Railway Shell（推荐）**

1. 访问 [Railway](https://railway.app)
2. 进入你的项目 → API 服务
3. 点击 "Open Shell"
4. 运行：
   ```bash
   npx prisma db seed
   ```

**方式 B：在本地运行（指定远程数据库）**

```bash
cd /d/claude/rehab-project/apps/api

# 设置 Railway 数据库连接
set DATABASE_URL=postgresql://user:pass@host.railway.app:port/db

# 运行种子导入
npx prisma db seed
```

### 步骤 5：验证数据

登录部署环境的前端，检查：
- 管理员能否登录
- 锻炼动作列表是否显示
- 康复模板是否可用

---

## 方法二：手动创建管理员

如果只需要创建管理员账号：

### 在 Railway Shell 中运行

```bash
cd /d/claude/rehab-project/apps/api

# 运行管理员初始化脚本
npx tsx scripts/init-admin.ts
```

如果没有 `init-admin.ts` 脚本，可以直接用 Node.js 创建：

```bash
node -e "
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function createAdmin() {
  const passwordHash = await bcrypt.hash('admin123', 10);
  
  await prisma.user.create({
    data: {
      email: 'admin@example.com',
      name: '管理员',
      passwordHash: passwordHash,
      role: 'ADMIN',
    },
  });
  
  console.log('✅ 管理员创建成功！');
  console.log('   Email: admin@example.com');
  console.log('   Password: admin123');
}

createAdmin().finally(() => prisma.\$disconnect());
"
```

---

## 方法三：数据库备份恢复（完整迁移）

适用于：完整迁移整个数据库（包括用户数据、打卡记录等）

### 步骤 1：从本地导出数据

```bash
# 使用 pg_dump 导出
pg_dump "postgresql://localhost:5432/rehab_db" > backup.sql
```

### 步骤 2：修改 SQL 文件

编辑 `backup.sql`，删除或修改本地特定的配置。

### 步骤 3：导入到 Railway

```bash
# 获取 Railway 数据库连接
railway connect

# 导入数据
psql "postgresql://user:pass@host.railway.app:port/db" < backup.sql
```

**注意：** 此方法会覆盖目标数据库，谨慎使用。

---

## 常见问题

### Q1: 种子文件导入后数据重复
**解决：** 种子脚本已包含去重逻辑，如果数据已存在会跳过。如需强制覆盖，先清空数据库：
```bash
npx prisma db push --force-reset
npx prisma db seed
```

### Q2: 导入失败 "Cannot find module"
**解决：** 确保依赖已安装：
```bash
npm install
npm install -D @types/bcryptjs
```

### Q3: 图片 URL 无法访问
**解决：** 如果使用了 Cloudinary，确保环境变量已配置：
```bash
# Railway Variables
CLOUDINARY_CLOUD_NAME=xxx
CLOUDINARY_API_KEY=xxx
CLOUDINARY_API_SECRET=xxx
```

### Q4: 密码无法使用
**解决：** 密码已加密存储，不能直接复制。需要在部署环境重新创建管理员：
```bash
npx tsx scripts/init-admin.ts
```

---

## 数据导出/导入流程

```
┌─────────────────────────────────────────────────────────┐
│  本地开发环境                                            │
│                                                         │
│  1. npx tsx scripts/export-seed.ts                      │
│     ↓                                                   │
│  生成 prisma/seed-data.json                             │
│                                                         │
│  2. git add prisma/seed-data.json                       │
│     git push origin main                                │
│                                                         │
│  3. 推送到 GitHub                                        │
└─────────────────────────────────────────────────────────┘
                         │
                         │ GitHub
                         ▼
┌─────────────────────────────────────────────────────────┐
│  Railway 部署环境                                        │
│                                                         │
│  4. Railway 自动部署                                     │
│                                                         │
│  5. Railway Shell: npx prisma db seed                   │
│     ↓                                                   │
│  导入数据到 PostgreSQL                                   │
│                                                         │
│  6. 验证：访问前端，检查数据                              │
└─────────────────────────────────────────────────────────┘
```

---

## 最佳实践

### 1. 定期导出种子文件
每次在本地添加新的锻炼动作或模板后，重新导出：
```bash
npx tsx scripts/export-seed.ts
git commit -m "更新种子数据"
```

### 2. 分离固定数据和用户数据
- **固定数据用种子文件**：管理员、锻炼动作、模板
- **用户数据不要提交**：用户账号、打卡记录、身体数据

### 3. 使用Git管理种子文件
```bash
# .gitignore 不要包含 seed-data.json
# 让它进入版本控制
git add prisma/seed-data.json
git commit -m "更新基础数据"
```

### 4. 部署后验证清单
- [ ] 管理员能登录
- [ ] 锻炼动作列表显示
- [ ] 康复模板可用
- [ ] 图片 URL 能访问
- [ ] 创建计划功能正常

---

## 快速命令参考

```bash
# 导出数据
npx tsx scripts/export-seed.ts

# 本地导入种子数据
DATABASE_URL="postgresql://localhost:5432/rehab_db" npx prisma db seed

# Railway 导入
railway run npx prisma db seed

# 查看 Railway 数据库 URL
railway variables get DATABASE_URL

# 重置并导入
npx prisma db push --force-reset
npx prisma db seed
```

---

## 相关文件

| 文件 | 说明 |
|------|------|
| `scripts/export-seed.ts` | 数据导出脚本 |
| `prisma/seed.ts` | 种子导入脚本 |
| `prisma/seed-data.json` | 种子数据文件 |

---

**需要帮助？** 查看相关文档或运行 `npx tsx scripts/export-seed.ts --help` 获取更多信息。
