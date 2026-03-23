$ErrorActionPreference = "Stop"

$env:AWS_PROFILE = "main"
$env:AWS_REGION  = "af-south-1"

$S3Bucket         = "ai-draw.inthing.co.za"
$ApiUrl           = "https://ai-draw-api.inthing.co.za"
$CloudFrontOrigin = "ai-draw.inthing.co.za.s3"

Write-Host "Deploying frontend to production ($S3Bucket)..."

Set-Location client

@"
VITE_API_BASE_URL=$ApiUrl
VITE_AWS_REGION=af-south-1
"@ | Set-Content .env.production

npm install
npm run build:prod

aws s3 sync dist/ "s3://$S3Bucket" --delete

aws s3 cp dist/index.html "s3://$S3Bucket/index.html" `
  --cache-control "no-cache, no-store, must-revalidate" `
  --content-type "text/html"

$DistId = aws cloudfront list-distributions `
  --query "DistributionList.Items[?Origins.Items[0].DomainName | starts_with(@,'$CloudFrontOrigin')].Id" `
  --output text

if ($DistId) {
  aws cloudfront create-invalidation --distribution-id $DistId --paths "/*"
  Write-Host "CloudFront cache invalidated for $DistId"
}

Write-Host "Frontend deployed to https://$S3Bucket"
