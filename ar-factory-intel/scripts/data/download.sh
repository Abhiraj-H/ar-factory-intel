#!/bin/sh
# Download the two public datasets the recorded machines and the simulator calibration use.
# Both are CC BY 4.0 on the UCI Machine Learning Repository. About 300 MB; kept out of git.
set -e
cd "$(dirname "$0")/../.."
mkdir -p data/raw/hydraulic data/raw/metropt3
curl -L --fail -o data/raw/hydraulic.zip "https://archive.ics.uci.edu/static/public/447/condition+monitoring+of+hydraulic+systems.zip"
curl -L --fail -o data/raw/metropt3.zip "https://archive.ics.uci.edu/static/public/791/metropt+3+dataset.zip"
unzip -o -q data/raw/hydraulic.zip -d data/raw/hydraulic
unzip -o -q data/raw/metropt3.zip -d data/raw/metropt3
echo "Datasets in data/raw. Now run: python3 scripts/data/build_recordings.py"
