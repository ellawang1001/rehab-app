# =============================================================
# GymLog / 训练记录 - App 图标生成脚本（V8.2: 深蹲过头举重 / 定版）
# =============================================================
# 输出 1024x1024 PNG
#
# 设计:
#   - 背景: 深海军蓝 → 近黑 对角渐变 (#234490 → #0A1426)
#   - 主体: 白色力量举剪影 - 深蹲位 + 双臂上举
#   - 道具: 真实奥运杠铃
#       中段杠 + 金色椭圆片 + 银色"穿杠口"在每片正中 + 同厚度银色外套筒
#   - 站姿: 双膝外撇 / 双脚内回 / 地面淡阴影
#
# V8.2 vs V8.1:
#   - 每片中心加银色 slit 明确"杠从此穿过"
#   - 高光缩小并居中（避免左上角偏移视觉重心）
#   - 套筒厚度从 38 改为 30，与 bar 一致
# =============================================================

# ===== EXECUTABLE =====
Add-Type -AssemblyName System.Drawing
$size = 1024
$outFile = Join-Path $PSScriptRoot "app-icon-1024.png"

$bmp = New-Object System.Drawing.Bitmap($size, $size, [System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias

# 背景
$rect = New-Object System.Drawing.Rectangle(0, 0, $size, $size)
$gradBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
    $rect,
    [System.Drawing.ColorTranslator]::FromHtml("#234490"),
    [System.Drawing.ColorTranslator]::FromHtml("#0A1426"),
    [System.Drawing.Drawing2D.LinearGradientMode]::ForwardDiagonal
)
$g.FillRectangle($gradBrush, $rect)

# 颜色
$white = [System.Drawing.Color]::White
$gold = [System.Drawing.ColorTranslator]::FromHtml("#F5C754")
$goldDark = [System.Drawing.ColorTranslator]::FromHtml("#B8860B")
$goldShine = [System.Drawing.ColorTranslator]::FromHtml("#FFE285")
$silver = [System.Drawing.ColorTranslator]::FromHtml("#D0D0D0")
$whiteBrush = New-Object System.Drawing.SolidBrush($white)
$goldBrush = New-Object System.Drawing.SolidBrush($gold)
$goldDarkBrush = New-Object System.Drawing.SolidBrush($goldDark)
$goldShineBrush = New-Object System.Drawing.SolidBrush($goldShine)
$silverBrush = New-Object System.Drawing.SolidBrush($silver)

# Pens
$legPen = New-Object System.Drawing.Pen($white, 90); $legPen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round; $legPen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round; $legPen.LineJoin = [System.Drawing.Drawing2D.LineJoin]::Round
$armPen = New-Object System.Drawing.Pen($white, 78); $armPen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round; $armPen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
$barPen = New-Object System.Drawing.Pen($white, 30); $barPen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round; $barPen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
$sleevePen = New-Object System.Drawing.Pen($silver, 30); $sleevePen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round; $sleevePen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round

# 1. 杠铃中段（在 plate 之间）
$g.DrawLine($barPen, 270, 220, 754, 220)

# 2. 杠铃片
$g.FillEllipse($goldDarkBrush, 130, 80, 140, 280)
$g.FillEllipse($goldBrush, 150, 105, 100, 230)
$g.FillEllipse($goldShineBrush, 178, 130, 24, 50)
$g.FillEllipse($goldDarkBrush, 754, 80, 140, 280)
$g.FillEllipse($goldBrush, 774, 105, 100, 230)
$g.FillEllipse($goldShineBrush, 822, 130, 24, 50)

# 3. 铃片正中"穿杠口"（银色横向 slit，强化"杠真的从中心穿过"）
$g.FillEllipse($silverBrush, 184, 213, 32, 14)
$g.FillEllipse($silverBrush, 808, 213, 32, 14)

# 4. 杠铃外侧短套筒（同厚度 30）
$g.DrawLine($sleevePen, 130, 220, 95, 220)
$g.DrawLine($sleevePen, 894, 220, 929, 220)

# 5. 双臂
$g.DrawLine($armPen, 400, 230, 442, 380)
$g.DrawLine($armPen, 624, 230, 582, 380)

# 6. 头部
$g.FillEllipse($whiteBrush, 462, 290, 100, 100)

# 7. 躯干（V-taper）
$torsoPoints = @(
    (New-Object System.Drawing.Point(420, 380)),
    (New-Object System.Drawing.Point(604, 380)),
    (New-Object System.Drawing.Point(580, 600)),
    (New-Object System.Drawing.Point(444, 600))
)
$g.FillPolygon($whiteBrush, $torsoPoints)

# 8. 双腿（深蹲）
$g.DrawLine($legPen, 460, 600, 360, 740)
$g.DrawLine($legPen, 360, 740, 420, 900)
$g.DrawLine($legPen, 564, 600, 664, 740)
$g.DrawLine($legPen, 664, 740, 604, 900)

# 9. 地面阴影
$shadowBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(80, 0, 0, 0))
$g.FillEllipse($shadowBrush, 320, 920, 384, 32)

$bmp.Save($outFile, [System.Drawing.Imaging.ImageFormat]::Png)
$g.Dispose(); $bmp.Dispose()

Write-Output "Generated: $outFile"

$iosTarget = Join-Path $PSScriptRoot "..\..\ios\App\App\Assets.xcassets\AppIcon.appiconset\AppIcon-512@2x.png"
$iosTarget = [System.IO.Path]::GetFullPath($iosTarget)
Copy-Item -Path $outFile -Destination $iosTarget -Force
Write-Output "Copied to iOS: $iosTarget"
# ===== END EXECUTABLE =====
