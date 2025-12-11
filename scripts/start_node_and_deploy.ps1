Start-Process -FilePath "cmd.exe" -ArgumentList "/c npx hardhat node" -WindowStyle Minimized
for ($i=0; $i -lt 60; $i++) {
  $r = Test-NetConnection -ComputerName 127.0.0.1 -Port 8545 -WarningAction SilentlyContinue
  if ($r.TcpTestSucceeded) { Write-Output "RPC ready"; break }
  Start-Sleep -s 1
}
if (-not $r.TcpTestSucceeded) { Write-Error "RPC not ready"; exit 2 }

npx hardhat run scripts/deploy_all.js --network localhost
