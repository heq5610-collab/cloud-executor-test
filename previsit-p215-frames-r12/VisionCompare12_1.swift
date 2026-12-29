// Independent iOS 16+ SwiftUI research target, Swift 5.9, one redacted local photo.
// Bundle the exact bytes of Phone12_1.js renamed PhoneCore.txt in Copy Bundle Resources.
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
    let bandOnly: String
    let bandReadable: Int
    let bandFlags: [String]
    let wholeCue: String
    let review: Bool
    let message: String
    let action: String
    let bands: [String]
    let rate: Int? // Roses per reply only
}

private struct Snapshot: Sendable {
    let latest: Verdict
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
            let candidate: String
            if !lines.contains(where: { $0 < 0 }), let current = final?.rate, v.rate == current {
                candidate = String(current)
            } else { candidate = "?" }
            let cost = ms.map { String($0) } ?? "?"
            return "\(key) \(v.code) bandsOnly=\(v.bandOnly) readableBands=\(v.bandReadable) roses=\(candidate) cumulativeMs=\(cost) flags=\(v.flags.joined(separator: "|"))"
        }
        let complete = whole.code != "INVALID" && final != nil && attemptedFine &&
            lines.count == 6 && (final?.observations.count ?? 0) == 6
        let state: String
        if lines.contains(where: { $0 < 0 }) {
            state = "PARTIAL_ERROR"
        } else if whole.code == "INVALID" {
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
        let valid = complete && lines.allSatisfy({ $0 > 0 }) &&
            !(final?.observations.contains("SKIPPED") ?? true) &&
            !(final?.observations.contains("EMPTY") ?? true)
        let combined = final != nil && !attemptedFine ? "combined SAME_AS_BROAD" : stage("combined", final, elapsed)
        var summary = ["R12.1 requested=\(forced ? "paired" : "auto") actual=\(state) MANUAL_CHECK_REQUIRED",
                       "allStreamsReadable=\(valid) totalMs=\(elapsed)",
                       stage("whole", whole, firstTime), stage("whole+3", broad, broadTime), combined]
        let notes = latest.observations
        let slots = ["full", "top", "center", "bottom", "fineTop", "fineMid"]
        for i in slots.indices {
            if i >= lines.count {
                summary.append(slots[i] + " NOT_RUN")
            } else if lines[i] < 0 {
                summary.append(slots[i] + (lines[i] == -2 ? " CLASSIFY_ERROR" : " OCR_ERROR"))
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
        guard digest == "cb8afbdcbfc78c481f77142e63d18b400987ff9b82feffce02f5baa4040ae7f1",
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
        var js = try script()
        // Negative count is a failed request. A blank OCR output is zero.
        // Do not send error strings into the semantic classifier.
        var texts = [String:String]()
        var counts: [Int] = []
        var whole: Verdict?
        var broad: Verdict?
        var broadTime: Int?
        var needFine = forcePaired
        let areas: [(String, Int, Int)] = [
            ("full",0,100), ("top",0,42), ("center",28,76),
            ("bottom",56,100), ("fineTop",12,29), ("fineMid",54,72)
        ]
        for (idx, area) in areas.enumerated() {
            try Task.checkCancellation()
            if idx >= 4 && !needFine { break }
            let (key, low, high) = area
            do {
                let cg: CGImage
                if idx == 0 {
                    cg = image
                } else {
                    let y = h * low / 100, end = (h * high + 99) / 100
                    let rect = CGRect(x:0, y:CGFloat(y), width:CGFloat(w), height:CGFloat(end-y))
                    guard let cut = image.cropping(to: rect) else { throw Failure.crop }
                    cg = cut
                }
                let rows = try recognize(cg)
                counts.append(rows.count)
                texts[key] = rows.joined(separator:"\n")
            } catch is CancellationError {
                throw CancellationError()
            } catch {
                counts.append(-1)
                texts[key] = ""
            }
            try Task.checkCancellation()
            let v: Verdict
            do {
                v = try classify(js, texts)
            } catch {
                // Quarantine this new slot. Reset JS exceptions. Never retry the
                // failed text or include it in subsequent classifications.
                if counts[idx] >= 0 { counts[idx] = -2 }
                texts[key] = ""
                js = try script()
                v = try classify(js, texts)
            }
            let now = Int((ProcessInfo.processInfo.systemUptime - started) * 1000)
            if idx == 0 { whole = v }
            guard let first = whole else { throw Failure.result }
            if idx == 3 {
                broad = v
                broadTime = now
                needFine = forcePaired || counts.contains(where: { $0 < 0 }) || [first,v].contains { v in
                    v.code == "INVALID" || v.code == "CHECK_RATE" ||
                    v.flags.contains("UNSURE_DIGITS") || v.flags.contains("BENEFIT_UNCONFIRMED") ||
                    v.flags.contains("CHECK_CHAT_PRICE") && (v.rate == nil ||
                        !v.flags.contains("MUTUAL_EXEMPT") || !v.flags.contains("VOUCHER_FIRST"))
                }
            }
            let done = idx == 5 || (idx == 3 && !needFine)
            try Task.checkCancellation()
            await update(Snapshot(latest:v, whole:first, broad:broad, broadTime:broadTime, attemptedFine:idx >= 4,
                                  final:done ? v : nil, elapsed:now, lines:counts))
        }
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
    private func prompt(_ snap: Snapshot) -> String {
        let v = snap.latest
        if snap.final != nil && !snap.lines.contains(where: { $0 < 0 }) { return v.message }
        var notes = ["先别确认支付、送礼或继续发送。初读数字暂不采用。"]
        if snap.lines.contains(where: { $0 < 0 }) { notes.append("部分区域读取或判读失败，请看原图。") }
        if [v.code, v.wholeCue].contains("GIFT_PRESSURE") {
            notes.append("留意感情施压，不要为证明心意而花钱。")
        }
        if [v.code, v.bandOnly].contains("PRIVATE_CONDITION") {
            notes.append("核实消费与私人联系是否真的挂钩，留意谁在说话。")
        }
        if [v.code, v.bandOnly].contains("BEFORE_CONFIRM") || v.bandFlags.contains("TOPUP") {
            notes.append("看到付款相关线索，请先核对商户、服务及是否另收费。")
        }
        if v.flags.contains("FIRST_OFFER") || v.bandFlags.contains("FIRST_OFFER") {
            notes.append("首充提示无法证明已付款或邀请必须付费。")
        }
        return notes.joined(separator:"\n")
    }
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
                        let v = snap.latest
                        Text(v.action).font(.headline)
                        Text(prompt(snap)).padding().background(Color.orange.opacity(0.13))
                            .clipShape(RoundedRectangle(cornerRadius: 14))
                        if snap.lines.count > 1 {
                            Text("只看分区  \(v.bandOnly)  可读 \(v.bandReadable) 区").font(.footnote)
                            Text("分区可能缺少否定和上下文，仅供对照。").font(.caption)
                        }
                        Divider()
                        Text("整图初读  \(snap.whole.action)  \(firstTime ?? snap.elapsed) ms")
                        if let b = snap.broad {
                            Text("三带复核  \(b.action)  累计 \(snap.broadTime ?? snap.elapsed) ms")
                        }
                        if let final = snap.final {
                            Text("综合复核  \(final.action)  累计 \(snap.elapsed) ms")
                            let names = ["顶部","中部","底部","费用小字","输入区小字"]
                            let n = min(final.bands.count, min(max(0, snap.lines.count - 1), names.count))
                            ForEach(0..<n, id:\.self) { i in
                                if snap.lines[i+1] < 0 {
                                    Text(names[i] + "  识别失败")
                                } else {
                                    Text("\(names[i])  \(final.bands[i])  \(snap.lines[i+1]) 行")
                                }
                            }
                            Text(snap.attemptedFine ? "已追加两处小字识别" : "未追加小字识别")
                            if !snap.lines.contains(where: { $0 < 0 }) && final.flags.contains("CHECK_CHAT_PRICE") {
                                Text("计费信息核对").font(.headline)
                                Text(final.rate == nil ? "逐条单价待核" : "读到逐条单价候选")
                                Text(final.flags.contains("VOUCHER_FIRST") ? "读到优先抵券" : "抵券范围待核")
                                Text(final.flags.contains("MUTUAL_EXEMPT") ? "读到互关后免费" : "互关后费用待核")
                            }
                            if final.review || final.code == "INVALID" || final.code == "NO_SIGNAL" || snap.lines.contains(where: { $0 <= 0 }) {
                                Text("请人工看原图，留意断行、缺字或空白区域。").bold()
                            }
                            if final.rate != snap.whole.rate {
                                Text("两次读取的费率信息不同，请在原图逐字核实。")
                            }
                        }
                        DisclosureGroup("展开本次对照记录") {
                            Text("单个区域只记录局部字样，优惠是否适用请看综合提示和原图。记录可能含候选单价。").font(.footnote)
                            Text(verbatim: snap.receipt(firstTime: firstTime, forced: forcePaired)).font(.system(.caption, design: .monospaced)).textSelection(.enabled)
                        }
                    }
                    Text("请对照原图检查说话者、否定、计费单位和收款方。未识别出风险也不能证明安全。")
                        .font(.footnote)
                }.padding()
            }
            .navigationTitle("天眼 · R12.1 本地研究 · 修订版")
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
                        if snap.lines.count == 1 { firstTime = snap.elapsed }
                        result = snap
                        if snap.final == nil {
                            status = snap.attemptedFine ? "正在补读收费小字，请先暂停操作…" : "初读待复核，分区识别中…"
                        } else if snap.lines.contains(where: { $0 < 0 }) {
                            status = "部分识别失败，其他区已保留，请核对原图。"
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
