# Turns a big AI/hand-drawn sprite sheet (transparent PNG) into a clean, game-sized
# pixel-art sheet + metadata.
#
#   powershell -ExecutionPolicy Bypass -File tools\slice-sprites.ps1 -Source <sheet.png> [-Factor 7]
#
# Output: assets\chipmunk.png (for viewing/editing) and assets\chipmunk.js (same image as
# a data URL + frame info, so the game also works when index.html is opened directly).
param(
    [Parameter(Mandatory = $true)][string]$Source,
    [double]$Factor = 7,          # source pixels per game pixel
    [string]$Name = 'chipmunk',
    [int]$AlphaMin = 160
)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
Add-Type -ReferencedAssemblies System.Drawing -Path (Join-Path $PSScriptRoot 'SpriteSlicer.cs')
[SpriteSlicer]::Load((Resolve-Path $Source))

# Layout of the source sheet: rows top to bottom, animations left to right.
$layout = @(
    @(@{ name = 'idle'; count = 4 }, @{ name = 'run'; count = 4 }),
    @(@{ name = 'jump'; count = 4 }, @{ name = 'hurt'; count = 2 }),
    @(@{ name = 'die'; count = 4 }, @{ name = 'other'; count = 2 })
)

$comps = [SpriteSlicer]::Components($AlphaMin, 250)
$big = @($comps | Where-Object { $_.Area -ge 5000 })
$small = @($comps | Where-Object { $_.Area -lt 5000 })

# Group sprites into rows by vertical centre.
$rows = @()
foreach ($c in ($big | Sort-Object { ($_.Y0 + $_.Y1) / 2 })) {
    $cy = ($c.Y0 + $c.Y1) / 2
    $row = $rows | Where-Object { [math]::Abs($_.cy - $cy) -lt 150 } | Select-Object -First 1
    if ($row) { $row.items += $c } else { $rows += [pscustomobject]@{ cy = $cy; items = @($c) } }
}
if ($rows.Count -ne $layout.Count) { throw "Expected $($layout.Count) rows of sprites, found $($rows.Count)" }

# Small effect bits (stars, '!') join the nearest sprite.
$frames = @()
for ($r = 0; $r -lt $rows.Count; $r++) {
    $items = @($rows[$r].items | Sort-Object X0)
    $expected = 0; foreach ($a in $layout[$r]) { $expected += $a['count'] }
    if ($items.Count -ne $expected) { throw "Row $r has $($items.Count) sprites, expected $expected" }
    $i = 0
    foreach ($anim in $layout[$r]) {
        $group = $items[$i..($i + $anim['count'] - 1)]
        $i += $anim['count']
        $ground = ($group | Measure-Object -Property Y1 -Maximum).Maximum
        $k = 0
        foreach ($c in $group) {
            $box = [pscustomobject]@{ X0 = $c.X0; Y0 = $c.Y0; X1 = $c.X1; Y1 = $c.Y1; ids = @($c.Id) }
            foreach ($s in $small) {
                $scx = ($s.X0 + $s.X1) / 2; $scy = ($s.Y0 + $s.Y1) / 2
                $nearest = $big | Sort-Object { [math]::Pow(($_.X0 + $_.X1) / 2 - $scx, 2) + [math]::Pow(($_.Y0 + $_.Y1) / 2 - $scy, 2) } | Select-Object -First 1
                if ($nearest.Id -ne $c.Id) { continue }
                $dx = [math]::Max(0, [math]::Max($c.X0 - $s.X1, $s.X0 - $c.X1))
                $dy = [math]::Max(0, [math]::Max($c.Y0 - $s.Y1, $s.Y0 - $c.Y1))
                if ($dx -lt 70 -and $dy -lt 70) {
                    $box.X0 = [math]::Min($box.X0, $s.X0); $box.Y0 = [math]::Min($box.Y0, $s.Y0)
                    $box.X1 = [math]::Max($box.X1, $s.X1)
                    $box.ids += $s.Id
                }
            }
            $onGround = $c.Y1 -ge $ground - 6
            $ax = if ($onGround) { [SpriteSlicer]::FeetX($c, 25, $AlphaMin) } else { ($c.X0 + $c.X1) / 2 }
            $frames += [pscustomobject]@{ anim = $anim.name; index = $k; ax = $ax; ground = $ground; box = $box }
            $k++
        }
    }
}

# Uniform cell size so every frame shares the same anchor (feet at bottom-centre).
$left = ($frames | ForEach-Object { $_.ax - $_.box.X0 } | Measure-Object -Maximum).Maximum
$right = ($frames | ForEach-Object { $_.box.X1 - $_.ax } | Measure-Object -Maximum).Maximum
$up = ($frames | ForEach-Object { $_.ground - $_.box.Y0 } | Measure-Object -Maximum).Maximum
$half = [math]::Ceiling([math]::Max($left, $right) / $Factor) + 1
$cellW = $half * 2
$cellH = [math]::Ceiling($up / $Factor) + 3
$footY = $cellH - 2

$cols = 4
$sheetRows = [math]::Ceiling($frames.Count / $cols)
$sheetW = $cellW * $cols; $sheetH = $cellH * $sheetRows
$sheet = New-Object int[] ($sheetW * $sheetH)
$meta = [ordered]@{ cellW = $cellW; cellH = $cellH; footX = $half; footY = $footY; anims = [ordered]@{} }

for ($n = 0; $n -lt $frames.Count; $n++) {
    $f = $frames[$n]
    $sx = [int][math]::Round($f.ax - $half * $Factor)
    $sy = [int][math]::Round($f.ground + 1 - ($footY + 1) * $Factor)
    $cell = [SpriteSlicer]::Downsample($sx, $sy, $cellW, $cellH, $Factor, $AlphaMin, [int[]]$f.box.ids)
    $ox = ($n % $cols) * $cellW; $oy = [math]::Floor($n / $cols) * $cellH
    for ($y = 0; $y -lt $cellH; $y++) { [Array]::Copy($cell, $y * $cellW, $sheet, ($oy + $y) * $sheetW + $ox, $cellW) }
    if (-not $meta.anims.Contains($f.anim)) { $meta.anims[$f.anim] = @() }
    $meta.anims[$f.anim] += , @($ox, $oy)
}

$assets = Join-Path $root 'assets'
New-Item -ItemType Directory -Force $assets | Out-Null
$png = Join-Path $assets "$Name.png"
[SpriteSlicer]::Save($sheet, $sheetW, $sheetH, $png)
$b64 = [Convert]::ToBase64String([IO.File]::ReadAllBytes($png))
$json = $meta | ConvertTo-Json -Depth 6 -Compress
$js = "// Generated by tools/slice-sprites.ps1 - do not edit by hand.`nG.SHEETS = G.SHEETS || {};`nG.SHEETS['$Name'] = { src: 'data:image/png;base64,$b64', meta: $json };`n"
[IO.File]::WriteAllText((Join-Path $assets "$Name.js"), $js)
"Wrote $png ($sheetW x $sheetH, cell $cellW x $cellH, $($frames.Count) frames)"
