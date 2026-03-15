#!/bin/bash
set -e

STAGE=${1:-staging}
if [[ "$STAGE" != "production" && "$STAGE" != "staging" ]]; then
  echo "Usage: $0 [production|staging]"
  exit 1
fi

echo "Deploying backend to $STAGE..."

aws sts get-caller-identity > /dev/null

export AWS_ACCESS_KEY_ID=$(aws configure get aws_access_key_id)
export AWS_SECRET_ACCESS_KEY=$(aws configure get aws_secret_access_key)
export AWS_REGION=$(aws configure get region)
export AWS_SDK_LOAD_CONFIG=1

if [ ! -f "server/.env.$STAGE" ]; then
  echo "Warning: server/.env.$STAGE not found. Secrets Manager will be used."
fi

cd server
npm install

npx serverless deploy \
  --stage "$STAGE" \
  --region "${AWS_REGION:-af-south-1}" \
  --verbose

echo "Backend deployed."
