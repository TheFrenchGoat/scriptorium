# Scriptorium - publication de la version Tauri en brouillon sur GitHub
# Publication : powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\publier-tauri.ps1
# Essai local : ajouter -Essai (cle temporaire, rien n est envoye).
# Produit latest.yml (pour les versions 1.6.x) et latest.json (pour la 1.7 et la suite).
param([switch]$Essai)

$ErrorActionPreference = "Stop"
$ProgressPreference = "SilentlyContinue"
$script:rapport = New-Object System.Collections.Generic.List[string]
$script:jetonPose = $false
$code = 0
$depart = (Get-Location).Path
$temp = Join-Path $env:TEMP ("scriptorium-publier-" + [Guid]::NewGuid().ToString("N"))
$proprio = "TheFrenchGoat"
$depot = "scriptorium"
$utf8 = New-Object System.Text.UTF8Encoding($false)

function Rap([string]$t) {
  $script:rapport.Add($t)
  Write-Host $t
}

function Lancer([string]$exe, [string[]]$liste) {
  $avant = $ErrorActionPreference
  $ErrorActionPreference = "Continue"
  $lignes = @(& $exe @liste 2>&1 | ForEach-Object { [string]$_ })
  $c = $LASTEXITCODE
  $ErrorActionPreference = $avant
  if ($c -ne 0) {
    $lignes | Select-Object -Last 40 | ForEach-Object { Rap ("  " + $_) }
    throw ("Echec (code " + $c + ") : " + $exe + " " + ($liste -join " "))
  }
  return ,$lignes
}

function Secret([string]$invite) {
  $s = Read-Host $invite -AsSecureString
  $b = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($s)
  try { return [Runtime.InteropServices.Marshal]::PtrToStringBSTR($b) }
  finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($b) }
}

# Identifiant de la cle contenu dans une cle publique ou une signature.
function IdCle([string]$b64) {
  $texte = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($b64.Trim()))
  $ligne = $texte.Split([char]10)[1].Trim()
  return [BitConverter]::ToString([Convert]::FromBase64String($ligne), 2, 8)
}

function Signer([string]$cle, [string]$version, [string]$fichier) {
  Lancer "node" @("node_modules/@tauri-apps/cli/tauri.js", "signer", "sign", "-f", $cle, "--app-version", $version, $fichier) | Out-Null
  return [IO.File]::ReadAllText($fichier + ".sig").Trim()
}

function Motif([string]$texte, [string]$motif, [string]$nom) {
  $m = [regex]::Match($texte, $motif)
  if (-not $m.Success) { throw ("Version introuvable : " + $nom) }
  return $m.Groups[1].Value
}

