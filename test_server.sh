#!/bin/bash

# Load environment variables from .env if it exists
if [ -f .env ]; then
  set -a
  . ./.env
  set +a
fi

read -p "Enter OpenRouter API key: " OR_KEY

# Run the server with the provided API key without persisting it
OPENROUTER_API_KEY="$OR_KEY" NODE_ENV=test node index.js
