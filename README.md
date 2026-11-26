# Spades Atlas

A lightweight, responsive website for Spades Atlas Company Ltd. Built with browser-native JavaScript, HTML and CSS, with a small Node.js email endpoint and no frontend bundler.

## Requirements

- Node.js 22 or newer
- npm

## Run locally

```sh
npm run dev
```

Open the URL printed by the server (normally `http://localhost:5173`).

## Build and preview

```sh
npm run build
npm run preview
```

The static website is copied into `dist/`. The preview server serves that built directory.

## Pages

- `/` — overview and capabilities
- `/services` — detailed service descriptions
- `/about` — company, mission and ethics
- `/contact` — project enquiry form

## Enquiry delivery

The form posts to /api/contact and sends to info@spadesatlas.com through authenticated SMTP. It only confirms success after the SMTP server accepts the recipient. Missing configuration and rejected mail return errors; form entries are preserved for retry. SMTP acceptance does not guarantee final inbox delivery.

Copy .env.example to .env and supply the mailbox provider's SMTP host, port, username and password (or app password). Never commit credentials. Local dev and preview load .env automatically. For Vercel, set the same environment variables in project settings and redeploy; api/contact.js provides the serverless endpoint. A static-only upload of dist cannot run the form endpoint.

SMTP uses TLS on port 465 or requires STARTTLS on other ports. See https://nodemailer.com/smtp for provider settings. The recipient is fixed server-side; visitors cannot choose an arbitrary destination. A honeypot, length checks, origin checks and per-instance rate limiting provide basic abuse protection. For public multi-instance deployments, configure hosting-level rate limiting. Newsletter consent is included in the enquiry email; it does not automatically subscribe anyone.

## Images

Run npm run optimize:images after changing the source photographs. Sharp creates responsive WebP variants and public/image-manifest.js. The generated files are checked in, so the production build only copies assets. Original images and partner artwork remain unchanged. Responsive image sizes, lazy loading and async decoding are applied to below-fold photographs. The hero uses separate mobile and desktop backgrounds.

Run npm test and npm run build to verify changes. Email tests use a mock transport and never send real messages.
