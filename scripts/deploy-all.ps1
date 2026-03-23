$ErrorActionPreference = "Stop"

Write-Host "=== Full deployment to production ==="

& "$PSScriptRoot/deploy-backend.ps1"

Write-Host "Waiting for API Gateway to propagate..."
Start-Sleep -Seconds 10

& "$PSScriptRoot/deploy-frontend.ps1"

Write-Host "=== Deployment complete ==="
Write-Host "API:      https://ai-draw-api.inthing.co.za"
Write-Host "Frontend: https://ai-draw.inthing.co.za"
