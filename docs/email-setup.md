# 邮件服务配置指南

## 当前配置状态

文件位置：`apps/api/.env`

```env
MAIL_HOST=smtp.163.com
MAIL_PORT=465
MAIL_SECURE=true
MAIL_USER=
MAIL_PASS=
```

## 配置步骤

### 方式一：使用 163 邮箱（推荐）

1. **登录 163 邮箱**
   - 访问 https://mail.163.com
   - 如果没有账号，先注册一个

2. **开启 SMTP 服务**
   - 进入邮箱设置 → POP3/SMTP/IMAP
   - 开启 "POP3/SMTP 服务"
   - 开启 "IMAP/SMTP 服务"

3. **获取授权码**
   - 在 SMTP 设置页面，点击 "生成授权码"
   - 按提示发送短信验证
   - 复制生成的授权码（不是邮箱密码！）

4. **填写配置**
   ```env
   MAIL_HOST=smtp.163.com
   MAIL_PORT=465
   MAIL_SECURE=true
   MAIL_USER=your-email@163.com
   MAIL_PASS=authorization-code  # 授权码，不是登录密码
   ```

### 方式二：使用 QQ 邮箱

```env
MAIL_HOST=smtp.qq.com
MAIL_PORT=465
MAIL_SECURE=true
MAIL_USER=your-qq-number@qq.com
MAIL_PASS=authorization-code  # QQ 邮箱授权码
```

### 方式三：使用 Gmail

```env
MAIL_HOST=smtp.gmail.com
MAIL_PORT=465
MAIL_SECURE=true
MAIL_USER=your-email@gmail.com
MAIL_PASS=app-password  # 应用专用密码
```

### 方式四：使用公司/学校邮箱

```env
MAIL_HOST=smtp.your-company.com
MAIL_PORT=587  # 或 465，根据服务商要求
MAIL_SECURE=true
MAIL_USER=your-email@company.com
MAIL_PASS=your-password
```

## 验证配置

配置完成后，重启 API 服务：

```bash
# 在项目根目录运行
npm run dev
```

观察控制台输出：
- 如果看到 `🕐 初始化定时任务...` 和 `✅ 定时任务初始化完成`，说明服务启动正常
- 如果邮件配置有误，会在发送邮件时在控制台看到错误信息

## 测试邮件发送

可以手动触发一次测试（需要管理员权限）：

```javascript
// 在浏览器控制台运行（先登录管理员账号）
fetch('http://localhost:3000/api/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    email: 'admin@localhost',
    password: 'wangok1'
  })
})
.then(r => r.json())
.then(data => {
  const token = data.token;
  // 更新通知配置，开启邮件通知
  return fetch('http://localhost:3000/api/user/notifications/preferences', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({
      emailEnabled: true,
      checkinReminderTime: '09:00',
      weeklySummary: true,
      planCompletion: true
    })
  });
})
.then(r => r.json())
.then(console.log)
.catch(console.error);
```

## 常见问题

### 1. 授权码 vs 密码
- **授权码** 是邮箱服务商为第三方应用生成的专用密码
- 授权码不等于你的邮箱登录密码
- 授权码可以在邮箱设置中重新生成

### 2. 端口选择
- **465**: SSL 加密端口（推荐）
- **587**: TLS 加密端口
- **25**: 非加密端口（不推荐，可能被防火墙阻止）

### 3. 发送失败
检查控制台日志，常见错误：
- `Authentication failed`: 授权码错误
- `Connection timeout`: 网络问题或端口被阻止
- `Invalid sender`: 发件人地址与认证账号不匹配

### 4. 邮件进入垃圾箱
- 新邮箱需要一段时间建立信誉
- 确保邮件内容合法
- 可以添加 SPF/DKIM 记录（需要自有域名）

## 安全提示

⚠️ **重要**：
- 不要将 `.env` 文件提交到 Git
- 生产环境使用环境变量管理敏感信息
- 定期更换授权码/密码
- 监控邮件发送量，避免被判定为垃圾邮件发送者
