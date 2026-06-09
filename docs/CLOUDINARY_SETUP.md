# Cloudinary Image Storage Configuration Guide

## Step 1: Register a Cloudinary Account

1. Visit [https://cloudinary.com](https://cloudinary.com)
2. Click **"Sign Up Free"**
3. Sign in quickly with a GitHub account (recommended) or register with an email

## Step 2: Get the API Keys

After logging in successfully, go to the Dashboard:

1. Click your username in the top-left → **"Account Settings"**
2. In the **"API Keys"** tab, find:
   - **Cloud Name** (e.g. `dxxxxx`)
   - **API Key** (e.g. `123456789012345`)
   - **API Secret** (e.g. `abcdefghijklmnopqrst`) - you need to click "Reveal" to show it

## Step 3: Configure Environment Variables

### Development Environment (local)

Add the following to the `apps/api/.env` file:

```bash
CLOUDINARY_CLOUD_NAME=your cloud_name
CLOUDINARY_API_KEY=your api_key
CLOUDINARY_API_SECRET=your api_secret
```

### Production Environment (Railway)

In the Railway project panel:
1. Click your API service
2. Go to the "Variables" tab
3. Add the following three variables:
   - `CLOUDINARY_CLOUD_NAME`
   - `CLOUDINARY_API_KEY`
   - `CLOUDINARY_API_SECRET`

## Step 4: Verify the Configuration

After restarting the API service, go to the admin page to create an exercise and try uploading a GIF image.

After a successful upload, you can view the uploaded image in the "Media" tab of the Cloudinary Dashboard.

## Free Tier Description

| Resource | Free Tier |
|------|---------|
| Storage | 25 GB |
| Bandwidth | 25 GB/month |
| Transformations | 25 GB/month |
| API calls | 50,000/month |

More than enough for a small project.

## Image URL Description

The URL format returned after a successful upload:
```
https://res.cloudinary.com/YOUR_CLOUD_NAME/image/upload/v1234567890/rehab/exercises/xxxxx.gif
```

This URL can be used directly in:
- The `mediaUrl` field of an exercise
- Demonstration images for rehabilitation plans
- Anywhere an image is needed

## Optimization Suggestions

### GIF to WebP (automatic)

Cloudinary supports automatic format optimization; just add a parameter after the URL:
```
https://res.cloudinary.com/xxx/image/upload/f_auto/rehab/exercises/xxx.gif
```

### Image Compression

Add a quality parameter at upload time or in the URL:
```
https://res.cloudinary.com/xxx/image/upload/q_auto/rehab/exercises/xxx.gif
```

### Cropping and Scaling

```
https://res.cloudinary.com/xxx/image/upload/w_300,h_300,c_fill/rehab/exercises/xxx.gif
```

## Managing Images

In the Cloudinary Dashboard you can:
- View all uploaded images
- Delete unneeded images
- Create folders for categorized management
- View usage statistics

## Troubleshooting

### Upload fails: 401 Unauthorized
- Check whether the API Key and Secret are correct
- Confirm the environment variables are configured correctly

### Upload fails: 403 Forbidden
- Confirm the account status is normal
- Check whether you have exceeded the free tier

### Image cannot be accessed
- Confirm the URL is correct
- Check whether the Cloudinary account is in arrears
