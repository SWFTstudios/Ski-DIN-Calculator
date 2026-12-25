#!/bin/bash
# Drapes every garment and puts the result in public/cloth/. Takes under a minute.
# Needs: g++, and python with bpy, numpy, scipy and scikit-image (pip install bpy numpy scipy scikit-image).
# LOOK=-look ./all.sh also draws a picture of each outfit in out/.
cd "$(dirname "$0")"; mkdir -p out; g++ -O3 -march=native -fopenmp -shared -fPIC sim.cpp -o sim.so || exit 1
for a in "baggy shell" "wide hoodie"; do set -- $a; OMP_NUM_THREADS=2 ${PYTHON:-python3} -W ignore export.py $1 $2 $LOOK 2>&1 | grep "largest\|KB\|rror" & done; wait
cp out/*.cloth ../../public/cloth/
