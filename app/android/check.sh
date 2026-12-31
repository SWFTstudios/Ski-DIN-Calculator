# Starts the app on the test phone and waits for what app/check.js writes down.
mkdir -p out; adb logcat -c; adb install -r out/check.apk; adb shell am start -n com.swftstudios.ride/.Game
for i in $(seq 60); do sleep 5; adb logcat -d > out/check.log; grep -q 'STEEZ_TEST {' out/check.log && break; done
adb exec-out screencap -p > out/check.png
grep -o 'STEEZ_TEST {.*' out/check.log || { grep -iE 'chromium|AndroidRuntime' out/check.log | tail -40; exit 1; }
grep 'STEEZ_TEST {' out/check.log | grep -q '"ok":true'
