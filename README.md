# Soi Form — bản web

App soi form tập luyện, đóng gói thành web tĩnh. Không backend, không build, không cần cài gì. Bỏ nguyên thư mục này lên một host tĩnh là chạy.

## Trong thư mục có gì

| File | Vai trò |
| --- | --- |
| `index.html` | Toàn bộ app (một file, ~100 KB). Camera + MediaPipe Pose chạy trong trình duyệt. |
| `manifest.webmanifest` | Khai báo PWA: tên, màu, icon, mở toàn màn hình khi cài. |
| `sw.js` | Service worker: cache app shell + thư viện MediaPipe và model, để mở lại nhanh và chạy được khi mạng yếu. |
| `icon-192.png`, `icon-512.png`, `icon-maskable-512.png` | Icon PWA (maskable cho Android). |
| `apple-touch-icon-180.png` | Icon khi thêm vào màn hình chính trên iPhone/iPad. |
| `favicon-32.png` | Favicon tab trình duyệt. |
| `install.html` | Trang hướng dẫn cài PWA cho người dùng (tiếng Việt). |
| `README.md` | File này. |

## Ba điều kiện bắt buộc của host

1. **HTTPS.** Trình duyệt chỉ cho mở camera (`getUserMedia`) trên HTTPS hoặc `localhost`. Mở bằng `http://` hay bằng file trong máy thì nút "Bật camera" sẽ báo lỗi.
2. **Host tĩnh, không rewrite lung tung.** `index.html` phải nằm ở đúng đường dẫn được mở, và `sw.js` phải trả về đúng file đó với `Content-Type: application/javascript` (mọi host dưới đây làm đúng mặc định).
3. **Ra được 2 domain CDN.** App tải thư viện MediaPipe từ `cdn.jsdelivr.net` và model pose từ `storage.googleapis.com`. Mạng công ty hay mạng trường chặn hai domain này thì app đứng ở dòng "đang tải model".

## Cách deploy

### Cách 1 — GitHub Pages (đang dùng)

Repo public, bật Pages từ nhánh `main`, thư mục gốc. Mã nguồn công khai, ai cũng xem được.

1. Tạo repo public tên `soiform` (org `soiform` hoặc tài khoản cá nhân).
2. Upload toàn bộ file trong thư mục này lên nhánh `main`, **để phẳng ở thư mục gốc**, không bỏ vào thư mục con.
3. Vào **Settings → Pages → Build and deployment → Source: Deploy from a branch**, chọn **Branch: `main`**, **Folder: `/ (root)`**, bấm **Save**.
4. Đợi 1–2 phút, link có dạng `https://<tài-khoản>.github.io/soiform/`. Mở link, thấy trang chọn bài là xong.
5. Trang hướng dẫn cài: `https://<tài-khoản>.github.io/soiform/install.html`.

Lưu ý GitHub Pages: cache CDN khoảng 10 phút, nên bản mới có thể chậm hiện. Muốn thấy ngay thì mở link kèm `?v=2` hoặc xoá cache trang.

### Cách 2 — Netlify Drop

1. Vào `app.netlify.com/drop`.
2. Kéo nguyên thư mục này vào khung. Xong là có link `https://<tên-ngẫu-nhiên>.netlify.app`.
3. Muốn giữ link lâu dài thì đăng nhập (miễn phí) và claim site. Không cần thẻ.

### Cách 3 — Cloudflare Pages

1. `dash.cloudflare.com` → Workers & Pages → Create → Pages → Upload assets.
2. Kéo thư mục vào, đặt tên project. Link `https://<project>.pages.dev`.

Cả ba đều miễn phí ở mức dùng này. Không cần domain riêng.

## Cập nhật bản mới

1. Thay `index.html` (hoặc file nào đổi) trong repo.
2. Mở `sw.js`, đổi `const VERSION = 'soiform-1';` thành số lớn hơn (ví dụ `soiform-2`). Việc này xoá cache cũ của người đã mở app, để họ nhận bản mới thay vì bản trong cache.
3. Người dùng mở lại app 1–2 lần là có bản mới. Không cần họ cài lại.

## Kiểm tra sau khi deploy

1. Mở link trên điện thoại, bấm **Bật camera**, cho phép quyền camera. Video lên, khung xương vẽ theo người là đúng.
2. Chrome desktop: **DevTools → Application**. Tab **Manifest** phải hiện tên "Soi Form" và 3 icon; tab **Service Workers** phải có `sw.js` trạng thái *activated*.
3. Tab **Cache Storage** sau lần chấm đầu tiên phải có 2 cache: `soiform-1-shell` và `soiform-1-lib` (cache thứ hai chứa model ~9 MB).
4. Cài thử: Chrome có icon cài ở thanh địa chỉ; Android có "Thêm vào màn hình chính"; iPhone dùng Safari → Chia sẻ → Thêm vào MH chính.

## Lỗi thường gặp

- **"Bật camera" báo lỗi / không hiện prompt quyền.** Đang mở bằng `http://` hoặc bằng file trong máy, hoặc quyền camera của trang đã bị chặn trước đó. Mở bằng `https://`, vào phần cài đặt site của trình duyệt để cấp lại quyền.
- **Đứng ở "đang tải model".** Mạng không ra được `cdn.jsdelivr.net` hoặc `storage.googleapis.com`. Thử 4G thay vì wifi công ty.
- **iPhone: camera không lên trong app đã cài ra màn hình chính.** Mở lại link bằng Safari. iOS đôi khi chặn camera ở chế độ app cài.
- **Máy chạy giật, chỉ 1–2 khung/giây.** Máy yếu GPU; app tự chuyển sang CPU sau vài giây nhưng sẽ chậm hơn. Đóng bớt tab khác.
- **Sửa file mà mở lên vẫn thấy bản cũ.** Service worker đang trả bản cache. Đổi `VERSION` trong `sw.js`, hoặc DevTools → Application → Service Workers → Unregister rồi tải lại.

## Dữ liệu người dùng

Hiện tại mọi thứ nằm trên máy người dùng: video chỉ xử lý trong trình duyệt, không gửi lên server; điểm từng rep trong phiên không được lưu lại sau khi đóng tab; chỉ "rep chuẩn" (rep điểm cao nhất) được lưu trong `localStorage` theo từng nhóm bài, khoá `soiform.ghost.v2.<group>`. Xoá dữ liệu trang là mất. Chưa có đăng nhập, chưa đồng bộ giữa các máy — phần đó là việc riêng, làm sau.
