# Cloudinary 图片上传 - 使用指南

## 实现完成 ✅

已完成的 Cloudinary 图片上传功能包括：

### 后端 (`apps/api`)

1. **依赖安装**
   - `cloudinary` - Cloudinary Node.js SDK
   - `multer` - 文件上传中间件

2. **新增文件**
   - `src/lib/cloudinary.ts` - Cloudinary 配置和上传工具
   - `src/routes/upload.routes.ts` - 上传 API 路由

3. **路由注册**
   - `POST /api/upload/image` - 单张图片上传
   - `POST /api/upload/images` - 批量上传（最多 10 张）

### 前端 (`apps/web`)

1. **API 客户端**
   - `src/lib/exercises.api.ts` - 新增 `uploadImage()` 函数

2. **上传组件**
   - `src/components/ImageUpload.tsx` - 可复用的图片上传组件

---

## 使用方法

### 1. 配置 Cloudinary 环境变量

在 `apps/api/.env` 文件中添加：

```bash
CLOUDINARY_CLOUD_NAME=你的 cloud_name
CLOUDINARY_API_KEY=你的 api_key
CLOUDINARY_API_SECRET=你的 api_secret
```

**获取密钥：** 访问 [cloudinary.com](https://cloudinary.com) → Account Settings → API Keys

### 2. 重启 API 服务

```bash
cd /d/claude/rehab-project/apps/api
npm run dev
```

### 3. 在管理员页面使用

#### 方式 A：使用 ImageUpload 组件

```tsx
import { ImageUpload } from '@/components/ImageUpload'

function MyForm() {
  const [mediaUrl, setMediaUrl] = useState('')

  return (
    <div>
      <ImageUpload
        label="动作演示 GIF"
        value={mediaUrl}
        onChange={(url) => setMediaUrl(url)}
        accept="image/gif,image/png,image/jpeg"
        maxSize={10}
      />
    </div>
  )
}
```

#### 方式 B：直接调用 API

```tsx
import { uploadImage } from '@/lib/exercises.api'

async function handleUpload(file: File) {
  try {
    const result = await uploadImage(file)
    console.log('上传成功:', result.url)
    // 保存 result.url 到你的数据字段
  } catch (error) {
    console.error('上传失败:', error)
  }
}
```

---

## API 端点

### 单张图片上传

```
POST /api/upload/image
Content-Type: multipart/form-data

Body:
  file: <图片文件>

Headers:
  Authorization: Bearer <admin_token>

Response:
{
  "url": "https://res.cloudinary.com/xxx/image/upload/...",
  "public_id": "rehab/exercises/xxxxx",
  "secure_url": "https://res.cloudinary.com/xxx/image/upload/...",
  "message": "上传成功"
}
```

### 批量上传

```
POST /api/upload/images
Content-Type: multipart/form-data

Body:
  files: <图片文件 1>, <图片文件 2>, ...

Response:
{
  "files": [
    { "url": "...", "public_id": "...", "secure_url": "..." },
    { "url": "...", "public_id": "...", "secure_url": "..." }
  ],
  "message": "成功上传 2 张图片"
}
```

---

## 上传限制

| 配置 | 值 |
|------|-----|
| 最大文件大小 | 10 MB |
| 支持格式 | GIF, PNG, JPG, WebP |
| 批量上传 | 最多 10 张/次 |
| 存储路径 | Cloudinary `rehab/exercises/` 文件夹 |

---

## 在现有页面中集成

### 示例：修改 ExerciseFormPage

找到 `apps/web/src/pages/admin/ExerciseFormPage.tsx`，添加：

```tsx
import { ImageUpload } from '@/components/ImageUpload'

// 在表单中添加
<ImageUpload
  label="动作演示图"
  value={formData.mediaUrl || ''}
  onChange={(url) => setFormData({ ...formData, mediaUrl: url })}
/>
```

---

## 部署到生产环境

### Railway 配置

在 Railway 项目面板的 "Variables" 中添加：

```
CLOUDINARY_CLOUD_NAME=你的 cloud_name
CLOUDINARY_API_KEY=你的 api_key
CLOUDINARY_API_SECRET=你的 api_secret
```

### 验证部署

部署完成后，访问 Railway 分配的域名测试上传功能。

---

## 免费额度

| 资源 | 免费额度 |
|------|---------|
| 存储 | 25 GB |
| 流量 | 25 GB/月 |
| 变换 | 25 GB/月 |
| API 调用 | 50,000 次/月 |

**注：** 对于小型项目完全够用。

---

## 图片优化

### 自动格式转换（GIF → WebP）

在 Cloudinary URL 后添加参数：
```
https://res.cloudinary.com/xxx/image/upload/f_auto/rehab/exercises/xxx.gif
```

### 质量优化

```
https://res.cloudinary.com/xxx/image/upload/q_auto/rehab/exercises/xxx.gif
```

### 缩略图

```
https://res.cloudinary.com/xxx/image/upload/w_200,h_200,c_fill/rehab/exercises/xxx.gif
```

---

## 管理图片

访问 [Cloudinary Dashboard](https://cloudinary.com/console)：

- **Media** - 查看所有上传的图片
- **Upload** - 手动上传图片
- **Settings** - 账号设置
- **Plan** - 查看使用量

---

## 故障排查

### 上传失败：401 Unauthorized
- 检查 JWT Token 是否有效
- 确认用户是管理员角色

### 上传失败：500 Internal Server Error
- 检查 Cloudinary 环境变量是否配置
- 查看 Railway 日志：`railway logs`

### 图片无法显示
- 确认 URL 是否正确
- 检查 Cloudinary 账号状态

---

## 相关文件

| 文件 | 说明 |
|------|------|
| `apps/api/src/lib/cloudinary.ts` | Cloudinary 配置 |
| `apps/api/src/routes/upload.routes.ts` | 上传路由 |
| `apps/web/src/components/ImageUpload.tsx` | 上传组件 |
| `apps/web/src/lib/exercises.api.ts` | API 客户端 |
| `docs/CLOUDINARY_SETUP.md` | 详细配置指南 |

---

**需要帮助？** 查看 `docs/CLOUDINARY_SETUP.md` 获取详细配置说明。
