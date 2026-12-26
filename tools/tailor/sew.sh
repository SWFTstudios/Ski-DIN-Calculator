timeout 175 ${PYTHON:-python3} -W ignore -c 'import sys,atelier as A; A.setup(); A.sew("out",sys.argv[1],sys.argv[2].split(","),1536,False)' $1 $2 2>&1 | grep "Error\|saved [0-9]\|line [0-9]"
