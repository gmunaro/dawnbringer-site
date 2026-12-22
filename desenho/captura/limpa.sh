#!/usr/bin/env bash
# Luta do site em 1080p sem painel, com o Dark Hood; e o recorte do cacador. Tudo em limpa/.
cd ~/frentes/site-revamp/luta || exit 1
exec > limpa.log 2>&1
D=/usr/local/bin/gpu-display; trap '$D stop 178 >/dev/null 2>&1; touch limpa.fim' EXIT
export XDG_DATA_HOME=$PWD/userdata; mkdir -p limpa/cacador; G=~/dawnbringer-lab/godot/Godot_v4.5-stable_linux.x86_64
B=emberbrand:1,hangmans_hood:1,ashen_lung:1
$D start 178 1920x1080; sleep 2
timeout 120 $D run 178 -- true; for k in loss win; do
  [ $k = loss ] && L=$B,riveted_gauntlet:1 || L=$B,ashen_warplate:1
  rm -rf limpa/fight_$k; mkdir -p limpa/fight_$k
  timeout 900 $D run 178 -- nice -n 10 $G --path ../v083/game res://tools/capture/luta/luta_limpa.tscn --rendering-driver opengl3 --audio-driver Dummy --resolution 1920x1080 --position 0,0 --max-fps 30 \
    --write-movie "$PWD/limpa/fight_$k/f.png" --fixed-fps 30 --quit-after 3600 -- --demo --champion=ironbound_penitent --seed=41 --shot=fight --purse=60 --limpo --pele=ebony --loadout=$L --json=$PWD/limpa/$k.raw.json < /dev/null > limpa/$k.log 2>&1
  echo "$k rc=$? quadros=$(ls limpa/fight_$k | grep -c png)"; grep -E "\[luta\]|SCRIPT ERROR" limpa/$k.log
done
timeout 200 $D run 178 -- nice -n 10 $G --path ../v083/game res://tools/capture/luta/cacador_shot.tscn --rendering-driver opengl3 --audio-driver Dummy --resolution 1920x1080 --position 0,0 -- --demo --zoom=11 --pele=ebony --saida=$PWD/limpa/cacador --loadout=emberbrand:1,hangmans_hood:1,ashen_warplate:1,riveted_gauntlet:1 < /dev/null 2>&1 | grep -E "\[cacador\]|SCRIPT ERROR"
sed 's/"-threads", "4"/"-threads", "2"/; s/"-crf", "13"/"-crf", "14"/' luta_final.py > limpa_final.py; python3 limpa_final.py limpa loss win && rm -f limpa/fight_*/f*.wav
