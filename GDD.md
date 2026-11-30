TÓM TẮT DỰ ÁN GAME (GAME DESIGN DOCUMENT)



1\. Tổng quan:



Thể loại: Web Game 2D Top-down (HTML5 Canvas + JS thuần).



Định hướng: Instanced Sandbox MMO + Nông trại thư giãn.



Đồ họa: Pixel Art (Dùng Sprite sheet và ảnh tĩnh rời rạc).



2\. Tiến độ hiện tại:

Đã hoàn thành Giai đoạn 1 (Whiteboxing). Code đang có:



Di chuyển WASD có Camera bám theo.



Thuật toán va chạm (Collision AABB) với vật thể.



Túi đồ (Inventory) và tương tác thu thập Gỗ, Đá, Thịt heo.



Quản lý Scene (Chuyển map giữa 'Nhà' và 'Rừng' qua Cổng dịch chuyển).



Tính năng xây Lò Rèn ở Nhà tốn tài nguyên.



Trí tuệ nhân tạo cơ bản (AI Heo rừng đi lăng xăng).



3\. Quy tắc Code (Dành cho AI Antigravity):



KHÔNG tự ý thay đổi thuật toán Va chạm và Di chuyển trừ khi tôi yêu cầu.



Luôn ưu tiên viết code gọn gàng, chia module rõ ràng (nếu tách file thì phải hướng dẫn tôi cách link file).



Không bịa ra tên file ảnh nếu tôi chưa cung cấp trong thư mục assets.



Khi cập nhật tính năng mới, chỉ cần sửa/thêm vào đúng hàm liên quan, đảm bảo không làm sập logic cũ.

---

4\. Quy chuẩn Server & Hệ thống Linh Thú (Dành cho mọi nhánh):

- **Server duy nhất:** `http://localhost:3000/` (chạy qua `npm run dev` — Vite). Không mở thêm server phụ ở cổng `8080` hay tạo trang HTML rời.
- **Nguồn dữ liệu Linh Thú duy nhất:**
  - Danh sách & chỉ số Linh Thú: `scripts/linh-thu/registry.js`
  - Kho chiêu thức dùng chung (`ATK` / `SP.ATK` / `STATUS`): `scripts/linh-thu/shared-moves.js`
  - Engine Soft-Mesh 20-Frame: `scripts/linh-thu/linh-thu-rig-engine.js`
  - Tích hợp Game + Từ điển Preview: `scripts/linh-thu-system.js` (nạp trong `index.html`)
  - Ảnh gốc sạch nền 32-bit: `public/linh-thu/<id>/base.png`


