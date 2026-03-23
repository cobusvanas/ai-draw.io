#!/bin/bash
set -e

export AWS_PROFILE=main
export AWS_REGION=af-south-1

S3_BUCKET="ai-draw.inthing.co.za"
API_URL="https://ai-draw-api.inthing.co.za"
CLOUDFRONT_DIST_ID="E17DM2QQUBUAFP"

echo "Deploying frontend to production ($S3_BUCKET)..."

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

aws cloudfront create-invalidation \
  --distribution-id "$CLOUDFRONT_DIST_ID" \
  --paths "/*"
echo "CloudFront cache invalidated ($CLOUDFRONT_DIST_ID)"

echo "Frontend deployed to https://$S3_BUCKET"
