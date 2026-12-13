# Deja los nombres de las canciones sin tildes, espacios ni caracteres invisibles,
# para que la pagina las encuentre siempre. Ejecutar desde la carpeta del proyecto:
#   powershell -ExecutionPolicy Bypass -File tools\renombrar-canciones.ps1
$dir = Join-Path $PSScriptRoot '..\assets\audio\music'
Get-ChildItem -LiteralPath $dir -Filter *.mp3 | ForEach-Object {
  $n = $_.BaseName.Normalize([Text.NormalizationForm]::FormD)
  $n = -join ($n.ToCharArray() | Where-Object {
    $cat = [Globalization.CharUnicodeInfo]::GetUnicodeCategory($_)
    $cat -ne 'NonSpacingMark' -and $cat -ne 'Format'
  })
  $n = ($n.ToLowerInvariant() -replace '[^a-z0-9]+', '-').Trim('-')
  $nuevo = "$n.mp3"
  if ($_.Name -cne $nuevo) {
    Rename-Item -LiteralPath $_.FullName -NewName $nuevo
    Write-Host "$($_.Name)  ->  $nuevo"
  }
}
Write-Host "Listo."
