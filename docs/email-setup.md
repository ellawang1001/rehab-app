# Email Service Configuration Guide

## Current Configuration Status

File location: `apps/api/.env`

```env
MAIL_HOST=smtp.163.com
MAIL_PORT=465
MAIL_SECURE=true
MAIL_USER=
MAIL_PASS=
```

## Configuration Steps

### Option 1: Use a 163 Mailbox (recommended)

1. **Log in to the 163 mailbox**
   - Visit https://mail.163.com
   - If you don't have an account, register one first

2. **Enable the SMTP service**
   - Go to mailbox settings → POP3/SMTP/IMAP
   - Enable "POP3/SMTP Service"
   - Enable "IMAP/SMTP Service"

3. **Get the authorization code**
   - On the SMTP settings page, click "Generate Authorization Code"
   - Follow the prompts to send an SMS for verification
   - Copy the generated authorization code (not the mailbox password!)

4. **Fill in the configuration**
   ```env
   MAIL_HOST=smtp.163.com
   MAIL_PORT=465
   MAIL_SECURE=true
   MAIL_USER=your-email@163.com
   MAIL_PASS=authorization-code  # Authorization code, not the login password
   ```

### Option 2: Use a QQ Mailbox

```env
MAIL_HOST=smtp.qq.com
MAIL_PORT=465
MAIL_SECURE=true
MAIL_USER=your-qq-number@qq.com
MAIL_PASS=authorization-code  # QQ mailbox authorization code
```

### Option 3: Use Gmail

```env
MAIL_HOST=smtp.gmail.com
MAIL_PORT=465
MAIL_SECURE=true
MAIL_USER=your-email@gmail.com
MAIL_PASS=app-password  # App-specific password
```

### Option 4: Use a Company/School Mailbox

```env
MAIL_HOST=smtp.your-company.com
MAIL_PORT=587  # Or 465, depending on the provider's requirements
MAIL_SECURE=true
MAIL_USER=your-email@company.com
MAIL_PASS=your-password
```

## Verify the Configuration

After completing the configuration, restart the API service:

```bash
# Run in the project root directory
npm run dev
```

Watch the console output:
- If you see `🕐 Initializing scheduled tasks...` and `✅ Scheduled tasks initialized`, the service started normally
- If the email configuration is wrong, you will see an error message in the console when an email is sent

## Test Email Sending

You can manually trigger a test (requires admin privileges):

```javascript
// Run in the browser console (log in to the admin account first)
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
  // Update the notification settings, enable email notifications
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

## FAQ

### 1. Authorization Code vs Password
- The **authorization code** is a dedicated password the mailbox provider generates for third-party apps
- The authorization code is not the same as your mailbox login password
- The authorization code can be regenerated in the mailbox settings

### 2. Port Selection
- **465**: SSL encryption port (recommended)
- **587**: TLS encryption port
- **25**: Unencrypted port (not recommended, may be blocked by firewalls)

### 3. Sending Fails
Check the console logs for common errors:
- `Authentication failed`: wrong authorization code
- `Connection timeout`: network issue or the port is blocked
- `Invalid sender`: the sender address does not match the authenticated account

### 4. Emails Go to Spam
- A new mailbox needs some time to build reputation
- Make sure the email content is legitimate
- You can add SPF/DKIM records (requires your own domain)

## Security Tips

⚠️ **Important**:
- Do not commit the `.env` file to Git
- Use environment variables to manage sensitive information in production
- Rotate authorization codes/passwords regularly
- Monitor email volume to avoid being flagged as a spam sender
