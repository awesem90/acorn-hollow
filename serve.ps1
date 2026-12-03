# Tiny static web server for local development (no Node/Python needed, no admin rights).
# Usage:
#   powershell -ExecutionPolicy Bypass -File serve.ps1            # this PC only: http://localhost:8080
#   powershell -ExecutionPolicy Bypass -File serve.ps1 -Lan       # also phones/tablets on your Wi-Fi
#   powershell -ExecutionPolicy Bypass -File serve.ps1 -Port 8137
# With -Lan, Windows may ask once whether PowerShell may use the network: allow "Private networks".
param([int]$Port = 8080, [switch]$Lan)

$root = [IO.Path]::GetFullPath((Split-Path -Parent $MyInvocation.MyCommand.Path))
$types = @{ '.html' = 'text/html; charset=utf-8'; '.js' = 'application/javascript; charset=utf-8'; '.css' = 'text/css';
            '.png' = 'image/png'; '.json' = 'application/json'; '.svg' = 'image/svg+xml'; '.wav' = 'audio/wav';
            '.ogg' = 'audio/ogg'; '.ico' = 'image/x-icon' }

# A raw TCP listener instead of HttpListener: listening on the network needs no admin rights this way.
$bind = if ($Lan) { [Net.IPAddress]::Any } else { [Net.IPAddress]::Loopback }
$listener = [Net.Sockets.TcpListener]::new($bind, $Port)
$listener.Start()

Write-Host "Acorn Hollow running (Ctrl+C to stop):"
Write-Host "  this PC:  http://localhost:$Port/"
if ($Lan) {
    $ips = [Net.NetworkInformation.NetworkInterface]::GetAllNetworkInterfaces() |
        Where-Object { $_.OperationalStatus -eq 'Up' -and $_.NetworkInterfaceType -ne 'Loopback' } |
        ForEach-Object { $_.GetIPProperties().UnicastAddresses } |
        Where-Object { $_.Address.AddressFamily -eq 'InterNetwork' -and -not $_.Address.ToString().StartsWith('169.254.') } |
        ForEach-Object { $_.Address.ToString() }
    foreach ($ip in $ips) { Write-Host "  phone:    http://${ip}:$Port/   (same Wi-Fi)" }
}

function Send($stream, [int]$code, [string]$status, [string]$type, [byte[]]$body) {
    $head = "HTTP/1.1 $code $status`r`nContent-Type: $type`r`nContent-Length: $($body.Length)`r`n" +
            "Cache-Control: no-store`r`nConnection: close`r`n`r`n"
    $h = [Text.Encoding]::ASCII.GetBytes($head)
    $stream.Write($h, 0, $h.Length)
    if ($body.Length) { $stream.Write($body, 0, $body.Length) }
}

try {
    while ($true) {
        $client = $listener.AcceptTcpClient()
        try {
            $client.ReceiveTimeout = 3000
            $stream = $client.GetStream()
            $reader = [IO.StreamReader]::new($stream, [Text.Encoding]::ASCII, $false, 4096, $true)
            $line = $reader.ReadLine()
            while ($true) { $h = $reader.ReadLine(); if ([string]::IsNullOrEmpty($h)) { break } } # skip headers
            $parts = if ($line) { $line.Split(' ') } else { @() }
            if ($parts.Count -lt 2 -or $parts[0] -ne 'GET') {
                Send $stream 405 'Method Not Allowed' 'text/plain' ([byte[]]@())
                continue
            }
            $rel = [Uri]::UnescapeDataString($parts[1].Split('?')[0].TrimStart('/'))
            if (-not $rel) { $rel = 'index.html' }
            $full = [IO.Path]::GetFullPath((Join-Path $root $rel))
            if ($full.StartsWith($root) -and (Test-Path $full -PathType Leaf)) {
                $ext = [IO.Path]::GetExtension($full).ToLower()
                $type = if ($types.ContainsKey($ext)) { $types[$ext] } else { 'application/octet-stream' }
                Send $stream 200 'OK' $type ([IO.File]::ReadAllBytes($full))
            } else {
                Send $stream 404 'Not Found' 'text/plain' ([byte[]]@())
            }
        } catch {
            # a phone that hangs up early is fine; keep serving
        } finally {
            $client.Close()
        }
    }
} finally {
    $listener.Stop()
}
