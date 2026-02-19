#!/bin/bash
echo "🧹 Cleaning cache..."
rm -rf node_modules/.vite
rm -rf dist

echo "🔍 Checking Vite version..."
npm list vite

echo "✅ Ready to test HMR"
echo "👉 Run: npm run dev"
echo "👉 Then edit a file and watch the terminal"
