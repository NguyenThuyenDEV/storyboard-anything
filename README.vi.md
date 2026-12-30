# storyboard-anything

[English](README.md) | **Tiếng Việt**

**Viết kịch bản khung hình, nhận video ngắn hoàn chỉnh. Nếu người xem không đọc kịp, máy báo lỗi thay vì xuất video hỏng.**

Dành cho lập trình viên, giáo viên và người làm kênh nhỏ muốn có video giải thích mà không cần mở phần mềm dựng. Bạn hoặc AI viết một tệp JSON; công cụ vẽ câu mở đầu, biểu đồ, danh sách, so sánh đúng/sai, tin nhắn, cửa sổ lệnh và phụ đề. Sau đó nó tự kiểm: chữ bị cắt, chồng nhau, quá nhỏ, trôi quá nhanh, nháy hình, khung đen, âm lượng, và số liệu không ghi nguồn.

![Ba video dựng từ thư mục examples](assets/demo.gif)

*15 giây đầu của ba tệp trong [`examples/`](examples). Không dùng cảnh quay sẵn, không dùng AI tạo video, không chỉnh tay.*

## Cài đặt

Cần Node 22.12 trở lên, Chrome hoặc Edge, và ffmpeg (Windows: `winget install Gyan.FFmpeg`, macOS: `brew install ffmpeg`, Ubuntu: `sudo apt install ffmpeg`).

```bash
npx skills add NguyenThuyenDEV/storyboard-anything
```

hoặc gõ trong Claude Code:

```text
/plugin marketplace add NguyenThuyenDEV/storyboard-anything
/plugin install storyboard-anything@storyboard-anything
```

## Rồi nhờ AI

```text
Làm video dọc 20 giây: borrow và lend khác nhau thế nào, cho người Việt.
Biến README này thành video vuông.
Kiểm giúp final.mp4 trước khi mình đăng.
```

## Tự viết, không cần AI

Tải `storyboard-anything-X.Y.Z.tgz` ở [bản phát hành mới nhất](https://github.com/NguyenThuyenDEV/storyboard-anything/releases/latest), rồi:

```bash
npm install -g ./storyboard-anything-1.0.0.tgz
storyboard doctor
storyboard build kich-ban.json
```

Ví dụ `kich-ban.json`:

```json
{
  "preset": "shorts",
  "scenes": [
    { "type": "hook", "text": "Đừng nói *“I very like”*", "say": "Câu này rất nhiều người Việt nói sai." },
    { "type": "compare", "title": "Nói lại cho đúng", "wrong": "I very like phở", "right": "I really like phở" },
    { "type": "end", "text": "Đặt một câu với *really* nhé!" }
  ]
}
```

Chữ có dấu tiếng Việt được tự nhận ra: nhãn hiện "Nguồn", số viết kiểu 8.849. Mọi trường: [storyboard-format.md](skills/storyboard-anything/references/storyboard-format.md) (tiếng Anh).

## Nhận được gì

`video.mp4`, ảnh bìa `cover.png`, `sheet.jpg` (mỗi giây một khung để duyệt nhanh), phụ đề `captions.srt`, `credits.txt` ghi nguồn, và `report.json`.

## Khi nó từ chối

```text
ERROR   scene 1: "9 trên 10" is a statistic and needs a "source": who published it. Without one, leave the number out
```

Không có công tắc tắt kiểm tra. Lệnh `preview` đo bố cục trong khoảng hai giây mà không cần dựng video. Lệnh `check` kiểm được video từ bất kỳ phần mềm nào.

## Giới hạn

- **Chưa có giọng đọc.** Bạn tự thêm tệp ghi âm hoặc giọng máy cho từng cảnh ([cách làm](skills/storyboard-anything/references/sound.md)). Video mẫu không có tiếng.
- Phụ đề chia giờ theo độ dài chữ, chưa khớp theo âm thanh.
- Chỉ có đồ hoạ phẳng: không 3D, không cắt ghép cảnh quay.
- Vùng an toàn chỉ mới đo một lần trên Facebook, các nền tảng khác chọn theo hướng cẩn thận. Đăng video đầu tiên xong hãy xem lại trên điện thoại.
- Máy không biết số liệu đúng hay sai, nguồn thật hay bịa, video hay hay dở.

Góp ý bằng tiếng Việt thoải mái, nhất là khi video qua được kiểm tra mà vẫn xấu: [mở issue](https://github.com/NguyenThuyenDEV/storyboard-anything/issues/new/choose). Nếu thấy có ích, một ngôi sao giúp người khác tìm ra repo này. Giấy phép MIT.
