$ErrorActionPreference = 'Stop'

$nodeBin = "C:\Program Files\nodejs"
if ((Test-Path "$nodeBin\node.exe") -and ($env:PATH -notlike "*$nodeBin*")) {
  $env:PATH = "$nodeBin;$env:PATH"
}

$caPath = "$env:TEMP\win-root-cas.pem"
if (Test-Path $caPath) {
  $env:NODE_EXTRA_CA_CERTS = $caPath
}

# Prefer Wrangler OAuth session (full D1 + Pages access); only fall back to local .env if needed
Remove-Item Env:CLOUDFLARE_API_TOKEN -ErrorAction SilentlyContinue

Write-Host "=== Verifying Wrangler auth ===" -ForegroundColor Cyan
npx.cmd wrangler whoami
if ($LASTEXITCODE -ne 0) {
  foreach ($dir in @($PSScriptRoot, (Join-Path (Split-Path $PSScriptRoot -Parent) "religion-timeline"))) {
    foreach ($name in @(".env", ".env.local")) {
      $envFile = Join-Path $dir $name
      if (Test-Path $envFile) {
        Get-Content $envFile | ForEach-Object {
          $line = $_.Trim()
          if (-not $line -or $line.StartsWith('#')) { return }
          $idx = $line.IndexOf('=')
          if ($idx -gt 0) {
            $key = $line.Substring(0, $idx).Trim()
            $val = $line.Substring($idx + 1).Trim().Trim('"').Trim("'")
            if ($key -and $val -and -not [Environment]::GetEnvironmentVariable($key, 'Process')) {
              [Environment]::SetEnvironmentVariable($key, $val, 'Process')
            }
          }
        }
      }
    }
  }
  npx.cmd wrangler whoami
  if ($LASTEXITCODE -ne 0) {
    throw "Wrangler is not authenticated. Run 'npx wrangler login' first."
  }
}

Write-Host "=== Type-checking & building PLATECLOCK ===" -ForegroundColor Cyan
npm.cmd run build
if ($LASTEXITCODE -ne 0) {
  throw "Build failed."
}

Write-Host "=== Deploying dist -> plateclock on Cloudflare Pages ===" -ForegroundColor Cyan
npx.cmd wrangler pages deploy dist --project-name=plateclock --branch=main --commit-dirty=true
if ($LASTEXITCODE -ne 0) {
  throw "Wrangler Pages deploy failed."
}

Write-Host "=== PLATECLOCK deployed cleanly! ===" -ForegroundColor Green
