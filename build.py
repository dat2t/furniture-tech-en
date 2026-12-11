#!/usr/bin/env python3
"""Dựng bản web riêng (PWA) từ mã nguồn app trên claude.ai.
Chạy: python3 build.py  -> ghi index.html, sao chép lessons.json, glossary.json."""
import shutil, pathlib, re
SRC = pathlib.Path('/home/user/shoptalk')
OUT = pathlib.Path(__file__).resolve().parent
s = (SRC/'index.html').read_text(encoding='utf8')

def R(a, b, cnt=1):
    global s
    n = s.count(a)
    assert n == cnt, (n, a[:90])
    s = s.replace(a, b)

# --- nội dung không còn phụ thuộc claude.ai ---
R('<meta name="claude:viewport-fit-sides" content="cover">\n', '')
R('''<p class="muted">Chia sẻ link trang này cho các thành viên với quyền <b>Contributor</b> (được tương tác), để họ lưu được tiến độ.</p>''',
  '''<p class="muted">Gửi link app cho thành viên. Họ bấm <b>Đăng nhập bằng Google</b> và chọn lịch là vào bảng nhóm.</p>
      ${window.__signOut ? `<p class="muted" style="font-size:13px">Đang đăng nhập: <b>${esc(window.__userEmail || "")}</b> · <button class="btn small" id="signOut">Đăng xuất</button></p>` : ""}''')
R('''  sv && sv.addEventListener("click", async () => {''', '''  const so = $("#signOut"); so && so.addEventListener("click", () => window.__signOut());
  sv && sv.addEventListener("click", async () => {''')
R('AI coach và micro cần đăng nhập Claude. ', 'Đăng nhập Google để lưu tiến độ lên mạng và hiện trong bảng nhóm. ')
# không có AI coach
R('function aiKind(s){ ', 'function aiKind(s){ if (window.__STANDALONE) return null; ')
R('return pre + `Ôn từ hay sai · 3 câu giao tiếp văn phòng · nghe · chép chính tả · ${AI_LABEL[ai]} · quiz`;',
  'return pre + `Ôn từ hay sai · 3 câu giao tiếp văn phòng · nghe · chép chính tả · nói theo${ai ? " · " + AI_LABEL[ai] : ""} · quiz`;')
R('if (ses.month <= 3 || ses.month === 6) steps.push({k:"shadow"', 'if (ses.month <= 3 || ses.month === 6 || window.__STANDALONE) steps.push({k:"shadow"')
# micro: chỉ có micro trình duyệt
R('function micAdvice(){\n', '''function micAdvice(){
  if (window.__STANDALONE){
    const ios = /iPhone|iPad/i.test(navigator.userAgent);
    return ios ? `<span><b>iPhone:</b> Cài đặt → <b>Siri</b> (Siri &amp; Đọc chính tả) → bật <b>Đọc chính tả</b>; Cài đặt → <b>Safari → Micrô → Cho phép</b>. Mở app bằng <b>Safari</b> (không mở trong app Google/Zalo), tải lại trang rồi bấm Thử lại micro.</span>`
      : `<span>Bấm biểu tượng bên trái thanh địa chỉ → <b>Micrô → Cho phép</b>, tải lại trang. Nên dùng <b>Chrome</b> hoặc <b>Edge</b>; trên iPhone dùng <b>Safari</b>.</span>`;
  }
''')
R('function micDiag(){ ', 'function micDiag(){ if (window.__STANDALONE) return `Micro trình duyệt: <b>${MIC_ST[S.mic.web] || S.mic.web}</b>`; ')
# micro trình duyệt bị chặn trên trang riêng: không có lý do "khung artifact"
R('const inFrame = (() => {', 'const inFrame = window.__STANDALONE ? false : (() => {')

R('const b = $("#modeBanner"); b.textContent = reason; b.hidden = false;', 'const b = $("#modeBanner"); b.textContent = reason; b.hidden = false; if (window.__signIn){ const k = document.createElement("button"); k.className = "btn small"; k.textContent = "Đăng nhập Google"; k.style.marginLeft = "8px"; k.addEventListener("click", window.__signIn); b.appendChild(k); }')
# --- khung trang + Firebase + lớp thay thế window.claude ---
HEAD = '''<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="description" content="Tiếng Anh kỹ thuật tủ bếp Mỹ cho đội kỹ thuật: 78 buổi, nghe – nói – đọc – viết.">
<meta name="theme-color" content="#3A3285">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icon-192.png">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Furniture EN">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<script src="https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js"></script>
<script src="https://www.gstatic.com/firebasejs/10.12.2/firebase-auth-compat.js"></script>
<script src="https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore-compat.js"></script>
<script src="firebase-shim.js"></script>
'''
s = HEAD + s.replace('<title>', '<title>', 1)
# đóng head trước nội dung trang
s = s.replace('</style>\n', '</style>\n</head>\n<body>\n', 1)
s += '''
<script>
if ("serviceWorker" in navigator) addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
</script>
</body>
</html>
'''
(OUT/'index.html').write_text(s, encoding='utf8')
for f in ('lessons.json', 'glossary.json'):
    shutil.copy(SRC/f, OUT/f)
print('built', len(s), 'bytes')
