# Mise en Stock – iOS (set aside for later)

Kept ready for the App Store step, after the Google Play version is live and working.

- `project.yml` – XcodeGen spec that creates two apps (Admin and Cuisine) from the same code.
- `MiseEnStock/` – SwiftUI app that opens the web app full screen (WKWebView), with microphone, PDF/share and file downloads.

To build later (needs a Mac with Xcode and an Apple Developer account, 99 USD/year):
1. `brew install xcodegen` then `xcodegen` in this folder.
2. Open `MiseEnStock.xcodeproj`, choose your team, run on an iPhone, then Product → Archive → upload to App Store Connect.
