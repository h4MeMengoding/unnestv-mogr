// Decodes a .mov with Apple's own decoder (AVFoundation, as QuickTime and Premiere on macOS do)
// and prints JSON: frames read, reader status/error, and alpha values of one frame.
// Usage: apple-decode <file.mov> <frame> <x> <y0> <y1>
//   → { "frames": N, "ok": bool, "error": string|null, "corner": a(10,10), "column": [a(x,y0..y1-1)] }
import AVFoundation
import Foundation

let args = CommandLine.arguments
let url = URL(fileURLWithPath: args[1])
let (frame, x, y0, y1) = (Int(args[2])!, Int(args[3])!, Int(args[4])!, Int(args[5])!)
let sema = DispatchSemaphore(value: 0)
var result: [String: Any] = [:]
Task {
  do {
    let asset = AVURLAsset(url: url)
    let track = try await asset.loadTracks(withMediaType: .video)[0]
    let reader = try AVAssetReader(asset: asset)
    let out = AVAssetReaderTrackOutput(
      track: track, outputSettings: [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA])
    reader.add(out)
    reader.startReading()
    var n = 0
    while let sb = out.copyNextSampleBuffer() {
      if n == frame, let pb = CMSampleBufferGetImageBuffer(sb) {
        CVPixelBufferLockBaseAddress(pb, .readOnly)
        let base = CVPixelBufferGetBaseAddress(pb)!.assumingMemoryBound(to: UInt8.self)
        let bpr = CVPixelBufferGetBytesPerRow(pb)
        let alpha = { (px: Int, py: Int) in Int(base[py * bpr + px * 4 + 3]) }
        result["corner"] = alpha(10, 10)
        result["column"] = (y0..<y1).map { alpha(x, $0) }
        CVPixelBufferUnlockBaseAddress(pb, .readOnly)
      }
      n += 1
    }
    result["frames"] = n
    result["ok"] = reader.status == .completed
    result["error"] = reader.error.map { "\($0)" } ?? NSNull()
  } catch {
    result["error"] = "\(error)"
  }
  sema.signal()
}
sema.wait()
print(String(data: try! JSONSerialization.data(withJSONObject: result), encoding: .utf8)!)
