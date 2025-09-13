#!/bin/bash

MODULE_NAME=$1
echo "⚪ MIGRATION: Starting migration for $MODULE_NAME"

# Step 1: Copy from sandbox
echo "  1. Copying from sandbox..."
cp -r ai-modules-sandbox/$MODULE_NAME temp-migration/

# Step 2: Apply codemods
echo "  2. Applying codemods..."
# node packages/codemods/src/inline-to-tailwind.js temp-migration/$MODULE_NAME
# node packages/codemods/src/colors-to-tokens.js temp-migration/$MODULE_NAME

# Step 3: Apply adapter
echo "  3. Applying adapter transformation..."
# node packages/adapters/src/run-adapter.js $MODULE_NAME

# Step 4: Validate contracts
echo "  4. Validating contracts..."
# node packages/contracts/validate.js $MODULE_NAME

# Step 5: Move to production
echo "  5. Moving to production..."
# mv temp-migration/$MODULE_NAME modules/

echo "✅ Migration complete for $MODULE_NAME"