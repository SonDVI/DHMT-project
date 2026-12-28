# Hướng dẫn thuyết trình project Steve đào đá

## 1. Giới thiệu và chạy demo

“Project mô phỏng Steve đào đá trong một cảnh 3D bằng Three.js. Nhóm tự ghép nhân vật từ các khối hộp và điều khiển chuyển động bằng các phép biến đổi hình học.”

Mở `index.html`, để cảnh chạy hết ba nhát đào, nhấn Space để dừng, kéo chuột để xem nhân vật từ góc khác. Nhấp đúp để về góc ban đầu rồi nhấn Space tiếp tục.

## 2. Phân chia HTML, CSS và JavaScript

- `index.html` tạo canvas, là vùng trình duyệt dùng để hiển thị cảnh.
- `styles.css` cho canvas phủ màn hình và đặt màu nền.
- `src/main.js` tạo bộ vẽ, cảnh, camera và gọi cập nhật mỗi khung hình.
- `src/models.js` dựng nhân vật và xử lý hoạt ảnh đào đá.
- `src/materials.js` tạo màu và texture pixel.
- `src/world.js` dựng phong cảnh và ánh sáng.

Khi chạy `npm.cmd run build`, công cụ esbuild gói các file nguồn cùng thư viện Three.js vào `dist/app.js`. HTML chỉ liên kết file này bằng thẻ `script`. Nhờ vậy có thể mở trang bằng nhấp đúp và chạy không cần mạng. Khi giải thích thuật toán, mở các file trong `src/`.

## 3. Nhân vật được tạo như thế nào?

Mở `createBox()` và `createSteve()` trong `src/models.js`.

Một bộ phận gồm `BoxGeometry` (hình học), vật liệu (màu/texture) và `Mesh` (vật thể được vẽ). Các khối dùng chung một hình hộp đơn vị rồi đổi kích thước:

```js
mesh.position.set(x, y, z);          // Tịnh tiến tâm khối.
mesh.scale.set(width, height, depth); // Co giãn thành bộ phận cần dựng.
```

Đầu, thân, tay, chân và giày đều được ghép bằng cách này. Đơn vị trong cảnh là quy ước; tảng đá có cạnh bằng 1, trục Y hướng lên và Steve nhìn về phía +X.

Không có file JSON chứa mô hình. Hai file `package*.json` chỉ ghi thông tin thư viện phục vụ npm. Mảng ký tự tạo khuôn mặt trong `materials.js` là dữ liệu pixel viết trực tiếp trong JavaScript, không phải mô hình 3D tải từ file.

## 4. Vì sao cúp chuyển động theo tay?

`Group` là nút cha gom các bộ phận. `createJoint()` tạo một Group ở vị trí khớp. Những vị trí bên dưới được tính tương đối với nút cha.

```text
Scene
├── Steve
│   ├── Chân và giày trái/phải
│   └── Hips (gốc xoay thân)
│       ├── Thân áo
│       ├── Neck → Head
│       ├── RightArm → tay phải
│       └── LeftArm → tay trái + Pickaxe → Tip
└── Rock → lớp vết nứt
```

Khi `Hips` xoay, đầu và hai tay đi theo. Khi `LeftArm` xoay, cúp đi theo tay. `Tip` đánh dấu mũi cúp để kiểm tra tiếp xúc với mặt đá. Hai chân nằm trực tiếp dưới `Steve`, nên không bị nâng lên khi thân nghiêng.

Các phép biến đổi chính là tịnh tiến (`position`), quay (`rotation`) và co giãn (`scale`). Góc quay dùng radian; `Math.PI / 2` tương ứng 90 độ.

## 5. Nhịp đào và hiệu ứng vỡ đá

Mở `update()` trong `src/models.js`. Hàm nhận thời gian đã chạy tính bằng giây rồi gọi ba bước:

