import SwiftUI
import WebKit

struct Lessons: UIViewRepresentable {
    @Binding var failed: Bool
    let receive: (ProgressSnapshot?) -> Void
    static let home = URL(string: "https://devlingo-daily.vercel.app/")!

    func makeCoordinator() -> Coordinator { Coordinator(parent: self) }

    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        let controller = config.userContentController
        if let url = Bundle.main.url(forResource: "Snapshot", withExtension: "js"),
           let script = try? String(contentsOf: url, encoding: .utf8) {
            controller.add(context.coordinator, name: "progress")
            controller.addUserScript(WKUserScript(source: script, injectionTime: .atDocumentEnd, forMainFrameOnly: true))
        }
        let web = WKWebView(frame: .zero, configuration: config)
        web.navigationDelegate = context.coordinator
        web.load(URLRequest(url: Self.home))
        return web
    }

    func updateUIView(_ view: WKWebView, context: Context) { context.coordinator.parent = self }
    static func dismantleUIView(_ view: WKWebView, coordinator: Coordinator) {
        view.configuration.userContentController.removeScriptMessageHandler(forName: "progress")
        view.navigationDelegate = nil
        view.stopLoading()
    }

    final class Coordinator: NSObject, WKNavigationDelegate, WKScriptMessageHandler {
        var parent: Lessons
        init(parent: Lessons) { self.parent = parent }
        func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                     decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
            decisionHandler(action.targetFrame?.isMainFrame == true && action.request.url == Lessons.home ? .allow : .cancel)
        }
        func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
            let origin = message.frameInfo.securityOrigin
            guard message.frameInfo.isMainFrame, origin.protocol == "https", origin.host == Lessons.home.host,
                  [0,443].contains(origin.port), message.webView?.url == Lessons.home,
                  let json = message.body as? String, json.utf8.count < 512 else { return }
            if json == "null" { parent.receive(nil); return }
            guard let value = try? JSONDecoder().decode(ProgressSnapshot.self, from: Data(json.utf8)),
                  value.valid else { return }
            parent.receive(value)
        }
        func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
            if (error as NSError).code != NSURLErrorCancelled { parent.failed = true }
        }
        func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
            if (error as NSError).code != NSURLErrorCancelled { parent.failed = true }
        }
        func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { parent.failed = true }
    }
}
