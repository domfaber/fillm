#!/bin/bash

echo "Stopping Film Studio App - Local Development"

# Stop services
docker compose -f deployment/local/docker-compose.yml down

echo "Local development environment stopped"