try {
  Set-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)
  [Environment]::CurrentDirectory = (Get-Location).Path
  Rap "PUBLICATION SCRIPTORIUM (version Tauri)"
  if ($Essai) { Rap "Mode essai : rien ne sera envoye." }

  # 1. Meme numero de version partout
  $version = (Get-Content -LiteralPath "package.json" -Raw -Encoding UTF8 | ConvertFrom-Json).version
  $lock = [IO.File]::ReadAllLines((Resolve-Path "package-lock.json").Path)
  $conf = Get-Content -LiteralPath "src-tauri/tauri.conf.json" -Raw -Encoding UTF8 | ConvertFrom-Json
  $cargo = [IO.File]::ReadAllText((Resolve-Path "src-tauri/Cargo.toml").Path)
  $notes = [IO.File]::ReadAllText((Resolve-Path "src/renderer/lib/whats-new.ts").Path)
  $trouvees = @(
    (Motif $lock[2] "([0-9]+\.[0-9]+\.[0-9]+)" "package-lock.json ligne 3"),
    (Motif $lock[8] "([0-9]+\.[0-9]+\.[0-9]+)" "package-lock.json ligne 9"),
    ([string]$conf.version),
    (Motif $cargo "(?m)^version\s*=\s*.([0-9]+\.[0-9]+\.[0-9]+)" "Cargo.toml"),
    (Motif $notes "(?m)^\s*version:\s*[^0-9]([0-9]+\.[0-9]+\.[0-9]+)" "whats-new.ts")
  )
  foreach ($v in $trouvees) {
    if ($v -ne $version) { throw ("Versions differentes : " + $version + " et " + $v) }
  }
  $tag = "v" + $version
  $adresse = "https://github.com/" + $proprio + "/" + $depot + "/releases/latest/download/latest.json"
  if (@($conf.plugins.updater.endpoints)[0] -ne $adresse) { throw "Adresse de mise a jour inattendue dans tauri.conf.json" }
  Rap ("Version : " + $version)

  Remove-Item Env:TAURI_SIGNING_PRIVATE_KEY -ErrorAction SilentlyContinue
  Remove-Item Env:TAURI_SIGNING_PRIVATE_KEY_PATH -ErrorAction SilentlyContinue
  New-Item -ItemType Directory -Force $temp | Out-Null

  # 2. Cle de signature
  if ($Essai) {
    $cle = Join-Path $temp "essai.key"
    Lancer "node" @("node_modules/@tauri-apps/cli/tauri.js", "signer", "generate", "--ci", "-p", "essai", "-w", $cle) | Out-Null
    $env:TAURI_SIGNING_PRIVATE_KEY_PASSWORD = "essai"
    $publique = [IO.File]::ReadAllText($cle + ".pub")
  } else {
    $branche = (Lancer "git" @("rev-parse", "--abbrev-ref", "HEAD"))[0]
    if ($branche -ne "main") { throw ("Branche " + $branche + " : il faut etre sur main") }
    if (@(Lancer "git" @("status", "--porcelain")).Count -gt 0) { throw "Des modifications ne sont pas enregistrees" }
    Lancer "git" @("fetch", "-q", "origin") | Out-Null
    if ([int](Lancer "git" @("rev-list", "--count", "HEAD..origin/main"))[0] -ne 0) { throw "Ce PC est en retard sur GitHub" }
    if (@(Lancer "git" @("tag", "-l", $tag)).Count -gt 0) { throw ("Le tag " + $tag + " existe deja") }
    if (@(Lancer "git" @("ls-remote", "--tags", "origin", ("refs/tags/" + $tag))).Count -gt 0) { throw ("Le tag " + $tag + " existe deja sur GitHub") }
    $cle = Join-Path $env:USERPROFILE ".tauri\scriptorium.key"
    if (-not (Test-Path -LiteralPath $cle)) { throw ("Cle privee absente : " + $cle) }
    $publique = [string]$conf.plugins.updater.pubkey
    $env:TAURI_SIGNING_PRIVATE_KEY_PASSWORD = Secret "Mot de passe de la cle (saisie masquee)"
    if (-not $env:TAURI_SIGNING_PRIVATE_KEY_PASSWORD) { throw "Mot de passe vide" }
  }
  # Verifie le mot de passe et la cle avant la longue fabrication.
  $preuve = Join-Path $temp "preuve.txt"
  [IO.File]::WriteAllText($preuve, "preuve", $utf8)
  if ((IdCle (Signer $cle $version $preuve)) -ne (IdCle $publique)) { throw "Cette cle ne correspond pas a la cle publique du logiciel" }
  Rap "Cle de signature verifiee."

  # 3. Fabrication
  Rap "Fabrication (plusieurs minutes)..."
  $debut = (Get-Date).AddSeconds(-5)
  Lancer "npm.cmd" @("run", "build") | Out-Null
  Lancer "node" @("node_modules/@tauri-apps/cli/tauri.js", "build") | Out-Null
  $source = "src-tauri/target/release/bundle/nsis/" + $conf.productName + "_" + $version + "_x64-setup.exe"
  if (-not (Test-Path -LiteralPath $source)) { throw ("Installateur absent : " + $source) }
  if ((Get-Item -LiteralPath $source).LastWriteTime -lt $debut) { throw "Installateur ancien, non refait" }

  # 4. Fichiers a publier
  $nomDossier = "release\tauri-" + $version
  if ($Essai) { $nomDossier = "release\essai-tauri" }
  $sortie = Join-Path (Get-Location).Path $nomDossier
  if (Test-Path -LiteralPath $sortie) { Remove-Item -LiteralPath $sortie -Recurse -Force }
  New-Item -ItemType Directory -Force $sortie | Out-Null
  $nom = "Scriptorium-Setup-" + $version + ".exe"
  $exe = Join-Path $sortie $nom
  Copy-Item -LiteralPath $source -Destination $exe
  $signature = Signer $cle $version $exe
  if ((IdCle $signature) -ne (IdCle $publique)) { throw "Signature faite avec une autre cle" }
  $taille = (Get-Item -LiteralPath $exe).Length
  $sha = [Security.Cryptography.SHA512]::Create()
  $flux = [IO.File]::OpenRead($exe)
  try { $empreinte = [Convert]::ToBase64String($sha.ComputeHash($flux)) }
  finally { $flux.Dispose(); $sha.Dispose() }
  $date = (Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ", [Globalization.CultureInfo]::InvariantCulture)
  $yml = @(
    ("version: " + $version),
    "files:",
    ("  - url: " + $nom),
    ("    sha512: " + $empreinte),
    ("    size: " + $taille),
    ("path: " + $nom),
    ("sha512: " + $empreinte),
    ("releaseDate: " + [char]39 + $date + [char]39)
  )
  [IO.File]::WriteAllText((Join-Path $sortie "latest.yml"), (($yml -join [string][char]10) + [char]10), $utf8)
  $lien = "https://github.com/" + $proprio + "/" + $depot + "/releases/download/" + $tag + "/" + $nom
  $manifeste = [ordered]@{
    version = $version
    pub_date = $date
    platforms = @{ "windows-x86_64" = @{ signature = $signature; url = $lien } }
  }
  [IO.File]::WriteAllText((Join-Path $sortie "latest.json"), ($manifeste | ConvertTo-Json -Depth 5), $utf8)
  Rap ("Fichiers prets dans " + $nomDossier + " (installateur de " + $taille + " octets)")

  if ($Essai) {
    Rap "ESSAI REUSSI : rien n a ete envoye."
  } else {
    # 5. Jeton, confirmation, brouillon
    if (-not $env:GH_TOKEN) {
      $env:GH_TOKEN = (Secret "Jeton GitHub (saisie masquee)").Trim()
      $script:jetonPose = $true
    }
    if (-not $env:GH_TOKEN) { throw "Jeton vide" }
    [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
    $entetes = @{ "Authorization" = ("Bearer " + $env:GH_TOKEN); "X-GitHub-Api-Version" = "2022-11-28"; "Accept" = "application/vnd.github+json" }
    $api = "https://api.github.com/repos/" + $proprio + "/" + $depot
    $info = Invoke-RestMethod -Uri $api -Headers $entetes -UserAgent "scriptorium-publier"
    if (-not $info.permissions.push) { throw "Le jeton n a pas le droit d ecriture" }
    $liste = Invoke-RestMethod -Uri ($api + "/releases?per_page=100") -Headers $entetes -UserAgent "scriptorium-publier"
    if (@($liste | ForEach-Object { $_ } | Where-Object { $_.tag_name -eq $tag }).Count -gt 0) { throw ("Une release ou un brouillon " + $tag + " existe deja") }
    $oui = Read-Host ("Envoyer sur GitHub et creer le brouillon " + $tag + " ? Taper OUI")
    if ($oui -cne "OUI") { throw "Annule : rien n a ete envoye" }
    Lancer "git" @("push", "origin", "main") | Out-Null
    $commit = (Lancer "git" @("rev-parse", "HEAD"))[0].Trim()
    $corps = @{ tag_name = $tag; target_commitish = $commit; name = $version; body = ("Scriptorium " + $version); draft = $true } | ConvertTo-Json
    $release = Invoke-RestMethod -Method Post -Uri ($api + "/releases") -Headers $entetes -Body ([Text.Encoding]::UTF8.GetBytes($corps)) -ContentType "application/json" -UserAgent "scriptorium-publier"
    foreach ($f in @($nom, "latest.yml", "latest.json")) {
      Rap ("Envoi : " + $f)
      $cible = "https://uploads.github.com/repos/" + $proprio + "/" + $depot + "/releases/" + $release.id + "/assets?name=" + $f
      $chemin = Join-Path $sortie $f
      $recu = Invoke-RestMethod -Method Post -Uri $cible -Headers $entetes -InFile $chemin -ContentType "application/octet-stream" -UserAgent "scriptorium-publier"
      if (($recu.name -ne $f) -or ($recu.size -ne (Get-Item -LiteralPath $chemin).Length)) { throw ("Envoi incorrect : " + $f) }
    }
    Rap ("BROUILLON " + $tag + " CREE : verifiez les 3 fichiers puis cliquez sur Publish release.")
    Rap "Ensuite : git fetch --tags"
  }
} catch {
  Rap ("ERREUR : " + $_.Exception.Message + " (ligne " + $_.InvocationInfo.ScriptLineNumber + ")")
  $code = 1
} finally {
  Remove-Item Env:TAURI_SIGNING_PRIVATE_KEY_PASSWORD -ErrorAction SilentlyContinue
  if ($script:jetonPose) { Remove-Item Env:GH_TOKEN -ErrorAction SilentlyContinue }
  if (Test-Path -LiteralPath $temp) { Remove-Item -LiteralPath $temp -Recurse -Force }
  Set-Location -LiteralPath $depart
  if (-not $Essai) { Set-Clipboard -Value ($script:rapport -join [Environment]::NewLine) }
}
exit $code
