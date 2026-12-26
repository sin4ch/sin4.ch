set -x
O=$PWD/out; W=$RUNNER_TEMP/site; mkdir -p "$O" "$W"
xcodebuild -version | tee "$O/info.txt"; xcrun simctl list runtimes | tee -a "$O/info.txt"
. .sim/variants.sh
i=0; for v in $VARIANTS; do python3 .sim/serve.py "$W/$v" $((8130+i)) "$O/$v.log" & i=$((i+1)); done
which xcodegen || brew install -q xcodegen
R=$(xcrun simctl list runtimes -j | python3 -c "import json,sys;r=[x for x in json.load(sys.stdin)['runtimes'] if x['isAvailable'] and x['name'].startswith('iOS 26')];print(max(r,key=lambda x:[int(n) for n in x['version'].split('.')])['identifier'])")
for t in "iPhone 14" "iPhone 16e" "iPhone 17"; do ID=$(xcrun simctl create test "$t" "$R") && break; done
echo "device $t $R" | tee -a "$O/info.txt"
xcrun simctl boot "$ID"; xcrun simctl bootstatus "$ID" -b; xcrun simctl ui "$ID" appearance dark
(cd .sim && xcodegen -q && xcodebuild build-for-testing -quiet -project Sim.xcodeproj -scheme Sim -destination "id=$ID" -derivedDataPath "$RUNNER_TEMP/dd")
python3 -c "import time;print('VIDEO',time.time())" | tee -a "$O/info.txt"
xcrun simctl io "$ID" recordVideo --codec=h264 -f "$RUNNER_TEMP/v.mp4" & REC=$!
export TEST_RUNNER_VARIANTS="$VARIANTS"
(cd .sim && xcodebuild test-without-building -project Sim.xcodeproj -scheme Sim -destination "id=$ID" -derivedDataPath "$RUNNER_TEMP/dd" -resultBundlePath "$RUNNER_TEMP/r.xcresult") > "$O/test.log" 2>&1
kill -INT $REC; wait $REC
xcrun xcresulttool export attachments --path "$RUNNER_TEMP/r.xcresult" --output-path "$O/shots"
cp "$RUNNER_TEMP/v.mp4" "$O/"; grep STEP "$O/test.log"; tail -20 "$O/test.log"; ls -la "$O" "$O/shots"
