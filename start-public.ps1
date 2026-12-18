# Jalankan Monte Carlo Saham (Frontend + Backend) di port khusus 8080 + Link Publik Cloudflare Tunnel
$ErrorActionPreference = "Stop"
$backendDir = Join-Path $PSScriptRoot "backend"
$port = 8080

Write-Host "Menyalakan server Monte Carlo Saham (port $port)..." -ForegroundColor Cyan
$server = Start-Process -FilePath "python" `
    -ArgumentList "-m", "uvicorn", "main:app", "--host", "127.0.0.1", "--port", "$port", "--reload" `
    -WorkingDirectory $backendDir `
    -PassThru

try {
    Start-Sleep -Seconds 3
    Write-Host "Membuka link publik HTTPS via Cloudflare Tunnel (tekan Ctrl+C untuk berhenti)..." -ForegroundColor Green
    cloudflared tunnel --url "http://127.0.0.1:$port"
} finally {
    if ($server -and -not $server.HasExited) {
        Stop-Process -Id $server.Id -Force -ErrorAction SilentlyContinue
    }
}
