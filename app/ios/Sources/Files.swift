import WebKit

/// Answers every request of the game: its files from inside the app, and /api/ from the website with the player's sign-in.
final class Files: NSObject, WKURLSchemeHandler {
  private let types = ["html": "text/html; charset=utf-8", "js": "text/javascript; charset=utf-8", "css": "text/css; charset=utf-8", "json": "application/json", "webp": "image/webp", "png": "image/png", "jpg": "image/jpeg", "mp3": "audio/mpeg", "woff2": "font/woff2"]
  private let root = Bundle.main.resourceURL!.appendingPathComponent("www").standardizedFileURL
  private var going: [ObjectIdentifier: URLSessionDataTask?] = [:] // only touched on the main thread
  private let reader = DispatchQueue(label: "files", qos: .userInitiated, attributes: .concurrent)

  func webView(_ w: WKWebView, start t: WKURLSchemeTask) {
    let id = ObjectIdentifier(t), path = t.request.url!.path
    going[id] = .some(nil)
    if path == "/api/live" { return answer(t, 404, [:], Data()) } // new versions come as a new app
    if path.hasPrefix("/api/") { return ask(t) }
    let name = path == "/" || path == "/play" ? "/index.html" : path == "/library" ? "/library.html" : path, file = root.appendingPathComponent(name).standardizedFileURL
    guard file.path.hasPrefix(root.path + "/") else { return answer(t, 404, [:], Data()) }
    reader.async {
      let d = try? Data(contentsOf: file, options: .mappedIfSafe)
      DispatchQueue.main.async {
        if let d { self.answer(t, 200, ["Content-Type": self.types[file.pathExtension] ?? "application/octet-stream", "Access-Control-Allow-Origin": "*"], d) } // the lettering isn't used without it, and only the game can ask here
        else if path.hasPrefix("/media/") { self.ask(t) } else { self.answer(t, 404, [:], Data()) }
      }
    }
  }
  func webView(_ w: WKWebView, stop t: WKURLSchemeTask) { (going.removeValue(forKey: ObjectIdentifier(t)) ?? nil)?.cancel() }

  private func ask(_ t: WKURLSchemeTask) {
    let id = ObjectIdentifier(t); guard going[id] != nil else { return }
    let from = URLComponents(url: t.request.url!, resolvingAgainstBaseURL: false)!; var to = URLComponents(string: site)!
    to.percentEncodedPath = from.percentEncodedPath; to.percentEncodedQuery = from.percentEncodedQuery
    var r = URLRequest(url: to.url!); r.httpMethod = t.request.httpMethod; r.httpBody = t.request.httpBody; r.cachePolicy = .reloadIgnoringLocalCacheData
    for (k, v) in t.request.allHTTPHeaderFields ?? [:] where !["origin", "referer", "cookie", "host"].contains(k.lowercased()) { r.setValue(v, forHTTPHeaderField: k) }
    r.setValue(site, forHTTPHeaderField: "Origin") // the server only takes changes from its own pages, and this is one of them
    let job = URLSession.shared.dataTask(with: r) { d, a, e in
      DispatchQueue.main.async {
        guard self.going[id] != nil else { return }
        guard let a = a as? HTTPURLResponse else { self.going[id] = nil; return t.didFailWithError(e ?? URLError(.unknown)) }
        var h: [String: String] = [:]
        for (k, v) in a.allHeaderFields { if let k = k as? String, let v = v as? String, !["set-cookie", "content-encoding", "content-length", "transfer-encoding"].contains(k.lowercased()) { h[k] = v } }
        self.answer(t, a.statusCode, h, d ?? Data())
      }
    }
    going[id] = job; job.resume()
  }
  private func answer(_ t: WKURLSchemeTask, _ status: Int, _ headers: [String: String], _ d: Data) {
    guard going.removeValue(forKey: ObjectIdentifier(t)) != nil else { return } // the page stopped waiting
    var h = headers; h["Content-Length"] = String(d.count); if h["Cache-Control"] == nil && h["cache-control"] == nil { h["Cache-Control"] = "no-store" }
    t.didReceive(HTTPURLResponse(url: t.request.url!, statusCode: status, httpVersion: "HTTP/1.1", headerFields: h)!); t.didReceive(d); t.didFinish()
  }
}
