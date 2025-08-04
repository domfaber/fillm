#!/bin/bash

echo "Starting Film Studio App - Local Development"

# Create .env.local if it doesn't exist
if [ ! -f ".env.local" ]; then
    echo "Creating .env.local file..."
    cat > .env.local << EOL
# Database
NEXT_PUBLIC_SUPABASE_URL=http://localhost:54321
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# FAL AI
FAL_KEY=your_fal_key

# Stripe (for billing)
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=your_stripe_publishable_key
STRIPE_SECRET_KEY=your_stripe_secret_key

# App URL
NEXT_PUBLIC_APP_URL=http://localhost:3002
EOL
    echo "Please update .env.local with your actual environment variables"
fi

# Stop any existing services
docker compose -f deployment/local/docker-compose.yml down

# Start services
docker compose -f deployment/local/docker-compose.yml up --build -d