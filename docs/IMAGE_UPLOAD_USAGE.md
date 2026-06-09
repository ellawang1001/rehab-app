# Cloudinary Image Upload - Usage Guide

## Implementation Complete ✅

The completed Cloudinary image upload feature includes:

### Backend (`apps/api`)

1. **Dependency Installation**
   - `cloudinary` - Cloudinary Node.js SDK
   - `multer` - File upload middleware

2. **New Files**
   - `src/lib/cloudinary.ts` - Cloudinary configuration and upload utilities
   - `src/routes/upload.routes.ts` - Upload API routes

3. **Route Registration**
   - `POST /api/upload/image` - Single image upload
   - `POST /api/upload/images` - Batch upload (up to 10 images)

### Frontend (`apps/web`)

1. **API Client**
   - `src/lib/exercises.api.ts` - Added the `uploadImage()` function

2. **Upload Component**
   - `src/components/ImageUpload.tsx` - Reusable image upload component

---

## How to Use

### 1. Configure Cloudinary Environment Variables

Add the following to the `apps/api/.env` file:

```bash
CLOUDINARY_CLOUD_NAME=your cloud_name
CLOUDINARY_API_KEY=your api_key
CLOUDINARY_API_SECRET=your api_secret
```

**Get the keys:** Visit [cloudinary.com](https://cloudinary.com) → Account Settings → API Keys

### 2. Restart the API Service

```bash
cd /d/claude/rehab-project/apps/api
npm run dev
```

### 3. Use It on the Admin Page

#### Option A: Use the ImageUpload Component

```tsx
import { ImageUpload } from '@/components/ImageUpload'

function MyForm() {
  const [mediaUrl, setMediaUrl] = useState('')

  return (
    <div>
      <ImageUpload
        label="Exercise Demo GIF"
        value={mediaUrl}
        onChange={(url) => setMediaUrl(url)}
        accept="image/gif,image/png,image/jpeg"
        maxSize={10}
      />
    </div>
  )
}
```

#### Option B: Call the API Directly

```tsx
import { uploadImage } from '@/lib/exercises.api'

async function handleUpload(file: File) {
  try {
    const result = await uploadImage(file)
    console.log('Upload succeeded:', result.url)
    // Save result.url to your data field
  } catch (error) {
    console.error('Upload failed:', error)
  }
}
```

---

## API Endpoints

### Single Image Upload

```
POST /api/upload/image
Content-Type: multipart/form-data

Body:
  file: <image file>

Headers:
  Authorization: Bearer <admin_token>

Response:
{
  "url": "https://res.cloudinary.com/xxx/image/upload/...",
  "public_id": "rehab/exercises/xxxxx",
  "secure_url": "https://res.cloudinary.com/xxx/image/upload/...",
  "message": "Upload succeeded"
}
```

### Batch Upload

```
POST /api/upload/images
Content-Type: multipart/form-data

Body:
  files: <image file 1>, <image file 2>, ...

Response:
{
  "files": [
    { "url": "...", "public_id": "...", "secure_url": "..." },
    { "url": "...", "public_id": "...", "secure_url": "..." }
  ],
  "message": "Successfully uploaded 2 images"
}
```

---

## Upload Limits

| Configuration | Value |
|------|-----|
| Maximum file size | 10 MB |
| Supported formats | GIF, PNG, JPG, WebP |
| Batch upload | Up to 10 images per request |
| Storage path | Cloudinary `rehab/exercises/` folder |

---

## Integrating into Existing Pages

### Example: Modify ExerciseFormPage

Find `apps/web/src/pages/admin/ExerciseFormPage.tsx` and add:

```tsx
import { ImageUpload } from '@/components/ImageUpload'

// Add inside the form
<ImageUpload
  label="Exercise Demo Image"
  value={formData.mediaUrl || ''}
  onChange={(url) => setFormData({ ...formData, mediaUrl: url })}
/>
```

---

## Deploying to Production

### Railway Configuration

Add the following in the "Variables" section of the Railway project panel:

```
CLOUDINARY_CLOUD_NAME=your cloud_name
CLOUDINARY_API_KEY=your api_key
CLOUDINARY_API_SECRET=your api_secret
```

### Verify the Deployment

After deployment, visit the domain assigned by Railway to test the upload feature.

---

## Free Tier

| Resource | Free Tier |
|------|---------|
| Storage | 25 GB |
| Bandwidth | 25 GB/month |
| Transformations | 25 GB/month |
| API calls | 50,000/month |

**Note:** More than enough for a small project.

---

## Image Optimization

### Automatic Format Conversion (GIF → WebP)

Add a parameter after the Cloudinary URL:
```
https://res.cloudinary.com/xxx/image/upload/f_auto/rehab/exercises/xxx.gif
```

### Quality Optimization

```
https://res.cloudinary.com/xxx/image/upload/q_auto/rehab/exercises/xxx.gif
```

### Thumbnails

```
https://res.cloudinary.com/xxx/image/upload/w_200,h_200,c_fill/rehab/exercises/xxx.gif
```

---

## Managing Images

Visit the [Cloudinary Dashboard](https://cloudinary.com/console):

- **Media** - View all uploaded images
- **Upload** - Manually upload images
- **Settings** - Account settings
- **Plan** - View usage

---

## Troubleshooting

### Upload fails: 401 Unauthorized
- Check whether the JWT Token is valid
- Confirm the user has the admin role

### Upload fails: 500 Internal Server Error
- Check whether the Cloudinary environment variables are configured
- View the Railway logs: `railway logs`

### Image cannot be displayed
- Confirm the URL is correct
- Check the Cloudinary account status

---

## Related Files

| File | Description |
|------|------|
| `apps/api/src/lib/cloudinary.ts` | Cloudinary configuration |
| `apps/api/src/routes/upload.routes.ts` | Upload routes |
| `apps/web/src/components/ImageUpload.tsx` | Upload component |
| `apps/web/src/lib/exercises.api.ts` | API client |
| `docs/CLOUDINARY_SETUP.md` | Detailed configuration guide |

---

**Need help?** Check `docs/CLOUDINARY_SETUP.md` for detailed configuration instructions.
