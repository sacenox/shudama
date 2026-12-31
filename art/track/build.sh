#!/bin/sh
set -eu
exec "$(dirname "$0")/../fold/pack.sh" track track-straight track-ramp track-curve track-rail track-platform track-loop-seg
