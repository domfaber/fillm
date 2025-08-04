# Film Studio App Deployment

This directory contains deployment configurations for different environments.

## Local Development

### Prerequisites
- Docker and Docker Compose installed
- Node.js 18+ (for local development without Docker)

### Quick Start
```bash
cd deployment/local
./start.sh
```

This will:
1. Create a `.env.local` file if it doesn't exist
2. Start the application and PostgreSQL database using Docker Compose
3. Application will be available at http://localhost:3002
4. Database will be available at localhost:5433

### Environment Variables
Update `.env.local` with your actual values:
- `NEXT_PUBLIC_SUPABASE_URL`: Your Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Your Supabase anonymous key
- `SUPABASE_SERVICE_ROLE_KEY`: Your Supabase service role key
- `FAL_KEY`: Your FAL AI API key
- `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`: Your Stripe publishable key
- `STRIPE_SECRET_KEY`: Your Stripe secret key

### Stop Local Environment
```bash
cd deployment/local
./stop.sh
```

## Dev Environment (Vercel)

### Prerequisites
- Vercel CLI installed (`npm install -g vercel`)
- Vercel account and project configured

### Deploy
```bash
cd deployment/dev
./deploy.sh
```

### Environment Variables
Set these in your Vercel dashboard:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `FAL_KEY`
- `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`
- `STRIPE_SECRET_KEY`
- `NEXT_PUBLIC_APP_URL` (automatically set by Vercel)

## Database Setup

The application uses SQL scripts in the `/scripts` directory. For local development, these are automatically loaded into PostgreSQL on first startup.

For production environments, run these scripts manually in your Supabase dashboard or using the Supabase CLI.

## File Structure
```
deployment/
├── local/
│   ├── Dockerfile              # Docker image for local development
│   ├── docker-compose.yml      # Local services configuration
│   ├── start.sh               # Start local environment
│   └── stop.sh                # Stop local environment
├── dev/
│   ├── vercel.json            # Vercel deployment configuration
│   └── deploy.sh              # Deploy to Vercel
└── README.md                  # This file
```