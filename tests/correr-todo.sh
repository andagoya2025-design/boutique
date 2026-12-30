#!/usr/bin/env bash
# BOUTIQUE · todas las pruebas antes de un «súbelo». Uso: bash tests/correr-todo.sh
# 1) guardia sin navegador  2) todas las pruebas de navegador (en paralelo)  3) resumen. Sale con error si algo falla.
cd "$(dirname "$0")/.."
SAL=${SALIDA:-/tmp/boutique-pruebas}; mkdir -p "$SAL"
echo "== Guardia antirregresión"; node tests/proteger-boutique.cjs > "$SAL/guardia.log" 2>&1; g=$?; tail -1 "$SAL/guardia.log"
echo "== Simulación de 3000 ubicaciones"; node tests/sim-ubicacion.cjs > "$SAL/sim.log" 2>&1 || g=1; tail -1 "$SAL/sim.log"
pids=(); nombres=()
for t in tests/navegador-*.py; do
  n=$(basename "$t" .py); nombres+=("$n")
  ( SALIDA="$SAL" SAL="$SAL/" timeout 400 python3 "$t" > "$SAL/$n.log" 2>&1 ) & pids+=($!)
  if (( ${#pids[@]} % 5 == 0 )); then wait; fi
done
( timeout 300 node tests/navegador-licencia.cjs > "$SAL/navegador-licencia.log" 2>&1 ) &
wait
malas=0
for n in "${nombres[@]}"; do
  r=$(grep -E '^FALLAS' "$SAL/$n.log" | tail -1)
  if [[ "$r" != "FALLAS 0" ]]; then malas=$((malas+1)); echo "❌ $n: ${r:-se cayó (ver $SAL/$n.log)}"; grep -E '^❌' "$SAL/$n.log" | head -3; else echo "✅ $n"; fi
done
if grep -q "grupos de comprobaciones correctos" "$SAL/navegador-licencia.log"; then echo "✅ navegador-licencia"; else malas=$((malas+1)); echo "❌ navegador-licencia"; tail -3 "$SAL/navegador-licencia.log"; fi
echo "== Resultado: guardia $([[ $g == 0 ]] && echo OK || echo FALLA) · pruebas con falla: $malas"
[[ $g == 0 && $malas == 0 ]]
