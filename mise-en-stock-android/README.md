# Mise en Stock – Android (Google Play)

Two apps from one project (Trusted Web Activity: the web app runs full screen in Chrome, so voice input, PDF and sharing work):

| Flavor | Package | Opens |
|---|---|---|
| admin | com.miseenstock.admin | https://alnjlatzain-cloud.github.io/dawam/pro-admin/ |
| staff | com.miseenstock.kitchen | https://alnjlatzain-cloud.github.io/dawam/pro-staff/ |

Built automatically by GitHub Actions (workflow "Mise en Stock Android") on every change:
- `mise-en-stock-test-apks` – APKs to install on a phone for testing.
- `mise-en-stock-play-bundles` – `.aab` files for Google Play (signed once the release key secrets are added).

Release signing (do once, keep the key safe, never commit it): add repository secrets
`MES_KEYSTORE_B64` (the .jks file in base64), `MES_KEYSTORE_PASSWORD`, `MES_KEY_ALIAS`, `MES_KEY_PASSWORD`.

To hide the browser bar, the site must publish `/.well-known/assetlinks.json` at https://alnjlatzain-cloud.github.io with the app's signing fingerprint.
