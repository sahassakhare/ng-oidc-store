#!/bin/bash

# Build script for ng-oidc-store library

echo "Building ng-oidc-store library..."

# Clean previous build
echo "Cleaning previous build..."
npm run clean

# Install dependencies if needed
if [ ! -d "node_modules" ]; then
    echo "Installing dependencies..."
    npm install
fi

# Run linting
echo "Running linter..."
npm run lint

# Run tests
echo "Running tests..."
npm test -- --no-watch --no-progress --browsers=ChromeHeadless

# Build the library
echo "Building library..."
npm run build:prod

echo "Build complete! Library output in ./dist"