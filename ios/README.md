# DevLingo for iPhone

This companion targets iOS 17 and later. It opens the production DevLingo site in a persistent WKWebView. Sign in once inside the native app, even if Safari is signed in. An email code or the existing browser confirmation flow works. Keep the web app installed until you have checked your progress.

## Build on a Mac

1. Clone the full repository. Install Xcode and the XcodeGen command line tool with `brew install xcodegen`.
2. From the repository root, run `bash ios/prepare.sh` and `open ios/DevLingo.xcodeproj`. The script generates the icon catalog from the existing logo and generates the project.
3. In Xcode select your Apple Developer team for all three targets. The default app identifier is `com.anandwithai.devlingo`. If you need another identifier, edit DEV_PREFIX in project.yml before generating. Keep the .monitor and .widget suffixes.
4. Enable the same App Group on all targets, by default `group.com.anandwithai.devlingo`. Enable Family Controls on DevLingo and DailyMonitor. Verify that the signing profiles contain the corresponding entitlements.
5. Connect a physical iPhone with Developer Mode enabled, choose the DevLingo scheme and run. For TestFlight or App Store distribution, request [Family Controls distribution approval](https://developer.apple.com/documentation/familycontrols/requesting-the-family-controls-entitlement) for both the app and monitor extension.

To compile without signing on macOS after generation run

```sh
xcodebuild -project ios/DevLingo.xcodeproj -scheme DevLingo -destination 'generic/platform=iOS' CODE_SIGNING_ALLOWED=NO build
```

## Device checks

- Complete the first test with a nonessential app. Tap Focus Lock, choose apps, authorize Screen Time for yourself and select individual apps. Exclude DevLingo, email, browsers and essential apps. Enable only after loading your account.
- Confirm the chosen app is shielded before finishing your goal. Unsubscribe from an unfinished topic after starting a round. That topic still counts today. Finish every required round and confirm the shield clears.
- Add the small DevLingo widget from the Home Screen. Check streak and topic totals. WidgetKit schedules refreshes. A previous day's number is labeled as last saved.
- Close DevLingo. On the first device use in the next local day, check the shield again. Apple controls callback timing. Reopen DevLingo to reconcile if needed.
- Test the off button without internet. It stops monitoring and clears the DevLingo shield. If DevLingo is inaccessible, revoke its Screen Time access in iPhone Settings.
- If you study elsewhere, open the native app online and let it sync to update the widget and unlock. There is no background server connection. Check handoff, account changes and time zone changes before distribution.

## Data and scope

The bundled script sends only the current local day, streak, completed topic count, required count and completion flag from the main production page. It consumes the same daily record used by the dashboard. Its data is self-reported for personal focus. The app does not provide parental enforcement. Screen Time tokens stay on the device in the shared App Group. Disabling clears the selection. An earned day remains unlocked on this device even after signing out. The widget clears its snapshot when it observes sign-out. If the page cannot load, the native off button remains available.
