#!/bin/bash
set -e

STAGE=${1:-staging}
SECRET_NAME="ai-draw-io/$STAGE/env"

echo "Updating secrets for $STAGE..."

aws secretsmanager put-secret-value \
  --secret-id "$SECRET_NAME" \
  --secret-string file://secrets-$STAGE.json

echo "Secrets updated: $SECRET_NAME"
