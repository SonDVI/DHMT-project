# Steve đào đá · Three.js

Cảnh Steve dùng tay trái đào đá: đá nứt sau hai nhát đầu, vỡ ở nhát thứ ba rồi xuất hiện lại. Nhân vật, cúp và phong cảnh được dựng trực tiếp bằng JavaScript và các khối hình học, **không dùng file JSON để tạo nhân vật**.

## Mở project

Mở **index.html** bằng Chrome hoặc Edge có WebGL 2. Bản đã build chạy ngoại tuyến, không cần cài Node.js để xem. Khi chép sang máy khác, giữ cả thư mục project, đặc biệt là `index.html`, `styles.css` và `dist/`.

| Thao tác | Kết quả |
| --- | --- |
| Kéo chuột | Xoay góc nhìn quanh Steve |
| Cuộn chuột | Thu phóng |
| Nhấp đúp | Trở về góc ban đầu |
| Phím cách | Tạm dừng hoặc tiếp tục |

## Cấu trúc dễ đọc

| File | Nhiệm vụ |
| --- | --- |
| `index.html` | Khung trang, canvas và liên kết tới CSS/JS; không nhúng mã JavaScript |
| `styles.css` | Màu nền, kích thước canvas và kiểu thông báo |
| `src/main.js` | Khởi tạo cảnh, camera, thao tác chuột và vòng lặp vẽ |
| `src/models.js` | Ghép Steve, cúp, đá; cập nhật tư thế, vết nứt và mảnh đá |
| `src/materials.js` | Màu, mặt Steve và texture pixel được vẽ bằng mã |
| `src/world.js` | Ánh sáng, bầu trời, mặt đất, cây, hoa, cỏ và mây |
| `build.js` | Gói mã nguồn cùng Three.js để mở trang ngoại tuyến |
| `dist/app.js` | File tự sinh khi build; chứa cả thư viện, không phải file để sửa/thuyết trình |
| `test/scene.js` | Kiểm tra cúp chạm đá, chân chạm đất, đá hồi và vật liệu |

`package.json` và `package-lock.json` chỉ quản lý thư viện và lệnh npm, không chứa mô hình nhân vật. Cảnh không tải mô hình, ảnh hay JSON từ mạng.

## Sửa mã rồi chạy lại

Cài Node.js nếu cần sửa JavaScript. Mở PowerShell trong thư mục này và chạy:

```powershell
npm.cmd ci
npm.cmd test
npm.cmd run build
```

`npm.cmd ci` cần mạng ở lần cài đầu. Sau khi sửa `src/*.js`, chạy lại `npm.cmd test` và `npm.cmd run build`, rồi tải lại `index.html`. Sửa HTML hoặc CSS thì chỉ cần tải lại trang. Build chỉ tạo file trong `dist/`, không ghi đè HTML/CSS.

## Đọc code để thuyết trình

Bắt đầu ở `startScene()` trong `src/main.js`, sau đó xem `createSteve()` và `update()` trong `src/models.js`. Các hàm đã có chú thích tiếng Việt. Xem [HUONG_DAN_THUYET_TRINH.md](HUONG_DAN_THUYET_TRINH.md) để theo dõi cây khớp, công thức chuyển động và gợi ý trình bày.

## Đối chiếu với bản gốc

Bản chỉnh sửa giữ nguyên kích thước, màu sắc, bố cục, ánh sáng và nhịp đào. Đã kiểm tra bộ test gốc, đối chiếu dữ liệu cảnh tại 865 thời điểm trong 7,2 giây và so ảnh Chrome ở kích thước 1280 × 720 và 390 × 844. Ảnh ở thời điểm kiểm tra giống bản gốc; các thao tác xoay, zoom, đặt lại camera và tạm dừng/tiếp tục đều hoạt động khi mở ngoại tuyến.
