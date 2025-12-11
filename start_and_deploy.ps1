$ErrorActionPreference = "Stop"

# Kill any existing node processes
Get-Process -Name node -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
Start-Sleep -Seconds 1

# Start new node
$nodePath = "c:\Users\abidi\OneDrive\Bureau\senior\blockchain\proj\part 2\implementation\smart-city-healthcare"
cd $nodePath

# Start node in background
$nodeProcess = Start-Process npx -ArgumentList "hardhat","node" -PassThru -NoNewWindow
Write-Host "Node process started with PID: $($nodeProcess.Id)"
Start-Sleep -Seconds 5

# Deploy contracts
Write-Host "Deploying contracts..."
& npx hardhat run scripts/deploy_all.js --network localhost

Write-Host "Deployment complete!"
