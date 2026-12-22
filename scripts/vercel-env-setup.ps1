# vercel-env-setup.ps1
# Run this after `vercel login` and `vercel link` to configure JWT_SECRET
# across all three Vercel environments in one shot.
# Never commit this file — it reads the secret from .jwt_secret_temp.

$secretFile = ".jwt_secret_temp"
if (-not (Test-Path $secretFile)) {
    Write-Host "ERROR: .jwt_secret_temp not found. Generate it with:"
    Write-Host '  node -e "require(''fs'').writeFileSync(''.jwt_secret_temp'', require(''crypto'').randomBytes(64).toString(''hex''))"'
    exit 1
}

$secret = Get-Content $secretFile -Raw
if ($secret.Length -lt 32) {
    Write-Host "ERROR: Secret is too short. Regenerate it."
    exit 1
}

Write-Host "Setting JWT_SECRET for all three Vercel environments..."
Write-Host "(Secret value is not displayed)"

# Set for Production
$secret | vercel env add JWT_SECRET production
# Set for Preview
$secret | vercel env add JWT_SECRET preview
# Set for Development
$secret | vercel env add JWT_SECRET development

Write-Host ""
Write-Host "Done. Verify with: vercel env ls"
Write-Host "Then deploy with:  vercel --prod"
Write-Host ""
Write-Host "IMPORTANT: Delete .jwt_secret_temp after setup:"
Write-Host "  Remove-Item .jwt_secret_temp"
