# AI Receptionist Deployment Guide

Follow these steps to get your AI Receptionist live in under 10 minutes.

## Step 1: Clone and Prepare
Unzip this `deploy` folder on your server.

## Step 2: Set Environment Variables
Copy `.env.example` to `.env` and fill in your keys:
- `ANTHROPIC_API_KEY`: Get this from the Anthropic Console.
- `SECRET_KEY`: A long random string.

## Step 3: Run with Docker
Ensure Docker and Docker Compose are installed, then run:
```bash
docker-compose up -d
```

This will start:
- **Backend API** at `http://localhost:8000`
- **Admin Dashboard** at `http://localhost:3000`

## Step 4: Add Widget to Your Site
Paste the following snippet into your website's HTML (before `</body>`):

```html
<script 
  src="https://api.receptionist.yourdomain.com/widget/receptionist.js" 
  data-business-id="YOUR_BUSINESS_ID">
</script>
```

Replace `YOUR_BUSINESS_ID` with the ID generated in your dashboard.
