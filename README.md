# Furniture Tech EN

Tiếng Anh kỹ thuật tủ bếp Mỹ cho đội kỹ thuật: 78 buổi, 6 tháng, nghe – nói – đọc – viết.
Bản web riêng (PWA), cài được lên màn hình chính iPhone/Android, micro chấm điểm phát âm bằng nhận giọng nói của trình duyệt.

## Cài lên điện thoại
- **iPhone:** mở link bằng **Safari** → nút **Chia sẻ** → **Thêm vào MH chính**.
- **Android:** mở bằng **Chrome** → menu ⋮ → **Cài đặt ứng dụng** (hoặc Thêm vào màn hình chính).
- **Máy tính:** Chrome hoặc Edge → biểu tượng cài đặt ở thanh địa chỉ.

## Micro
- iPhone: Cài đặt → Siri → bật **Đọc chính tả**; Cài đặt → Safari → **Micrô → Cho phép**. Mở bằng Safari.
- Máy tính: cho phép micro khi trình duyệt hỏi (biểu tượng bên trái thanh địa chỉ → Micrô → Cho phép).

## Cấu trúc
| File | Vai trò |
|---|---|
| `index.html` | App (dựng từ mã nguồn bản claude.ai bằng `build.py`) |
| `firebase-shim.js` | Đăng nhập Google, lưu dữ liệu Firestore |
| `lessons.json`, `glossary.json` | 78 buổi học, 286 thuật ngữ có IPA |
| `firestore.rules` | Quy tắc bảo mật, dán vào Firebase → Firestore → Rules |
| `manifest.webmanifest`, `sw.js`, `icon-*.png` | Cài như app, chạy khi mạng yếu |

## Dữ liệu
- `team/config`: ngày bắt đầu khóa, trưởng nhóm (người đăng nhập đầu tiên).
- `members/{uid}`, `progress/{uid}`, `profiles/{uid}`: lịch học, tiến độ, tên hiển thị — cả nhóm xem, mỗi người chỉ ghi của mình.
- `data/users/{uid}/srs`: thẻ ôn tập riêng từng người.
- `guests/{id}`: tiến độ thành viên học không đăng nhập, trưởng nhóm nhập bằng mã.
