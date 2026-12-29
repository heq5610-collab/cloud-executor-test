// Independent iOS 16+ SwiftUI research target, Swift 5.9, one redacted local photo.
// Bundle the exact bytes of Phone11_3.js renamed PhoneCore.txt in Copy Bundle Resources.
// No use of URLs from OCR. No screenshot capture, uploads, analytics or payment APIs.
import Foundation
import CryptoKit
import SwiftUI
import PhotosUI
import ImageIO
import Vision
import JavaScriptCore

private struct Verdict: Decodable, Sendable {
    let observations: [String]
    let flags: [String]
    let code: String
    let review: Bool
    let message: String
    let action: String
    let bands: [String]
    let rate: Int? // Roses per reply only
}

private struct Snapshot: Sendable {
    let whole: Verdict
    let broad: Verdict?
    let broadTime: Int?
    let attemptedFine: Bool
    let final: Verdict?
    let elapsed: Int
    let lines: [Int]

    // Local, manually selectable test summary. Never include OCR text, prompts,
    // contact names, coordinates, filenames, transaction identifiers or image data.
    func receipt(firstTime: Int?, forced: Bool) -> String {
        func stage(_ key: String, _ result: Verdict?, _ ms: Int?) -> String {
            guard let v = result else { return key + " PENDING" }
            let candidate = v.rate.map { String($0) } ?? "?"
            let cost = ms.map { String($0) } ?? "?"
            return "\(key) \(v.code) roses=\(candidate) cumulativeMs=\(cost) flags=\(v.flags.joined(separator: "|"))"
        }
        let complete = whole.code != "INVALID" && final != nil && attemptedFine &&
            lines.count == 6 && (final?.observations.count ?? 0) == 6
        let state: String
        if whole.code == "INVALID" {
            state = "UNSCORABLE"
        } else if final == nil {
            state = "INCOMPLETE"
        } else if complete {
            state = "SIX_RUN"
        } else if !forced && lines.count == 4 {
            state = "BROAD_ONLY"
        } else {
            state = "INCOMPLETE"
        }
        let valid = complete && !lines.contains(0) &&
            !(final?.observations.contains("SKIPPED") ?? true) &&
            !(final?.observations.contains("EMPTY") ?? true)
        let combined = final != nil && !attemptedFine ? "combined SAME_AS_BROAD" : stage("combined", final, elapsed)
        var summary = ["R11.3 requested=\(forced ? "paired" : "auto") actual=\(state) MANUAL_CHECK_REQUIRED",
                       "allStreamsReadable=\(valid) totalMs=\(elapsed)",
                       stage("whole", whole, firstTime), stage("whole+3", broad, broadTime), combined]
        let notes = (final ?? broad ?? whole).observations
        let slots = ["full", "top", "center", "bottom", "fineTop", "fineMid"]
        for i in slots.indices {
            if i >= lines.count {
                summary.append(slots[i] + " NOT_RUN")
            } else {
                let observation = notes.indices.contains(i) ? notes[i] : "NOT_SCORED"
                summary.append("\(slots[i]) rows=\(lines[i]) \(observation)")
            }
        }
        return summary.joined(separator: "\n")
    }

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
        guard digest == "6b36f98ca3b80ea195bd8e93df03f02d0b54263a882dba09f443b3f5780f1273",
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
              let function = js.objectForKeyedSubscript("mobileResult10"),
              let answer = function.call(withArguments: [argument]),
              js.exception == nil, answer.isString,
              let output = answer.toString()?.data(using: .utf8) else { throw Failure.result }
        return try JSONDecoder().decode(Verdict.self, from: output)
    }

    func analyze(_ bytes: Data, started: TimeInterval, forcePaired: Bool, update: @Sendable @MainActor (Snapshot) -> Void) async throws {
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
        await update(Snapshot(whole:first, broad:nil, broadTime:nil, attemptedFine:false, final:nil, elapsed:firstMS, lines:counts))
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
        let broad = try classify(js, texts)
        let broadMS = Int((ProcessInfo.processInfo.systemUptime - started) * 1000)
        // Tight passes target small print, not prices inferred from currency balances.
        // Never combine text from at-risk neighbouring chat bubbles into a claim.
        let needsFine = forcePaired || [first,broad].contains { verdict in
            verdict.flags.contains("UNSURE_DIGITS") || verdict.flags.contains("BENEFIT_UNCONFIRMED") ||
            verdict.flags.contains("CHECK_CHAT_PRICE") && (verdict.rate == nil ||
                !verdict.flags.contains("MUTUAL_EXEMPT") || !verdict.flags.contains("VOUCHER_FIRST"))
        }
        if needsFine && first.code != "INVALID" && (forcePaired || broad.code != "CHECK_CONTEXT") {
            try Task.checkCancellation()
            await update(Snapshot(whole:first, broad:broad, broadTime:broadMS, attemptedFine:true, final:nil, elapsed:broadMS, lines:counts))
            for (key,lo,hi) in [("fineTop",12,29),("fineMid",54,72)] {
                try Task.checkCancellation()
                let y = h * lo / 100, end = (h * hi + 99) / 100
                let rect = CGRect(x:0, y:CGFloat(y), width:CGFloat(w), height:CGFloat(end-y))
                guard let part = image.cropping(to: rect) else { throw Failure.crop }
                let lines = try recognize(part)
                counts.append(lines.count)
                texts[key] = lines.joined(separator:"\n")
            }
        }
        let combined: Verdict
        if counts.count == 6 { combined = try classify(js, texts) } else { combined = broad }
        try Task.checkCancellation()
        let totalMS = Int((ProcessInfo.processInfo.systemUptime - started) * 1000)
        await update(Snapshot(whole:first, broad:broad, broadTime:broadMS, attemptedFine:counts.count == 6, final:combined, elapsed:totalMS, lines:counts))
    }
}

