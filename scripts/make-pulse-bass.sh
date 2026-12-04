#!/usr/bin/env bash
# Generates public/pulse-bass.mp3: a pitch-dropping sub kick on every PULSE
# shockwave (0.5 s, 1.5 s, 2.5 s ...) plus a dark pad, for DURATION seconds.
# Keep DURATION equal to the Pulse composition length (PULSE_DURATION / 30).
#   bash scripts/make-pulse-bass.sh 13.1333
set -euo pipefail
D="${1:?usage: make-pulse-bass.sh DURATION_SECONDS}"
LAST=$(awk "BEGIN{print $D - 0.6}")      # last kick decays before the fade-out
FADE=$(awk "BEGIN{print $D - 0.8}")
ffmpeg -loglevel error -y -f lavfi -i "aevalsrc='\
if(between(t,0.5,$LAST), 0.9*sin(2*PI*(45*mod(t-0.5,1)+75/8*(1-exp(-8*mod(t-0.5,1)))))*exp(-5*mod(t-0.5,1)), 0)\
+ 0.06*sin(2*PI*55*t)*(0.6+0.4*sin(2*PI*0.25*t))\
+ 0.04*sin(2*PI*82.4*t)*(0.5+0.5*sin(2*PI*0.17*t))\
:s=44100:d=$D'" -af "afade=t=in:d=0.4,afade=t=out:st=$FADE:d=0.8,alimiter=limit=0.9" -ac 2 -b:a 192k public/pulse-bass.mp3
echo "wrote public/pulse-bass.mp3 ($D s)"