1. `updatePose()` cập nhật thân, đầu, tay và cúp.
2. `updateRock()` cập nhật vết nứt, ẩn/hiện và kích thước đá.
3. `updateFragments()` làm mảnh đá bay ra rồi nhỏ dần.

`SWING_PERIOD = 1.2` là thời lượng mỗi nhịp. `IMPACT_TIME = 0.76` là thời điểm chạm đầu tiên. Các lần tiếp theo cách nhau 1,2 giây.

| Giá trị | Ý nghĩa |
| --- | --- |
| `hitIndex` | Chỉ số cú chạm, bắt đầu từ 0; trước cú đầu tiên là -1 |
| `hitInCycle = hitIndex % 3` | 0: nứt ít; 1: nứt nhiều; 2: vỡ |
| `timeSinceHit` | Số giây tính từ mốc chạm gần nhất |
| `raiseAmount` | Mức nâng cúp, dùng để tính các góc quay |

`smoothstep()` giúp nâng cúp và tái tạo đá một cách êm. Khi hạ cúp, tiến độ được bình phương để cúp hạ nhanh dần. Góc cúp còn được bù theo góc tay và thân để chạm đúng mặt đá. Sau nhát thứ ba, đá ẩn sau 0,025 giây, bắt đầu lớn trở lại ở giây 0,60 và hồi đủ ở giây 0,85 tính từ cú chạm.

Các mảnh đá dùng sin/cos để tỏa ra nhiều hướng, đồng thời thay đổi độ cao và nhỏ dần. Đây là chuyển động được mô phỏng bằng công thức; project không dùng bộ máy vật lý để tính lực va chạm.

## 6. Màu sắc, ánh sáng và phong cảnh

Trong `materials.js`, `createPixelMaterial()` ghi màu RGBA vào mảng byte rồi tạo `DataTexture`. `NearestFilter` giữ các ô pixel rõ nét. Mỗi ký tự trong khuôn mặt 8 × 8 quy định một màu hoặc nhóm màu tóc/da.

Trong `world.js`, `addDaylight()` tạo ánh sáng mặt trời, ánh sáng môi trường kiểu bán cầu, bầu trời và sương mù. `castShadow` cho vật thể đổ bóng; `receiveShadow` cho vật thể nhận bóng.

`addTree()` và `addFlower()` ghép các khối thành cây và hoa. Những khối tĩnh cùng vật liệu được gom vào `InstancedMesh` để giảm số lệnh vẽ. Mây dịch chuyển nhẹ theo hàm sin. Bộ sinh số ngẫu nhiên có seed cố định nên tải lại trang vẫn giữ bố cục và màu pixel như cũ.

## 7. Vòng lặp và tương tác

Trong `main.js`, `startAnimation()` sử dụng `renderer.setAnimationLoop()` để cập nhật và vẽ liên tục. Mỗi khung hình tính số giây vừa trôi qua, cộng vào thời gian cảnh nếu chưa tạm dừng, gọi cập nhật rồi vẽ bằng camera.

`OrbitControls` xử lý kéo chuột và cuộn để xoay/zoom quanh mục tiêu. `setupResize()` cập nhật kích thước bộ vẽ và tỷ lệ camera; màn hình dọc được nới góc nhìn để giữ cả nhân vật và tảng đá trong khung.

## 8. Các điểm nên nắm trước khi trình bày

- Phân biệt geometry, material, mesh và group.
- Chỉ ra phép tịnh tiến, quay, co giãn ngay trong mã nguồn.
- Giải thích quan hệ cha–con giữa thân, tay và cúp.
- Theo dõi được luồng `startScene → startAnimation → update`.
- Giải thích được đá vỡ theo nhịp thời gian; bài test kiểm tra mũi cúp chạm đúng đá, không phải thuật toán va chạm chạy trong cảnh.
- Sửa JavaScript trong `src/`, chạy build rồi tải lại trang để thấy thay đổi.
