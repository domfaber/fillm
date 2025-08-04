#!/bin/bash

echo "Deploying Film Studio App to Vercel (Dev Environment)"

# Check if Vercel CLI is installed
if ! command -v vercel &> /dev/null; then
    echo "Vercel CLI not found. Installing..."
    npm install -g vercel
fi

# Deploy to Vercel
echo "Deploying to Vercel..."
vercel --cwd ../.. --local-config deployment/dev/vercel.json

echo "Deployment completed!"
echo "Don't forget to set your environment variables in Vercel dashboard:"
echo "- NEXT_PUBLIC_SUPABASE_URL"
echo "- NEXT_PUBLIC_SUPABASE_ANON_KEY"
echo "- SUPABASE_SERVICE_ROLE_KEY"
echo "- FAL_KEY"
echo "- NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY"
echo "- STRIPE_SECRET_KEY"