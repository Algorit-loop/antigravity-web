# antigravity-web

Dùng giao diện web của Antigravity (`agy`) trên máy chủ từ xa, thông qua đường dẫn `/proxy/<port>/` của code-server.

```
Trình duyệt → code-server (/proxy/18700/) → proxy.js (127.0.0.1:18700) → agy (127.0.0.1:18701)
```

## Yêu cầu

- `agy` tại `~/.gemini/bin/agy`
- Node.js
- code-server, có biến môi trường `VSCODE_PROXY_URI` (có sẵn trong terminal của code-server)

## Khởi động

```bash
./start.sh                 # workspace mặc định là $HOME
./start.sh ~/my-project    # hoặc chỉ định thư mục
```

Mở URL được in ra sau chữ `Open:`. Nếu đang chạy sẵn, `start.sh` sẽ tắt tiến trình cũ rồi chạy lại.

## Đăng nhập Google

Máy chủ không có trình duyệt nên cần làm thủ công:

1. Trên giao diện web, bấm **Continue with Google**.
2. Trong terminal, chạy `./login.sh`.
3. Mở link được in ra và đăng nhập.
4. Trình duyệt sẽ báo không tải được trang `localhost`. Đây là bình thường. Sao chép **toàn bộ địa chỉ** trên thanh địa chỉ, dán vào terminal rồi nhấn Enter.

Kết quả hiện ra dạng `agy replied HTTP <mã>`.

## Dừng

```bash
./stop.sh
```

## Các file

| File | Vai trò |
|---|---|
| `start.sh` | Chạy `agy` và proxy, in URL |
| `stop.sh` | Tắt cả hai |
| `login.sh` | Hoàn tất đăng nhập Google |
| `proxy.js` | Sửa đường dẫn HTTP và WebSocket để web chạy được dưới `/proxy/18700/` |
| `bin/xdg-open` | Thay cho trình duyệt: ghi link đăng nhập vào `login-url.txt` |

Khi chạy sẽ sinh thêm `agy.log`, `proxy.log`, `agy.pid`, `proxy.pid` và `login-url.txt`.

## Xử lý lỗi

| Hiện tượng | Cách xử lý |
|---|---|
| `agy did not start` | Xem `agy.log` |
| `agy is not reachable` (HTTP 502) | `agy` đã dừng, chạy lại `./start.sh` |
| `VSCODE_PROXY_URI is not set` | Chạy trong terminal của code-server |
| `proxy did not start` | Xem `proxy.log`, thường do port 18700 đang bị chiếm |
| `Host or Origin not allowed` (HTTP 403) | Xem `proxy.log`, rồi chạy `ALLOWED_HOSTS=<tên-máy> ./start.sh` |
| `login.sh` báo bấm **Continue with Google** trước | Bấm nút trên web rồi chạy lại |

## Bảo mật

- URL in ra và `agy.log` chứa token đăng nhập. **Không chia sẻ** chúng.
- Không mở port `18700` hay `18701` ra Internet (ví dụ qua Cloudflare Tunnel).
- `agy` và proxy chỉ nên truy cập qua code-server đã có xác thực.
