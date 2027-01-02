# Starts the app on the test phone and waits, up to six minutes, for what app/check.js writes down. The test phone is slow and may stop answering, so no call waits forever.
mkdir -p out; a() { timeout 60 adb "$@"; }
a logcat -c; a logcat -G 16M; timeout 180 adb install -r out/check.apk; a shell am start -n com.swftstudios.ride/.Game
end=$((SECONDS + 360)); while [ $SECONDS -lt $end ]; do sleep 5; a logcat -d > out/new && [ -s out/new ] && mv out/new out/check.log; a get-state > out/state 2>&1 || { echo 'The test phone itself stopped'; break; }; grep -q 'STEEZ_TEST {' out/check.log && break; done
a exec-out screencap -p > out/check.png
grep -o 'STEEZ_TEST {.*' out/check.log || { grep -iE 'chromium|AndroidRuntime|lowmemory' out/check.log | tail -40; exit 1; }
grep 'STEEZ_TEST {' out/check.log | grep -q '"ok":true'
