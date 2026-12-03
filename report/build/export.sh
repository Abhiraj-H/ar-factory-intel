#!/bin/sh
# export.sh in.docx out.pdf  — convert with Pages
IN="$1"; OUT="$2"
rm -f "$OUT"
osascript -e "
set inF to POSIX file \"$IN\"
set outF to POSIX file \"$OUT\"
tell application \"Pages\"
  set d to open inF
  delay 2
  export d to file (outF as text) as PDF
  close d saving no
end tell"
