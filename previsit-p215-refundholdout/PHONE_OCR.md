# P21.5 phone OCR fallback, isolated protocol
Date: 2026-12-29

Primary approach: iPhone Photos Live Text, use text copying only, no opening links or QR codes. Enable in Settings > General > Language & Region. Select a previously captured screenshot, copy visible text, inspect against image. Apple official guide: https://support.apple.com/zh-cn/120004 .

Optional Shortcuts route: use the share sheet to accept images from Photos, add local image text extraction if present on device, show the text, then save locally only if desired. The share-sheet routing is documented by Apple: https://support.apple.com/guide/shortcuts/receive-onscreen-items-apd350ce757a/ios . The exact action name, availability and offline behavior have not been verified on the user's iPhone. No running shortcut installed or remotely created. Airplane mode test with Wi-Fi separately disabled: use a non-sensitive screenshot already on device, compare text result with original; do not use Translate, Lookup, web requests, third-party OCR, payment or app registration. Native OCR route can be evaluated independently of this project's cloud executor.

Future local native code: Apple Vision RecognizeTextRequest supports language selection; accurate path and device revision govern language support, Chinese paired only with English, no Chinese customWords correction per https://developer.apple.com/documentation/vision/recognizing-text-in-images?changes=__7&language=objc . Actual native execution NOT DONE.

Acceptance: report original image count, text exact field match, missed fields, incorrect fields, role attribution, amounts and units, order ID linkage, untrusted/ambiguous evidence, receipt verified vs actual credit. First run seven already supplied complaint screenshots only as engineering comparison, then fresh consented screenshots as holdout. No original private image or payment identifier to public repository. Do not interpret OCR as verification of payment.
