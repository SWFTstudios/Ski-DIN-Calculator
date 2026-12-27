#!/bin/bash
# Drapes every garment, sews and bakes it in Blender, and puts the result in public/cloth/. Takes about fifteen minutes.
# Needs: g++, and python with bpy, numpy, scipy, pillow and scikit-image (pip install bpy numpy scipy pillow scikit-image).
# studio.py does the sewing step inside an open Blender instead: copy atelier.py, hoods.py, studio.py and out/*.in.npz to one folder and run studio.go().
cd "$(dirname "$0")"; mkdir -p out; PY=${PYTHON:-python3}; g++ -O3 -march=native -fopenmp -shared -fPIC sim.cpp -o sim.so || exit 1
printf '%s\n' "baggy shell" "wide hoodie" "wide hoodup" "baggy jacket" "wide puffer" "wide shirt" "wide tee" | OMP_NUM_THREADS=2 xargs -P 3 -L 1 $PY -W ignore drape.py || exit 1
printf '%s\n' "hoodie hoodie" "hoodup hoodup" "jacket anorak,fleece,zipup" "shirt flannel" "tee tee" "shell shell" "puffer puffer" "baggy baggy" "wide wide" | xargs -P 2 -L 1 $PY -c 'import sys,atelier as A; A.setup(); A.sew("out",sys.argv[1],sys.argv[2].split(","),1536,False)' || exit 1
printf '%s\n' "baggy shell" "wide hoodie" "wide hoodup" "baggy jacket" "wide puffer" "wide shirt" "wide tee" | xargs -P 3 -L 1 $PY -W ignore export.py
cp out/*.cloth out/*.webp ../../public/cloth/
