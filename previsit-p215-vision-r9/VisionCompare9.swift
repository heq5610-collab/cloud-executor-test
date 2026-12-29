// Independent iOS 16+ SwiftUI research target, Swift 5.9, one redacted local photo.
// Bundle the exact bytes of TianyanPhone9_2b.js renamed PhoneCore.txt in Copy Bundle Resources.
// No use of URLs from OCR. No screenshot capture, uploads, analytics or payment APIs.
import Foundation
import CryptoKit
import SwiftUI
import PhotosUI
import ImageIO
import Vision
import JavaScriptCore

private struct Verdict: Decodable, Sendable {
    let message: String
    let action: String
    let bands: [String]
    let rate: Int? // Roses per reply only
}

private struct Snapshot: Sendable {
    let whole: Verdict
    let final: Verdict?
    let elapsed: Int
    let lines: [Int]
}

private enum Failure: Error { case badImage, noCore, crop, result, unsupported }

private actor Reader {
    private func recognize(_ cg: CGImage) throws -> [String] {
        let req = VNRecognizeTextRequest()
        req.recognitionLevel = .accurate
        req.usesLanguageCorrection = false
        req.recognitionLanguages = ["zh-Hans", "en-US"]
        try VNImageRequestHandler(cgImage: cg, orientation: .up, options: [:]).perform([req])
        return (req.results ?? []).compactMap { $0.topCandidates(1).first?.string }
    }

    private func script() throws -> JSContext {
        guard let url = Bundle.main.url(forResource: "PhoneCore", withExtension: "txt"),
              let js = JSContext() else { throw Failure.noCore }
        let data = try Data(contentsOf: url)
        let digest = SHA256.hash(data: data).map { String(format: "%02x", $0) }.joined()
        guard digest == "8fb5c7734f0ac4dbd8d40b557be2af4e96f9c56fe1b4dca42b9341caf215ce07",
              let bundled = String(data: data, encoding: .utf8) else { throw Failure.noCore }
        let parts = bundled.components(separatedBy: "async function phoneMain")
        guard parts.count == 2 else { throw Failure.noCore }
        _ = js.evaluateScript(parts[0])
        guard js.exception == nil else { throw Failure.noCore }
        return js
    }

    private func classify(_ js: JSContext, _ bag: [String:String]) throws -> Verdict {
        let data = try JSONSerialization.data(withJSONObject: bag)
        guard let payload = String(data: data, encoding: .utf8),
              let json = js.objectForKeyedSubscript("JSON"),
              let argument = json.invokeMethod("parse", withArguments: [payload]),
              let function = js.objectForKeyedSubscript("mobileResult92"),
              let answer = function.call(withArguments: [argument]),
              js.exception == nil, answer.isString,
              let output = answer.toString()?.data(using: .utf8) else { throw Failure.result }
        return try JSONDecoder().decode(Verdict.self, from: output)
    }

    func analyze(_ bytes: Data, started: TimeInterval, update: @Sendable @MainActor (Snapshot) -> Void) async throws {
        guard bytes.count <= 24_000_000,
              let src = CGImageSourceCreateWithData(bytes as CFData, nil),
              CGImageSourceGetCount(src) == 1 else { throw Failure.badImage }
        let options: [CFString: Any] = [
            kCGImageSourceCreateThumbnailFromImageAlways: true,
            kCGImageSourceCreateThumbnailWithTransform: true,
            kCGImageSourceThumbnailMaxPixelSize: 3200
        ]
        guard let image = CGImageSourceCreateThumbnailAtIndex(src, 0, options as CFDictionary)
        else { throw Failure.badImage }
        let h = image.height, w = image.width
        guard w >= 360, (1.2...2.30).contains(Double(h)/Double(w)) else { throw Failure.unsupported }
        try Task.checkCancellation()
        let js = try script()
        let rows = try recognize(image)
        var counts = [rows.count]
        var texts = ["full": rows.joined(separator:"\n"), "top":"", "center":"", "bottom":""]
        let first = try classify(js, texts)
        try Task.checkCancellation()
        let firstMS = Int((ProcessInfo.processInfo.systemUptime - started) * 1000)
        await update(Snapshot(whole:first, final:nil, elapsed:firstMS, lines:counts))
        // Crop in upright CGImage pixel coordinates. Keep OCR observations on separate lines.
        for (key,lo,hi) in [("top",0,42),("center",28,76),("bottom",56,100)] {
            try Task.checkCancellation()
            let start = h * lo / 100, end = (h * hi + 99) / 100
            let area = CGRect(x:0, y:CGFloat(start), width:CGFloat(w), height:CGFloat(end-start))
            guard let part = image.cropping(to: area) else { throw Failure.crop }
            let lines = try recognize(part)
            counts.append(lines.count)
            texts[key] = lines.joined(separator:"\n")
        }
        let combined = try classify(js, texts)
        try Task.checkCancellation()
        let totalMS = Int((ProcessInfo.processInfo.systemUptime - started) * 1000)
        await update(Snapshot(whole:first, final:combined, elapsed:totalMS, lines:counts))
    }
}

