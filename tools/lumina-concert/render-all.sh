#!/bin/bash
# all eleven, stronger motion (MOT=3 + camera), 540p rendered → 1080p files; two at a time
cd "$(dirname "$0")"; export MOT=3
run() { for n in "$@"; do node loop.cjs $n 10 30 540 > out/log-$n.txt 2>&1; done; }
run noapte raza cortina aur cer slava & run pace betleem ieslea pamant val & wait; echo TOATE-GATA > out/done.txt
