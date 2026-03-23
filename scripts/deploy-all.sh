#!/bin/bash
set -e

echo "=== Full deployment to production ==="

bash scripts/deploy-backend.sh

echo "Waiting for API Gateway to propagate..."
sleep 10

bash scripts/deploy-frontend.sh

echo "=== Deployment complete ==="
echo "API:      https://ai-draw-api.inthing.co.za"
echo "Frontend: https://ai-draw.inthing.co.za"
