# Cloudinary 图片存储配置指南

## 第一步：注册 Cloudinary 账号

1. 访问 [https://cloudinary.com](https://cloudinary.com)
2. 点击 **"Sign Up Free"**
3. 使用 GitHub 账号快速登录（推荐）或用邮箱注册

## 第二步：获取 API 密钥

登录成功后，进入 Dashboard：

1. 点击左上角的用户名 → **"Account Settings"**
2. 在 **"API Keys"** 标签页中找到：
   - **Cloud Name** (如：`dxxxxx`)
   - **API Key** (如：`123456789012345`)
   - **API Secret** (如：`abcdefghijklmnopqrst`) - 需要点击 "Reveal" 显示

## 第三步：配置环境变量

### 开发环境（本地）

在 `apps/api/.env` 文件中添加：

```bash
CLOUDINARY_CLOUD_NAME=你的 cloud_name
CLOUDINARY_API_KEY=你的 api_key
CLOUDINARY_API_SECRET=你的 api_secret
```

### 生产环境（Railway）

在 Railway 项目面板中：
1. 点击你的 API 服务
2. 进入 "Variables" 标签页
3. 添加以下三个变量：
   - `CLOUDINARY_CLOUD_NAME`
   - `CLOUDINARY_API_KEY`
   - `CLOUDINARY_API_SECRET`

## 第四步：验证配置

重启 API 服务后，访问管理员页面创建动作，尝试上传 GIF 图片。

上传成功后，可以在 Cloudinary Dashboard 的 "Media" 标签页中查看已上传的图片。

## 免费额度说明

| 资源 | 免费额度 |
|------|---------|
| 存储 | 25 GB |
| 流量 | 25 GB/月 |
| 变换 | 25 GB/月 |
| API 调用 | 50,000 次/月 |

对于小型项目完全够用。

## 图片 URL 说明

上传成功后返回的 URL 格式：
```
https://res.cloudinary.com/YOUR_CLOUD_NAME/image/upload/v1234567890/rehab/exercises/xxxxx.gif
```

这个 URL 可以直接用在：
- 锻炼动作的 `mediaUrl` 字段
- 康复计划的演示图片
- 任何需要图片的地方

## 优化建议

### GIF 转 WebP（自动）

Cloudinary 支持自动格式优化，在 URL 后添加参数即可：
```
https://res.cloudinary.com/xxx/image/upload/f_auto/rehab/exercises/xxx.gif
```

### 图片压缩

在上传时或 URL 中添加质量参数：
```
https://res.cloudinary.com/xxx/image/upload/q_auto/rehab/exercises/xxx.gif
```

### 裁剪和缩放

```
https://res.cloudinary.com/xxx/image/upload/w_300,h_300,c_fill/rehab/exercises/xxx.gif
```

## 管理图片

在 Cloudinary Dashboard 可以：
- 查看所有上传的图片
- 删除不需要的图片
- 创建文件夹分类管理
- 查看使用量统计

## 故障排查

### 上传失败：401 Unauthorized
- 检查 API Key 和 Secret 是否正确
- 确认环境变量已正确配置

### 上传失败：403 Forbidden
- 确认账号状态正常
- 检查是否超出免费额度

### 图片无法访问
- 确认 URL 是否正确
- 检查 Cloudinary 账号是否欠费
