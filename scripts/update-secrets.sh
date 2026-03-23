#!/bin/bash
set -e

SECRET_NAME="ai-draw-io/production/env"

export AWS_PROFILE=main
export AWS_REGION=af-south-1

echo "Updating secrets for production..."

aws secretsmanager put-secret-value \
  --secret-id "$SECRET_NAME" \
  --secret-string file://secrets-production.json

echo "Secrets updated: $SECRET_NAME"
