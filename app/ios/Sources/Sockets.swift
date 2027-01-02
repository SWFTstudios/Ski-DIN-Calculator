import Foundation

/// Riding online: opens the connections app/shell.js asks for, as the website would, and passes everything on both ways.
final class Sockets: NSObject, URLSessionWebSocketDelegate {
  private let tell: (String) -> Void
  private var open: [Int: URLSessionWebSocketTask] = [:]
  private lazy var line = URLSession(configuration: .default, delegate: self, delegateQueue: .main)
  init(tell: @escaping (String) -> Void) { self.tell = tell }

  func take(_ b: [String: Any]) {
    guard let id = b["id"] as? Int else { return }
    switch b["do"] as? String {
    case "open":
      guard let s = b["url"] as? String, let u = URL(string: s), u.scheme == "wss", u.host == host else { return say(id, "close", "null", 1006) }
      var r = URLRequest(url: u); r.setValue(site, forHTTPHeaderField: "Origin")
      let t = line.webSocketTask(with: r); t.taskDescription = String(id); open[id] = t; t.resume(); hear(id, t)
    case "send":
      guard let t = open[id], let d = b["data"] as? String else { return }
      let size = (b["size"] as? Int) ?? 0
      t.send((b["words"] as? Bool) == true ? .string(d) : .data(Data(base64Encoded: d) ?? Data())) { e in if e == nil { DispatchQueue.main.async { self.say(id, "sent", String(size)) } } }
    case "close": open[id]?.cancel(with: .init(rawValue: (b["code"] as? Int) ?? 1000) ?? .normalClosure, reason: nil)
    default: break
    }
  }
  private func hear(_ id: Int, _ t: URLSessionWebSocketTask) {
    t.receive { got in DispatchQueue.main.async {
      guard self.open[id] != nil else { return }
      switch got {
      case .success(.string(let s)): self.say(id, "words", self.quoted(s)); self.hear(id, t)
      case .success(.data(let d)): self.say(id, "bytes", self.quoted(d.base64EncodedString())); self.hear(id, t)
      case .success: self.hear(id, t)
      case .failure: self.end(id, t.closeCode == .invalid ? 1006 : t.closeCode.rawValue)
      }
    } }
  }
  private func end(_ id: Int, _ code: Int) { if open.removeValue(forKey: id) != nil { say(id, "close", "null", code) } }
  private func say(_ id: Int, _ what: String, _ data: String = "null", _ code: Int = 0) { tell("steezSocket(\(id),'\(what)',\(data),\(code))") }
  private func quoted(_ s: String) -> String { String(data: try! JSONSerialization.data(withJSONObject: s, options: .fragmentsAllowed), encoding: .utf8)! }

  func urlSession(_ s: URLSession, webSocketTask t: URLSessionWebSocketTask, didOpenWithProtocol p: String?) { if let id = Int(t.taskDescription ?? "") { say(id, "open") } }
  func urlSession(_ s: URLSession, webSocketTask t: URLSessionWebSocketTask, didCloseWith c: URLSessionWebSocketTask.CloseCode, reason: Data?) { if let id = Int(t.taskDescription ?? "") { end(id, c.rawValue) } }
  func urlSession(_ s: URLSession, task: URLSessionTask, didCompleteWithError e: Error?) { if let id = Int(task.taskDescription ?? "") { end(id, 1006) } }
}
