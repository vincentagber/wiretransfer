# WireTransfer 🚀

A modern, high-performance file transfer web application built with **Next.js (App Router)**, **TypeScript**, and **Tailwind CSS**. Optimized for deployment on **cPanel** and shared hosting.

---

## ✨ Features

- **📁 File Management**:
  - Drag-and-drop or file picker upload.
  - Free plan: 2 GB per file and 3 GB per transfer.
  - Pro plan: $10/month, 10 GB per file and 20 GB per transfer.
  - Files stored locally on the server filesystem.
- **⏳ Expiration Controls**: Customizable transfer lifetime (1 Day, 3 Days, 1 Week, 2 Weeks, 1 Month).
- **🔒 Password Protection**: Optional password hashing using Web Crypto SHA-256.
- **📤 Shareable Transfer Hub**: Instant shareable transfer link, QR code for mobile sharing.
- **📥 Recipient Download**: Individual file download and one-click ZIP archive download.
- **💳 Payments**: One-time and subscription Pro checkout powered by Bachs.
- **🗄️ Database**: MySQL/MariaDB (cPanel compatible).

---

## 🛠️ Tech Stack

- **Framework**: Next.js 14+ (App Router; Node.js 22+ for the Bachs SDK)
- **Language**: TypeScript (Strict mode)
- **Database**: MySQL / MariaDB (via `mysql2`)
- **Styling**: Tailwind CSS
- **Icons**: Lucide React
- **Archive Generation**: JSZip
- **Subscription checkout**: Bachs
- **QR Code**: QRCode.react
- **Testing**: Vitest
- **Deployment**: cPanel / shared hosting (Next.js standalone output)

---

## 🗄️ Database Setup

1. Create a MySQL database and user in cPanel (MySQL Databases).
2. Import `database/schema.sql` into your database via phpMyAdmin or command line.
3. Note your database credentials for the `.env` file.

---

## ⚙️ Environment Configuration

Copy `.env` to `.env.local` (for development) and set the values provided by your host:

```
DB_HOST=localhost
DB_PORT=3306
DB_USER=your_db_user
DB_PASSWORD=your_db_password
DB_NAME=your_db_name

STORAGE_PATH=./storage/uploads
APP_URL=https://api.uavtech.ng

BACHS_API_KEY=your_bachs_api_key
BACHS_WEBHOOK_SECRET=your_bachs_webhook_secret
BACHS_PRO_MONTHLY_PRODUCT_ID=your_bachs_product_id

CRON_SECRET=your_cron_secret
```

---

## 🚀 Deploy to cPanel

### Prerequisites
- Node.js 22+ (via cPanel "Setup Node.js App")
- MySQL database
- SSH or Terminal access (optional, for building)

### Option 1: Build locally, upload to cPanel

1. Install dependencies:
   ```bash
   pnpm install
   ```

2. Build for production:
   ```bash
   pnpm build
   ```

3. Upload the following to your cPanel account:
   - `.next/standalone/` (contains the server and all dependencies)
   - `.next/static/` (static assets)
   - `public/` (public assets)
   - `package.json` (for reference)
   - `database/schema.sql` (for database setup)

4. In cPanel, go to **Setup Node.js App**:
   - Create a new application
   - Select Node.js version (22+)
   - Set application root to your app folder
   - Set startup file to `.next/standalone/server.js`
   - Set environment variables from your `.env` file
   - Save and restart the app

5. Set up a cron job in cPanel for cleanup (optional, daily):
   ```
   0 6 * * * curl -H "Authorization: Bearer your_cron_secret" https://api.uavtech.ng/api/cron/cleanup-transfers
   ```

### Option 2: Build on cPanel

1. Upload the repository to cPanel.
2. In cPanel Terminal, run:
   ```bash
   pnpm install
   pnpm build
   ```
3. Configure the Node.js app in cPanel to use `.next/standalone/server.js` as the startup file.

---

## 📡 API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/transfers/prepare` | Initialize a transfer and get upload URLs. |
| `POST` | `/api/transfers` | Create a transfer with Base64-encoded files. |
| `GET` | `/api/transfers/[id]` | Retrieve transfer metadata. |
| `POST` | `/api/transfers/[id]` | Verify transfer password. |
| `GET` | `/api/transfers/[id]/download/[fileId]` | Download an individual file. |
| `GET` | `/api/transfers/[id]/download-all` | Download all files as a ZIP. |
| `POST` | `/api/transfers/[id]/complete` | Complete a multipart upload. |
| `POST` | `/api/transfers/[id]/files/[fileId]/sign` | Get a signed upload URL for a file. |
| `POST` | `/api/auth/login` | Sign in with email and password. |
| `POST` | `/api/auth/logout` | Sign out. |
| `POST` | `/api/billing/checkout` | Create a Bachs checkout session. |
| `GET` | `/api/billing/status` | Check subscription status. |
| `POST` | `/api/webhooks/bachs` | Bachs subscription webhook endpoint. |
| `GET` | `/api/cron/cleanup-transfers` | Clean up expired transfers (cron, requires secret). |

---

## 🧪 Running Tests

```bash
pnpm test
```

---

## 📄 License

WireTransfer is proprietary software. All rights reserved.
See [LICENSE](./LICENSE) for full terms.

This software is the intellectual property of Vincent Agber.
Unauthorized reproduction, redistribution, or modification is
prohibited except as permitted by the applicable licence or with
written authorization from the copyright owner.

For licensing, modification permissions, or redistribution
requests, contact: vincentagber74@gmail.com

---

## Developer & Intellectual Property

Originally designed, developed and authored by:

**Vincent Agber**

Original GitHub Repository:
https://github.com/vincentagber/wiretransfer

Copyright © 2026 Vincent Agber.
All Rights Reserved.

This project is protected by its applicable
software licence and intellectual property rights.

For authorized modifications, commercial
licensing, or redistribution permissions,
contact the original developer.

**Original Developer: Vincent Agber**
