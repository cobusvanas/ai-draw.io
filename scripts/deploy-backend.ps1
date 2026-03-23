$ErrorActionPreference = "Stop"

Write-Host "Deploying backend to production..."

$env:AWS_PROFILE = "main"
$env:AWS_REGION  = "af-south-1"

$ExpectedAccount = "771497863837"
$ActualAccount = (aws sts get-caller-identity --query Account --output text)
if ($ActualAccount -ne $ExpectedAccount) {
  Write-Error "Wrong AWS account. Expected $ExpectedAccount, got $ActualAccount."
  exit 1
}

Set-Location server
npm install

npx serverless deploy --stage production --region $env:AWS_REGION --verbose

Write-Host "Backend deployed."
