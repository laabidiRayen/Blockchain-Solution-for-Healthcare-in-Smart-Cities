#!/usr/bin/env pwsh
Write-Host "Cleaning up old deployments..." -ForegroundColor Cyan

# Remove cache
if (Test-Path "./cache") {
    Remove-Item "./cache" -Recurse -Force
    Write-Host "✓ Removed ./cache" -ForegroundColor Green
}

# Remove artifacts
if (Test-Path "./artifacts") {
    Remove-Item "./artifacts" -Recurse -Force
    Write-Host "✓ Removed ./artifacts" -ForegroundColor Green
}

# Clean npm modules (optional, usually not needed)
# if (Test-Path "./node_modules") {
#     Remove-Item "./node_modules" -Recurse -Force
#     npm install
# }

Write-Host "`nCleanup complete!" -ForegroundColor Green
Write-Host "Next steps:" -ForegroundColor Cyan
Write-Host "1. npx hardhat compile"
Write-Host "2. npx hardhat node (in a new terminal)"
Write-Host "3. npx hardhat run scripts/deploy_all.js --network localhost"
Write-Host "4. npx hardhat run scripts/register_medical_staff.js --network localhost"
