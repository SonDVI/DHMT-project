# Steve đào đá · Three.js

Mở **index.html** bằng Chrome hoặc Edge có WebGL 2. Cảnh chạy ngoại tuyến. Steve giơ cúp bằng tay trái, đá nứt dần, vỡ ở nhát thứ ba rồi xuất hiện lại.

| Thao tác | Kết quả |
| --- | --- |
| Kéo chuột | Xoay góc nhìn quanh Steve |
| Cuộn chuột | Thu phóng |
| Nhấp đúp | Trở về góc ban đầu |
| Phím cách | Tạm dừng hoặc tiếp tục |

## Đọc và sửa mã

1. Mở `src/main.js` để xem camera, vòng lặp và cách truyền thời gian vào cảnh.
2. Theo dõi chuỗi khớp `Steve → Hips → LeftArm → Pickaxe → Tip` trong `src/models.js`. Khi tay xoay, mũi cúp đi theo. Mỗi nhịp dài 1,2 giây và cúp chạm đá ở giây 0,76 của nhịp.
3. Xem `src/world.js` để chỉnh màu pixel, đèn, bóng, cây và mây. Mỗi cạnh khối đá dài 1 đơn vị. Trục Y hướng lên.

Để tạo lại trang sau khi sửa, mở PowerShell tại thư mục chứa `package.json`. Cần Node.js và mạng khi cài các gói lần đầu.

```powershell
npm.cmd ci
npm.cmd test
npm.cmd run build
```

Lần sau chỉ cần chạy lại hai lệnh cuối và tải lại trang. Bài kiểm tra trong `test/scene.js` đo tiếp xúc của cúp, chân chạm đất, độ che mắt, thời điểm đá hồi và vật liệu. Kiểm tra hình ảnh bằng cách mở trang, nhấn phím cách giữa nhịp đào rồi kéo để xem từ góc khác.

## Bốn agent của dự án

Mở thư mục `steve-mining` trong Codex. Các tệp vai trò nằm trong `.codex/agents/`. Để tiếp tục cùng nhóm, có thể dùng yêu cầu sau.

> Hãy giữ vai trò supervisor, gọi models, lookdev và qa. Cùng chốt cách xử lý trước khi sửa. Giao models phần nhân vật và chuyển động, lookdev phần vật liệu và ánh sáng. Yêu cầu qa báo lỗi cho cả hai rồi kiểm tra lại sau khi sửa.
