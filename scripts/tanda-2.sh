#!/bin/sh
# Tanda 2 (tramo 4): C1 12-14 y PAU 12-14, más difíciles. Se puede relanzar: salta lo hecho.
cd "$(dirname "$0")/.." || exit 1
for n in 12 13 14; do
  node scripts/examen-completo.mjs c1 $n --paralelo 3
  node scripts/examen-completo.mjs pau $n --paralelo 3
done
echo TANDA-TERMINADA
