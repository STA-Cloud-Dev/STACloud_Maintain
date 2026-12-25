# STA Cloud Status & Maintenance V2.0

Trang tĩnh tại https://maintain.stacloud.eu.cc/ chạy trên GitHub Pages. Không cần API, token hay VPS.

## Cập nhật trạng thái

1. Mở [docs/maintenance.json](https://github.com/STA-Cloud-Dev/STACloud_Maintain/edit/main/docs/maintenance.json) trên nhánh `main`.
2. Sửa trạng thái tổng thể và từng dịch vụ, lưu commit lên `main`. File công khai, chỉ ghi thông tin dành cho khách hàng.
3. Kiểm tra [Actions](https://github.com/STA-Cloud-Dev/STACloud_Maintain/actions). Workflow kiểm tra cấu hình trước khi phát hành thư mục `docs/`. Nếu lỗi, sửa JSON và push lại.

Sau khi Actions triển khai thành công, trang đang mở đọc `maintenance.json` trên GitHub Pages mỗi 30 giây, khi quay lại tab hoặc khi bấm **Kiểm tra lại**. Bộ nhớ đệm GitHub có thể làm thay đổi xuất hiện muộn hơn. Nếu không đọc được Pages khi mở, trang dùng bản GitHub Raw và cảnh báo. Nếu đã nhận dữ liệu trực tiếp, trang giữ bản hợp lệ gần nhất khi gặp lỗi. Trạng thái do quản trị viên khai báo, trang không thăm dò máy chủ.

| Giá trị | Ý nghĩa |
| --- | --- |
| `operational` | Hoạt động |
| `maintenance` | Đang bảo trì |
| `degraded` | Hiệu năng giảm |
| `outage` | Gián đoạn |
| `unknown` | Chưa xác định |

Ví dụ khi bảo trì (thay thời gian và tình trạng bằng thông tin thực tế)

```json
{
  "status": "maintenance",
  "updatedAt": "2030-01-01T09:00:00+07:00",
  "eta": "2030-01-01T10:00:00+07:00",
  "autoRedirect": true,
  "message": {
    "vi": "Portal đang được nâng cấp.",
    "en": "The Portal is being upgraded."
  },
  "services": {
    "Website": "operational",
    "Portal": "maintenance",
    "Hosting": "operational",
    "Database": "unknown",
    "API": "unknown",
    "Billing": "unknown"
  },
  "timeline": [
    {
      "at": "2030-01-01T09:00:00+07:00",
      "vi": "Bắt đầu nâng cấp Portal.",
      "en": "Portal upgrade started."
    }
  ]
}
```

- Giữ đủ các trường. Có thể thêm, bớt dịch vụ, giữ nguyên tên `Portal`. Nhật ký sắp xếp mới nhất trước. Dùng `[]` khi chưa có mục nào.
- `message: null` dùng nội dung mặc định. `eta` và `updatedAt` nhận `null` hoặc giờ ISO có múi giờ như mẫu. Hết giờ dự kiến không tự đổi trạng thái.
- Khi hoàn tất, đổi `status`, `services.Portal` và các dịch vụ đã khôi phục thành `operational`, đặt `eta` và `message` về `null`, cập nhật nhật ký và `updatedAt`.
- Nếu `autoRedirect` là `true`, tab đang hiển thị chuyển tới Portal sau 5 giây khi trạng thái tổng chuyển từ bảo trì, gián đoạn hoặc suy giảm sang hoạt động và Portal cũng hoạt động. Có thể hủy. Mở trang đã hoạt động sẽ không tự chuyển. Thông báo chỉ hoạt động khi tab còn mở và trình duyệt cho phép.

## Kiểm tra trên máy

Chạy `npm run check` với Node.js 22+ và `npm run dev`, mở http://localhost:8080/. Local đọc trực tiếp file trong docs. Có thể dùng `go run .` với Go 1.22+. Font Be Vietnam Pro đi kèm giấy phép OFL trong docs/assets.
