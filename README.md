# GiangLab

Trang giới thiệu các ứng dụng GiangOS, công cụ Autodesk và dịch vụ phát triển phần mềm. GitHub Pages phục vụ trực tiếp HTML, CSS và JavaScript. Trang dùng ES modules gốc của trình duyệt và tải three.js r128 cùng OrbitControls từ CDN.

## Chạy trên máy

Chạy lệnh sau từ thư mục gốc của dự án.

```sh
python -m http.server 8765
```

Mở [http://localhost:8765/](http://localhost:8765/) trong trình duyệt.

## Cấu trúc thư mục

| Đường dẫn | Nội dung |
| --- | --- |
| `index.html` | Markup, nội dung tiếng Việt và các liên kết CSS, JavaScript |
| `cv.html` | CV Việt, Anh, Nhật với tám cảnh 3D tương tác |
| `css/` | Kiểu dùng chung, bố cục, thành phần, từng khu vực và hiệu ứng |
| `js/main.js` | Thứ tự khởi tạo các tính năng |
| `js/core/` | Cấu hình, ngôn ngữ, bộ tải trang và giao diện ngày/đêm |
| `js/data/` | Danh sách ứng dụng và từ điển |
| `js/three/` | Hero, câu chuyện 3D, Autodesk Lab và hàm dựng cảnh dùng chung |
| `js/ui/` | GiangOS, chế độ CAD, dock liên hệ và hiệu ứng |
| `assets/` | Ảnh và biểu tượng |

## Thêm app vào GiangOS

Thêm một mục vào `APPS` trong `js/data/apps.js`, với `id` duy nhất. Dùng mục hiện có làm mẫu cho tên, trạng thái, ảnh, mô tả, điểm nổi bật và liên kết. Đặt `shot: null` nếu chưa có ảnh chụp màn hình.

## Thêm công cụ Autodesk

Thêm một mục `.tool` vào danh sách `.tools` trong phần `#autodesk` của `index.html` theo mẫu hiện có. Đặt khóa `data-i18n` riêng cho nội dung cần dịch và thêm bản dịch tương ứng vào các từ điển.

## Playground

Mở [Playground](playground.html) để chơi Nối hình, Kỹ sư chạy, Nối ống hoặc đổi đơn vị Revit. Nối ống có 10 cấp mở lần lượt khi cấp nước cho tất cả đầu phun. Trình duyệt chỉ tải module của trò đang được chọn khi khu vực chơi vào vùng hiển thị. Để thêm trò chơi, tạo module trong `js/play/`, đăng ký hàm tải module trong `js/ui/playground.js`, thêm pane và thẻ có cùng `data-pane` trong `playground.html`, rồi bổ sung khóa vào ba từ điển trong `js/data/`.

## Thêm ngôn ngữ

Tạo từ điển `js/data/dict-<mã-ngôn-ngữ>.js` theo mẫu tiếng Anh hoặc tiếng Nhật, rồi nhập và đăng ký từ điển trong `js/core/i18n.js`. Thêm nút `data-lang` có cùng mã vào nhóm `.lang` trong `index.html`. Bổ sung bản dịch trong danh sách ứng dụng và vùng About, rồi cập nhật bảng locale của đồng hồ trong `js/ui/giangos.js`.

## Triển khai

Đẩy các tệp của trang lên nhánh `main` của repo GitHub Pages để xuất bản. [GiangLab trên GitHub Pages](https://truonggiangg.github.io/)

## Mô hình PCCC 3D

- Dữ liệu: `data/pccc-model.json` (hình học đã xuất từ Revit, đơn vị mét, trục Y hướng lên). Chỉ chứa hình học và thông số kỹ thuật, không có tên dự án hay khách hàng.
- Viewer: `js/three/pccc-viewer.js` (class `PcccViewer`), style ở `css/sections/pccc-viewer.css`, markup `#pcccView` trong mục Autodesk.
- Muốn đổi model: xuất lại dữ liệu từ Revit rồi thay `data/pccc-model.json`; số lượng từng lớp hiển thị nằm trong `#renderLabels()`.

## Bộ đếm lượt xem

Chân trang hiện số lượt xem thật từ [Abacus](https://abacus.jasoncameron.dev), namespace `truonggiangg-github-io`, key `site`. Lần tải đầu mỗi phiên tab gọi `/hit` (tăng 1), các lần tải lại trong cùng phiên chỉ gọi `/get`; mở tab mới tính là lượt mới nên đây là lượt truy cập chứ không phải người duy nhất. Chạy trên localhost không đếm. Số bắt đầu từ 01, hiện ngay khi có lượt đầu tiên, và ai gọi URL `/hit` cũng làm tăng được nên chỉ mang tính tham khảo.
