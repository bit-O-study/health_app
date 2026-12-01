# Server only. Registers the daily purge of accounts withdrawn more than 30 days ago.
# Run after the app with /api/cron/purge-withdrawn is deployed. Safe to repeat.
$ErrorActionPreference = 'Stop'
$source = 'C:\services\Bit-O\cron\workout-inactivity.ps1'
$target = 'C:\services\Bit-O\cron\purge-withdrawn.ps1'
(Get-Content -LiteralPath $source -Raw).Replace('workout-inactivity', 'purge-withdrawn') |
  Set-Content -LiteralPath $target -Encoding utf8
$template = Get-ScheduledTask -TaskName 'BitO-Cron-workout-inactivity'
$action = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument "-NoProfile -NonInteractive -ExecutionPolicy Bypass -File $target"
$trigger = New-ScheduledTaskTrigger -Daily -At '12:00'
Register-ScheduledTask -TaskName 'BitO-Cron-purge-withdrawn' -Action $action -Trigger $trigger -Principal $template.Principal -Force | Out-Null
Write-Output 'registered BitO-Cron-purge-withdrawn'