@MainActor private struct ScanView: View {
    @State private var selected: PhotosPickerItem?
    @State private var token = UUID()
    @State private var result: Snapshot?
    @State private var status = "只选一张已脱敏、保存在本机的竖图。请先断网，再选图。"
    @State private var firstTime: Int?
    private let reader = Reader()
    var body: some View {
        let current = token
        return NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 16) {
                    Text("付款前先停一下").font(.title.bold())
                    Text("仅分析你选择的图片，无法阻止其他应用扣款。")
                    HStack {
                        PhotosPicker(selection: $selected, matching: .images) {
                            Label("选择脱敏截图", systemImage: "photo")
                        }.buttonStyle(.borderedProminent)
                        Button("清空") {
                            selected = nil
                            token = UUID()
                            result = nil
                            firstTime = nil
                            status = "已关闭本次结果"
                        }
                    }
                    Text(status).foregroundStyle(.secondary)
                    if let snap = result {
                        let v = snap.final ?? snap.whole
                        Text(v.action).font(.headline)
                        Text(snap.final == nil ? "先暂停付款和发送消息。整图提示尚待核对，请勿依据初读数字操作。" : v.message).padding().background(Color.orange.opacity(0.13))
                            .clipShape(RoundedRectangle(cornerRadius: 14))
                        Divider()
                        Text("整图初读  \(snap.whole.action)  \(firstTime ?? snap.elapsed) ms")
                        if let final = snap.final {
                            Text("综合复核  \(final.action)  累计 \(snap.elapsed) ms")
                            if final.bands.count == 3 {
                                ForEach(0..<3, id:\.self) { i in
                                    Text("\(["顶部","中部","底部"][i])  \(final.bands[i])  \(snap.lines[i+1]) 行")
                                }
                            }
                            if final.rate != snap.whole.rate {
                                Text("两次读取的费率信息不同，请在原图逐字核实。")
                            }
                        }
                    }
                    Text("请对照原图检查说话者、否定、计费单位和收款方。未识别出风险也不能证明安全。")
                        .font(.footnote)
                }.padding()
            }
            .navigationTitle("天眼 · 本地研究")
            .navigationBarTitleDisplayMode(.inline)
            .onChange(of:selected) { value in
                token = UUID()
                result = nil
                firstTime = nil
                if value != nil { status = "先别确认或继续发送，正在读取整图…" }
            }
            .task(id:current) {
                guard let chosen = selected else { return }
                do {
                    let started = ProcessInfo.processInfo.systemUptime
                    guard let data = try await chosen.loadTransferable(type:Data.self)
                    else { throw Failure.badImage }
                    try Task.checkCancellation()
                    try await reader.analyze(data, started: started) { snap in
                        guard token == current, chosen == selected, !Task.isCancelled else { return }
                        if snap.final == nil { firstTime = snap.elapsed }
                        result = snap
                        if snap.final == nil {
                            status = "初读待复核，分区识别中…"
                        } else if snap.lines.first == 0 || snap.final?.action == "整图缺失或格式错误" {
                            status = "整图识别不完整，无法核实局部文字。请直接核对原图。"
                        } else {
                            status = "识别结束，仍需核对原图。"
                        }
                    }
                } catch {
                    guard token == current, chosen == selected, !Task.isCancelled else { return }
                    status = result == nil ? "识别未完成。请暂停付款，核对图片格式、方向与本地资源。" : "分区识别失败。只保留整图初读，暂停操作并人工核对原图。"
                }
            }
        }
    }
}
@main struct TianyanVisionResearch: App {
    var body: some Scene { WindowGroup { ScanView() } }
}
