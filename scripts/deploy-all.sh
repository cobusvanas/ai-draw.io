#!/bin/bash
set -e

STAGE=${1:-staging}

echo "=== Full deployment to $STAGE ==="

bash scripts/deploy-backend.sh "$STAGE"

echo "Waiting for API Gateway to propagate..."
sleep 10

bash scripts/deploy-frontend.sh "$STAGE"

echo "=== Deployment complete ==="
echo "API:      https://api${STAGE:+"-$STAGE"}.ai-draw.io"
echo "Frontend: https://$STAGE.ai-draw.io"
