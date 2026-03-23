#!/bin/sh
set -e  

echo "⏳ Waiting for database..."

until nc -z db 5432; do
  sleep 2
done

echo "✅ Database is ready"

echo "🚀 Syncing schema..."
npx prisma migrate deploy

echo "🌱 Checking if seed is needed..."

set +e
SEED_CHECK=$(psql "$DATABASE_URL" -t -c 'SELECT COUNT(*) FROM "Category";' 2>/dev/null | tr -d ' ')
set -e

if [ -z "$SEED_CHECK" ]; then
  SEED_CHECK="0"
fi

if [ "$SEED_CHECK" -eq "0" ]; then
  echo "🌱 Running seed..."
  
  psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f /app/prisma/seed-data.sql
  
  echo "✅ Seed completed!"
else
  echo "⏭️ Seed skipped (data already exists)"
fi

echo "🚀 Starting app..."

exec node server.js