#!/bin/bash
set -e

STAGE=${1:-staging}
if [[ "$STAGE" != "production" && "$STAGE" != "staging" ]]; then
  echo "Usage: $0 [production|staging]"
  exit 1
fi

if [ "$STAGE" = "production" ]; then
  S3_BUCKET="ai-draw.io"
  API_URL="https://api.ai-draw.io"
  CLOUDFRONT_ORIGIN="ai-draw.io.s3"
else
  S3_BUCKET="staging.ai-draw.io"
  API_URL="https://api-staging.ai-draw.io"
  CLOUDFRONT_ORIGIN="staging.ai-draw.io.s3"
fi

echo "Deploying frontend to $STAGE ($S3_BUCKET)..."

cd client

cat > .env.production << EOF
VITE_API_BASE_URL=$API_URL
VITE_AWS_REGION=af-south-1
EOF

npm install
npm run build:prod

aws s3 sync dist/ "s3://$S3_BUCKET" --delete

aws s3 cp dist/index.html "s3://$S3_BUCKET/index.html" \
  --cache-control "no-cache, no-store, must-revalidate" \
  --content-type "text/html"

DIST_ID=$(aws cloudfront list-distributions \
  --query "DistributionList.Items[?Origins.Items[0].DomainName | starts_with(@,'$CLOUDFRONT_ORIGIN')].Id" \
  --output text)

if [ -n "$DIST_ID" ]; then
  aws cloudfront create-invalidation \
    --distribution-id "$DIST_ID" \
    --paths "/*"
  echo "CloudFront cache invalidated for $DIST_ID"
fi

echo "Frontend deployed to https://$S3_BUCKET"
