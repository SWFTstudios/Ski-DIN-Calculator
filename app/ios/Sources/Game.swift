import UIKit
import WebKit

/* The iPhone and iPad app: the game in one web view. An iPhone app can't use the website's own address, so the pages are at steez://app and Files (below)
   answers every request: the game's files from inside the app, /api/ and the website's films by asking the website. See docs/apps.md. */
let host: String = {
  let d = try! Data(contentsOf: Bundle.main.url(forResource: "app", withExtension: "json")!)
  return (try! JSONSerialization.jsonObject(with: d) as! [String: String])["host"]!
}()
let site = "https://" + host

@main class App: UIResponder, UIApplicationDelegate {
  var window: UIWindow?
  func application(_ a: UIApplication, didFinishLaunchingWithOptions o: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
    window = UIWindow(frame: UIScreen.main.bounds); window!.rootViewController = Game(); window!.makeKeyAndVisible()
    a.isIdleTimerDisabled = true
    return true
  }
}

final class Game: UIViewController, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler {
  var web: WKWebView!
  lazy var sockets = Sockets { [weak self] js in self?.web.evaluateJavaScript(js, completionHandler: nil) }
  private var file: FileHandle?, place: URL?
  override var prefersStatusBarHidden: Bool { true }
  override var prefersHomeIndicatorAutoHidden: Bool { true }
  override var preferredScreenEdgesDeferringSystemGestures: UIRectEdge { .all } // a thumb near the edge steers, it doesn't leave the game

  override func loadView() {
    let c = WKWebViewConfiguration()
    c.setURLSchemeHandler(Files(), forURLScheme: "steez")
    c.allowsInlineMediaPlayback = true; c.mediaTypesRequiringUserActionForPlayback = []
    for name in ["file", "socket", "buzz", "log"] { c.userContentController.add(self, name: name) }
    web = WKWebView(frame: .zero, configuration: c)
    web.navigationDelegate = self; web.uiDelegate = self
    web.isOpaque = false; web.backgroundColor = UIColor(named: "Night"); web.scrollView.backgroundColor = web.backgroundColor
    web.scrollView.contentInsetAdjustmentBehavior = .never; web.scrollView.bounces = false; web.allowsLinkPreview = false
    #if DEBUG
    web.isInspectable = true
    #endif
    view = web
    web.load(URLRequest(url: URL(string: "steez://app/play")!))
  }

  // Anything that isn't the game opens in Safari.
  func webView(_ w: WKWebView, decidePolicyFor a: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
    guard let u = a.request.url else { return decisionHandler(.cancel) }
    if u.scheme == "steez" || u.scheme == "about" || u.scheme == "blob" { return decisionHandler(.allow) }
    if u.scheme == "https" || u.scheme == "mailto" { UIApplication.shared.open(u) }
    decisionHandler(.cancel)
  }
  func webView(_ w: WKWebView, createWebViewWith c: WKWebViewConfiguration, for a: WKNavigationAction, windowFeatures f: WKWindowFeatures) -> WKWebView? {
    if let u = a.request.url { if u.scheme == "steez" { w.load(a.request) } else if u.scheme == "https" { UIApplication.shared.open(u) } }
    return nil
  }
  // The phone may close the page when it runs out of memory. Start it again instead of showing nothing.
  func webViewWebContentProcessDidTerminate(_ w: WKWebView) { w.reload() }
  func webView(_ w: WKWebView, requestMediaCapturePermissionFor o: WKSecurityOrigin, initiatedByFrame f: WKFrameInfo, type: WKMediaCaptureType, decisionHandler: @escaping (WKPermissionDecision) -> Void) { decisionHandler(o.protocol == "steez" ? .grant : .deny) } // iOS itself still asks once
  func webView(_ w: WKWebView, runJavaScriptAlertPanelWithMessage m: String, initiatedByFrame f: WKFrameInfo, completionHandler: @escaping () -> Void) {
    let a = UIAlertController(title: nil, message: m, preferredStyle: .alert); a.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler() }); present(a, animated: true)
  }
  func webView(_ w: WKWebView, runJavaScriptConfirmPanelWithMessage m: String, initiatedByFrame f: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
    let a = UIAlertController(title: nil, message: m, preferredStyle: .alert)
    a.addAction(UIAlertAction(title: "Cancel", style: .cancel) { _ in completionHandler(false) }); a.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler(true) }); present(a, animated: true)
  }

  // What app/shell.js sends.
  func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) {
    switch m.name {
    case "buzz": UIImpactFeedbackGenerator(style: ((m.body as? Double) ?? 0) < 15 ? .light : ((m.body as? Double) ?? 0) < 45 ? .medium : .heavy).impactOccurred()
    case "socket": if let b = m.body as? [String: Any] { sockets.take(b) }
    case "file": if let b = m.body as? [String: Any] { keep(b) }
    default: NSLog("%@", "\(m.body)")
      if let line = m.body as? String { try? line.write(to: FileManager.default.temporaryDirectory.appendingPathComponent("check.txt"), atomically: true, encoding: .utf8) }
    }
  }
  private func keep(_ b: [String: Any]) {
    switch b["do"] as? String {
    case "begin":
      let name = ((b["name"] as? String) ?? "SWFT SNOW").replacingOccurrences(of: "/", with: "-")
      let u = FileManager.default.temporaryDirectory.appendingPathComponent(name)
      FileManager.default.createFile(atPath: u.path, contents: nil); place = u; file = try? FileHandle(forWritingTo: u)
    case "add": if let s = b["data"] as? String, let d = Data(base64Encoded: s) { file?.write(d) }
    case "end":
      try? file?.close(); file = nil; guard let u = place else { return }; place = nil
      let s = UIActivityViewController(activityItems: [u], applicationActivities: nil) // has Save Video, Save Image and Save to Files
      s.popoverPresentationController?.sourceView = view; s.popoverPresentationController?.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.maxY - 40, width: 1, height: 1)
      s.completionWithItemsHandler = { _, _, _, _ in try? FileManager.default.removeItem(at: u) }
      present(s, animated: true)
    default: break
    }
  }
}
