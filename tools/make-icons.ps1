# make-icons.ps1: draws the home-screen icons (a number bond: 10 split into 4 and 6).
# Run once on Windows when the icon design changes; the PNGs are committed, so
# the build never needs this. Everything sits inside the central 80% so the
# same 512 px file works as a "maskable" Android icon.
#   powershell -ExecutionPolicy Bypass -File tools/make-icons.ps1
Add-Type -AssemblyName System.Drawing
$out = Join-Path $PSScriptRoot '..\public'

function Draw-Icon([int]$size, [string]$path) {
  $bmp = New-Object System.Drawing.Bitmap $size, $size
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = 'AntiAlias'
  $g.TextRenderingHint = 'AntiAliasGridFit'
  $s = $size / 512.0

  $g.Clear([System.Drawing.Color]::FromArgb(59, 110, 245))

  $line = New-Object System.Drawing.Pen ([System.Drawing.Color]::White), (14 * $s)
  $g.DrawLine($line, 256 * $s, 200 * $s, 170 * $s, 330 * $s)
  $g.DrawLine($line, 256 * $s, 200 * $s, 342 * $s, 330 * $s)

  $white = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::White)
  $orange = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 138, 61))
  $ink = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(30, 42, 58))

  $g.FillEllipse($orange, 186 * $s, 120 * $s, 140 * $s, 140 * $s)
  $g.FillEllipse($white, 110 * $s, 280 * $s, 120 * $s, 120 * $s)
  $g.FillEllipse($white, 282 * $s, 280 * $s, 120 * $s, 120 * $s)

  $fmt = New-Object System.Drawing.StringFormat
  $fmt.Alignment = 'Center'
  $fmt.LineAlignment = 'Center'
  $big = New-Object System.Drawing.Font 'Segoe UI', (64 * $s), ([System.Drawing.FontStyle]::Bold), ([System.Drawing.GraphicsUnit]::Pixel)
  $small = New-Object System.Drawing.Font 'Segoe UI', (60 * $s), ([System.Drawing.FontStyle]::Bold), ([System.Drawing.GraphicsUnit]::Pixel)
  $g.DrawString('10', $big, $white, (New-Object System.Drawing.RectangleF (186 * $s), (122 * $s), (140 * $s), (140 * $s)), $fmt)
  $g.DrawString('4', $small, $ink, (New-Object System.Drawing.RectangleF (110 * $s), (282 * $s), (120 * $s), (120 * $s)), $fmt)
  $g.DrawString('6', $small, $ink, (New-Object System.Drawing.RectangleF (282 * $s), (282 * $s), (120 * $s), (120 * $s)), $fmt)

  $bmp.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
  $g.Dispose(); $bmp.Dispose()
}

Draw-Icon 192 (Join-Path $out 'icon-192.png')
Draw-Icon 512 (Join-Path $out 'icon-512.png')
Write-Output 'Icons written to public/'