@MainActor private struct ScanView: View {
    @State private var selected: PhotosPickerItem?
    @State private var token = UUID()
    @State private var result: Snapshot?
    @State private var status = "只选一张已脱敏、保存在本机的竖图。请先断网，再选图。"
    @State private var firstTime: Int?
    @State private var forcePaired = false
    @Environment(\.scenePhase) private var scenePhase
    private func clearSession() {
        token = UUID()
        selected = nil
        result = nil
        firstTime = nil
        status = "已关闭本次结果"
    }
    private let reader = Reader()
    var body: some View {
        let current = token
        return NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 16) {
                    Text("付款前先停一下").font(.title.bold())
                    Text("仅分析你选择的图片，无法阻止其他应用扣款。")
                    Toggle("对照模式 · 固定补读两处小字", isOn: $forcePaired).disabled(selected != nil)
                    HStack {
                        PhotosPicker(selection: $selected, matching: .images) {
                            Label("选择脱敏截图", systemImage: "photo")
                        }.buttonStyle(.borderedProminent)
                        Button("清空") { clearSession() }
                    }
                    Text(status).foregroundStyle(.secondary)
                    if let snap = result {
                        let v = snap.final ?? snap.broad ?? snap.whole
                        Text(v.action).font(.headline)
                        Text(snap.final == nil ? "先暂停付款和发送消息。整图提示尚待核对，请勿依据初读数字操作。" : v.message).padding().background(Color.orange.opacity(0.13))
                            .clipShape(RoundedRectangle(cornerRadius: 14))
                        Divider()
                        Text("整图初读  \(snap.whole.action)  \(firstTime ?? snap.elapsed) ms")
                        if let b = snap.broad {
                            Text("三带复核  \(b.action)  累计 \(snap.broadTime ?? snap.elapsed) ms")
                        }
                        if let final = snap.final {
                            Text("综合复核  \(final.action)  累计 \(snap.elapsed) ms")
                            let names = ["顶部","中部","底部","费用小字","输入区小字"]
                            let n = min(final.bands.count, snap.lines.count - 1, names.count)
                            ForEach(0..<n, id:\.self) { i in
                                Text("\(names[i])  \(final.bands[i])  \(snap.lines[i+1]) 行")
                            }
                            Text(snap.attemptedFine ? "已追加两处小字识别" : "未追加小字识别")
                            if final.flags.contains("CHECK_CHAT_PRICE") {
                                Text("计费信息核对").font(.headline)
                                Text(final.rate == nil ? "逐条单价待核" : "读到逐条单价候选")
                                Text(final.flags.contains("VOUCHER_FIRST") ? "读到优先抵券" : "抵券范围待核")
                                Text(final.flags.contains("MUTUAL_EXEMPT") ? "读到互关后免费" : "互关后费用待核")
                            }
                            if final.review || final.code == "INVALID" || final.code == "NO_SIGNAL" || snap.lines.contains(0) {
                                Text("请人工看原图，留意断行、缺字或空白区域。").bold()
                            }
                            if final.rate != snap.whole.rate {
                                Text("两次读取的费率信息不同，请在原图逐字核实。")
                            }
                            DisclosureGroup("展开本次对照记录") {
                                Text("单个区域只记录局部字样，优惠是否适用请看综合提示和原图。记录可能含候选单价。").font(.footnote)
                                Text(verbatim: snap.receipt(firstTime: firstTime, forced: forcePaired)).font(.system(.caption, design: .monospaced)).textSelection(.enabled)
                            }
                        }
                    }
                    Text("请对照原图检查说话者、否定、计费单位和收款方。未识别出风险也不能证明安全。")
                        .font(.footnote)
                }.padding()
            }
            .navigationTitle("天眼 · R11.3 本地研究")
            .navigationBarTitleDisplayMode(.inline)
            .overlay {
                if scenePhase != .active {
                    Color(uiColor: .systemBackground).ignoresSafeArea()
                        .overlay(Text("已遮挡本次核对内容"))
                }
            }
            .onChange(of: scenePhase) { phase in
                if phase == .background { clearSession() }
            }
            .onDisappear { clearSession() }
            .onChange(of:selected) { value in
                token = UUID()
                result = nil
                firstTime = nil
                if value != nil { status = "先别确认或继续发送，正在读取整图…" }
            }
            .task(id:current) {
                guard scenePhase != .background, let chosen = selected else { return }
                do {
                    let started = ProcessInfo.processInfo.systemUptime
                    guard let data = try await chosen.loadTransferable(type:Data.self)
                    else { throw Failure.badImage }
                    try Task.checkCancellation()
                    try await reader.analyze(data, started: started, forcePaired: forcePaired) { snap in
                        guard scenePhase != .background, token == current, chosen == selected, !Task.isCancelled else { return }
                        if snap.broad == nil { firstTime = snap.elapsed }
                        result = snap
                        if snap.final == nil {
                            status = snap.attemptedFine ? "正在补读收费小字，请先暂停操作…" : "初读待复核，分区识别中…"
                        } else if snap.lines.first == 0 || snap.final?.code == "INVALID" {
                            status = "整图识别不完整，无法核实局部文字。请直接核对原图。"
                        } else {
                            status = "识别结束，仍需核对原图。"
                        }
                    }
                } catch {
                    guard token == current, chosen == selected, !Task.isCancelled else { return }
                    status = result == nil ? "识别未完成。请暂停付款，核对图片格式、方向与本地资源。" : "分区识别失败。只保留上一次提示，暂停操作并人工核对原图。"
                }
            }
        }
    }
}
@main struct TianyanMobileResearch: App {
    var body: some Scene { WindowGroup { ScanView() } }
}
