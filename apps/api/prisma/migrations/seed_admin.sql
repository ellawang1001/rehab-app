-- 插入管理员账号（如果不存在）
INSERT INTO "User" ("id", "email", "passwordHash", "name", "role", "languagePreference", "createdAt", "updatedAt")
SELECT
  'admin001',
  'admin@localhost',
  '$2a$10$XBXM9yv3cmL2/sXBY3Nk4uszU9AiNkDIo5PFwp.tQMMC/hdSpcCfa', -- wangok1 的 bcrypt 哈希
  'Admin',
  'ADMIN',
  'ZH',
  NOW(),
  NOW()
WHERE NOT EXISTS (
  SELECT 1 FROM "User" WHERE email = 'admin@localhost'
);
