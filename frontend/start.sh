#!/bin/sh
set -e

# Iniciar servidor de emails en puerto 3001 (background)
echo "Starting email render service..."
node /app/email-server.mjs &

# Iniciar nginx en primer plano
echo "Starting nginx..."
exec nginx -g "daemon off;"
