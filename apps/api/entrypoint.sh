#!/bin/bash
set -e

echo "🚀 Starting YourBrand API..."

echo "⏳ Waiting for database connection..."
timeout=60
counter=0
if [ -z "$DATABASE_URL" ]; then
  echo "❌ DATABASE_URL is not set"
  exit 1
fi

until node -e "const net=require('net'); const {URL}=require('url'); const u=new URL(process.env.DATABASE_URL); const host=u.hostname; const port=Number(u.port || 5432); const socket=net.connect(port, host); socket.on('connect', ()=>{console.log('✅ DB port open'); process.exit(0);}); socket.on('error', ()=>process.exit(1));"; do
  counter=$((counter + 1))
  if [ $counter -gt $timeout ]; then
    echo "❌ Database connection timeout after ${timeout} seconds"
    exit 1
  fi
  echo "  Waiting for database... (${counter}s)"
  sleep 1
done

echo "✅ Database is ready!"

echo "🔄 Running database migrations..."
cd /app
npx prisma migrate deploy --schema=./libs/prisma/schema.prisma

if [ $? -eq 0 ]; then
  echo "✅ Migrations completed successfully"
else
  echo "❌ Migrations failed"
  exit 1
fi

echo "🔧 Generating Prisma Client..."
npx prisma generate --schema=./libs/prisma/schema.prisma

if [ $? -eq 0 ]; then
  echo "✅ Prisma Client generated"
else
  echo "⚠️  Prisma Client generation failed, but continuing..."
fi

echo "🎯 Starting API server..."
cd /app/apps/api
exec node dist/main.js


