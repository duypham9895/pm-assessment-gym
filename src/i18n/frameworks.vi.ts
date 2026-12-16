import { FRAMEWORKS_MARKDOWN } from "../frameworks";
import type { Locale } from "./types";

export const FRAMEWORKS_MARKDOWN_VI = `
# Khung tư duy PM Bench

## Chẩn đoán Phễu chuyển đổi (Funnel Diagnosis)
- Tìm đúng bước đầu tiên trong phễu có biến động: truy cập, đăng ký, kích hoạt (activation), mua hàng, quay lại.
- So sánh tỷ lệ trước khi nhìn số lượng tuyệt đối; mẫu số (denominator) thay đổi có thể che lấp vấn đề thật.
- Tách phân khúc theo nền tảng, khu vực, kênh thu hút và từng cohort người dùng.

## Giữ chân theo Cohort (Cohort Retention)
- So sánh người dùng theo thời điểm gia nhập (cohort), đừng chỉ nhìn tổng số người dùng hoạt động.
- Tách bạch tăng trưởng nhờ thu hút người dùng mới khỏi khả năng giữ chân thực sự.
- Kiểm tra xem các cohort mới gần đây khỏe hơn hay yếu đi so với cohort cũ.

## Kiểm định A/B (A/B Testing)
- Khóa từ đầu: giả thuyết, chỉ số chính, chỉ số rào chắn (guardrail), cỡ mẫu và quy tắc ra quyết định.
- Kiểm tra lệch tỷ lệ phân bổ mẫu (SRM) trước khi tin vào p-value.
- Phân biệt rõ ý nghĩa thống kê với ý nghĩa thực tiễn trong kinh doanh.

## Mức tác động tối thiểu phát hiện được và Lực thống kê (MDE & Power)
- Mức tác động càng nhỏ thì cỡ mẫu cần thiết càng lớn.
- Thử nghiệm thiếu lực thống kê (underpowered) dễ bỏ sót tác động thật.
- Chọn MDE theo giá trị kinh doanh tạo ra, đừng chỉ chọn mức dễ đo được.

## Lệch tỷ lệ phân bổ mẫu (Sample Ratio Mismatch)
- Lưu lượng giữa nhóm thử nghiệm và nhóm đối chứng phải bám sát tỷ lệ phân bổ thiết kế trong ngưỡng nhiễu kỳ vọng.
- SRM thường báo hiệu lỗi chia nhánh, lọc điều kiện tham gia (eligibility), ghi log hoặc lọc hậu kỳ.
- Xử lý xong SRM trước khi diễn giải mức tăng (lift), p-value hay cắt theo phân khúc.

## Nghịch lý Simpson (Simpson's Paradox)
- Xu hướng trên toàn tập dữ liệu có thể đảo chiều hoàn toàn khi tách vào từng phân khúc quan trọng.
- Luôn kiểm tra cơ cấu phân khúc trước khi kết luận quan hệ nhân quả.
- Đừng tin tỷ lệ chuyển đổi gộp nếu cơ cấu lưu lượng đầu vào đã dịch chuyển.

## Tỷ lệ nền (Base Rates)
- Với các sự kiện hiếm gặp, bộ phát hiện tốt vẫn có thể tạo ra rất nhiều ca dương tính giả.
- Quy đổi tỷ lệ phần trăm sang số lượng ca tuyệt đối để đánh giá tác động vận hành thực tế.
- Hỏi ngay tỷ lệ bình thường ở trạng thái nền trước khi kết luận một con số là lớn.

## Đọc hiểu Biểu đồ (Chart Reading)
- Kiểm tra trục tọa độ, đơn vị đo, khung thời gian và chỉ số là lũy kế (cumulative) hay theo từng kỳ.
- Quy đổi số đếm thành tỷ lệ khi quy mô lưu lượng biến động.
- Cảnh giác với biểu đồ hai trục tung dễ tạo ảo giác nhân quả nhờ độ khớp hình ảnh.

## Cây chỉ số (Metric Trees)
- Nối chỉ số mục tiêu tầng trên với các chỉ số đầu vào (input metric) mà đội ngũ tác động trực tiếp được.
- Nếu chỉ số đầu vào tăng mà chỉ số đầu ra đứng yên, kiểm tra lại xem chỉ số đầu vào có quá nông hay không.
- Dùng cây chỉ số để thu hẹp phạm vi chẩn đoán, không biến một chỉ số đơn lẻ thành câu trả lời cho mọi thứ.

## Ưu tiên theo RICE và ICE
- RICE: độ phủ (Reach), mức tác động (Impact), độ tự tin (Confidence), công sức (Effort).
- ICE: mức tác động (Impact), độ tự tin (Confidence), độ dễ triển khai (Ease).
- Dùng hai khung này làm dàn ý trao đổi quyết định; vẫn phải gọi tên rõ chiến lược, rủi ro và sự đánh đổi.
`;

export function getFrameworksMarkdown(locale: Locale): string {
  return locale === "vi" ? FRAMEWORKS_MARKDOWN_VI : FRAMEWORKS_MARKDOWN;
}
