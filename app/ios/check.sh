# Starts the app on a pretend iPhone and waits for what app/check.js writes down.
mkdir -p out; id=$(xcrun simctl list devices available | grep -E '^ +iPhone' | tail -1 | grep -oE '[0-9A-F-]{36}')
xcrun simctl boot "$id"; xcrun simctl bootstatus "$id" > /dev/null
xcrun simctl install "$id" build/Build/Products/Debug-iphonesimulator/STEEZ.app; xcrun simctl launch "$id" com.swftstudios.ride
f="$(xcrun simctl get_app_container "$id" com.swftstudios.ride data)/tmp/check.txt"
for i in $(seq 60); do sleep 5; [ -f "$f" ] && break; done
xcrun simctl io "$id" screenshot out/check.png
cp "$f" out/check.txt || { xcrun simctl spawn "$id" log show --last 6m --predicate 'process == "STEEZ"' --style compact | tail -40; exit 1; }
cat out/check.txt; grep -q '"ok":true' out/check.txt
