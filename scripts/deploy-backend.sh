#!/bin/bash
set -e

echo "Deploying backend to production..."

export AWS_PROFILE=main
export AWS_REGION=af-south-1

EXPECTED_ACCOUNT="771497863837"
ACTUAL_ACCOUNT=$(aws sts get-caller-identity --query Account --output text)
if [ "$ACTUAL_ACCOUNT" != "$EXPECTED_ACCOUNT" ]; then
  echo "ERROR: Wrong AWS account. Expected $EXPECTED_ACCOUNT, got $ACTUAL_ACCOUNT."
  exit 1
fi

cd server
npm install

npx serverless deploy \
  --stage production \
  --region "${AWS_REGION}" \
  --verbose

echo "Backend deployed."
