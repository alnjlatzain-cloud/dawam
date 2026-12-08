import SwiftUI
import WebKit

@main
struct MiseEnStockApp: App {
    var body: some Scene {
        WindowGroup { WebScreen().ignoresSafeArea(edges: .bottom) }
    }
}

struct WebScreen: UIViewRepresentable {
    func makeCoordinator() -> Coordinator { Coordinator() }

    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.allowsInlineMediaPlayback = true
        config.websiteDataStore = .default()
        let web = WKWebView(frame: .zero, configuration: config)
        web.navigationDelegate = context.coordinator
        web.uiDelegate = context.coordinator
        web.allowsBackForwardNavigationGestures = true
        let start = Bundle.main.object(forInfoDictionaryKey: "MESStartURL") as? String ?? ""
        if let url = URL(string: start) { web.load(URLRequest(url: url)) }
        return web
    }
    func updateUIView(_ uiView: WKWebView, context: Context) {}

    final class Coordinator: NSObject, WKNavigationDelegate, WKUIDelegate, WKDownloadDelegate {
        // Open WhatsApp, e-mail and other outside links in their own apps
        func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
            if let url = action.request.url, let host = url.host, !host.hasSuffix("github.io"),
               ["https", "http", "mailto", "tel", "whatsapp"].contains(url.scheme ?? "") , url.scheme != "blob" {
                if url.scheme == "mailto" || host.contains("wa.me") || host.contains("whatsapp") || action.targetFrame == nil {
                    UIApplication.shared.open(url); decisionHandler(.cancel); return
                }
            }
            decisionHandler(action.shouldPerformDownload ? .download : .allow)
        }
        func webView(_ webView: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload) { download.delegate = self }
        func webView(_ webView: WKWebView, navigationResponse: WKNavigationResponse, didBecome download: WKDownload) { download.delegate = self }
        // Save PDFs, then offer to share them
        func download(_ download: WKDownload, decideDestinationUsing response: URLResponse, suggestedFilename: String, completionHandler: @escaping (URL?) -> Void) {
            let url = FileManager.default.temporaryDirectory.appendingPathComponent(suggestedFilename)
            try? FileManager.default.removeItem(at: url)
            completionHandler(url)
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.8) {
                let vc = UIActivityViewController(activityItems: [url], applicationActivities: nil)
                UIApplication.shared.connectedScenes.compactMap { ($0 as? UIWindowScene)?.keyWindow }.first?.rootViewController?.present(vc, animated: true)
            }
        }
        // Allow the microphone for voice lists
        func webView(_ webView: WKWebView, requestMediaCapturePermissionFor origin: WKSecurityOrigin, initiatedByFrame frame: WKFrameInfo, type: WKMediaCaptureType, decisionHandler: @escaping (WKPermissionDecision) -> Void) {
            decisionHandler(origin.host.hasSuffix("github.io") ? .grant : .deny)
        }
    }
}
