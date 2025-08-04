# Deployment Guide

## Vercel Deployment Setup

This project is configured for automatic deployment to Vercel via GitHub Actions.

### Prerequisites

1. **Vercel Account**: Create an account at [vercel.com](https://vercel.com)
2. **Vercel CLI**: Install globally with `npm i -g vercel`
3. **Supabase Project**: Set up a Supabase project for production

### GitHub Secrets Configuration

Add the following secrets to your GitHub repository settings:

#### Required Vercel Secrets
```
VERCEL_TOKEN=your_vercel_token
VERCEL_ORG_ID=your_vercel_org_id
VERCEL_PROJECT_ID=your_vercel_project_id
```

#### Environment Variables (in Vercel Dashboard)
```
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
FAL_KEY=your_fal_ai_api_key
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=your_stripe_publishable_key (optional)
STRIPE_SECRET_KEY=your_stripe_secret_key (optional)
NEXT_PUBLIC_APP_URL=https://your-vercel-app-url.vercel.app
```

### Setup Instructions

1. **Connect to Vercel**:
   ```bash
   vercel login
   vercel link
   ```

2. **Get Vercel IDs**:
   ```bash
   vercel env ls
   # Copy the ORG_ID and PROJECT_ID from the output
   ```

3. **Add GitHub Secrets**:
   - Go to GitHub repo → Settings → Secrets and variables → Actions
   - Add the three Vercel secrets listed above

4. **Configure Environment Variables**:
   - Go to Vercel Dashboard → Your Project → Settings → Environment Variables
   - Add all environment variables listed above

### Deployment Workflow

- **Dev Branch**: Pushes to `dev` branch trigger preview deployments
- **Pull Requests**: PRs to `dev` branch get deployment preview links
- **Production**: Manual promotion from Vercel dashboard or separate workflow

### Database Setup for Production

1. Create Supabase project for production
2. Run migration scripts in order:
   ```sql
   -- Run these in your Supabase SQL editor
   scripts/001-create-tables.sql
   scripts/002-add-film-settings.sql
   scripts/003-add-auth-and-billing.sql
   scripts/017-create-film-projects-table.sql
   scripts/018-add-foreign-keys-and-policies.sql
   scripts/021-add-aspect-ratio-to-projects.sql
   ```

### Local Development

```bash
# Start local development with Docker
bash deployment/local/start.sh

# Or run locally without Docker
pnpm install
pnpm dev
```

### Troubleshooting

- **Build Errors**: Check that all environment variables are set in Vercel
- **Database Errors**: Ensure Supabase migrations have been run
- **API Errors**: Verify FAL AI API key is valid and has sufficient credits