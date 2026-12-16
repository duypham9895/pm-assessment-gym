import type { LocalizedQuestionCopy } from "./types";

export const QUESTIONS_VI_DI_AB: Record<string, LocalizedQuestionCopy> = {
  "di-006": {
    prompt:
      "Một bảng số liệu cho thấy tỷ lệ chuyển đổi sang trả phí của nhóm miễn phí là 4%, nhóm team là 12%, và nhóm dùng thử enterprise là 18%. Chỉ dựa trên bảng này, kết luận nào an toàn nhất?",
    choices: {
      A: "Nhóm dùng thử enterprise nên nhận toàn bộ nguồn lực roadmap.",
      B: "Các phân khúc có tỷ lệ chuyển đổi khác nhau, nhưng để xếp ưu tiên thì cần biết thêm quy mô phân khúc, giá trị và công sức triển khai.",
      C: "Nên chặn người dùng miễn phí vì nhóm này chuyển đổi thấp nhất.",
      D: "Bảng số liệu chứng minh gói dùng thử enterprise tạo ra tỷ lệ chuyển đổi cao hơn.",
      E: "Nhóm người dùng team và nhóm người dùng enterprise mang lại cơ hội như nhau.",
    },
    explanation:
      "Bảng này mới chỉ ra chênh lệch về tỷ lệ chuyển đổi, còn PM vẫn cần xem độ phủ (reach), tiềm năng doanh thu, mức độ khớp chiến lược và công sức triển khai trước khi chọn ưu tiên.",
  },
  "di-007": {
    prompt:
      "NPS tổng thể tăng từ 22 lên 28, nhưng NPS của từng khu vực đều giảm. Điều gì nhiều khả năng đã xảy ra?",
    choices: {
      A: "Đơn vị khảo sát chắc chắn đã tính nhầm số.",
      B: "Cơ cấu phản hồi đã dịch chuyển sang các khu vực vốn có NPS cao hơn.",
      C: "Mọi khu vực thực tế đều cải thiện dù bảng số liệu ghi ngược lại.",
      D: "Không thể phân tách chỉ số NPS theo từng khu vực.",
      E: "PM nên bỏ qua biến động theo khu vực.",
    },
    explanation:
      "Khi mọi phân khúc đều đi xuống nhưng số tổng hợp lại tăng, hiện tượng dịch chuyển cơ cấu (mix shift) sang các phân khúc có điểm cao hơn có thể giải thích cú đảo chiều này. Đây là dạng nghịch lý Simpson.",
  },
  "di-008": {
    prompt:
      "Một bảng giá cho thấy Gói A có 10,000 người dùng với ARPU $8, còn Gói B có 1,000 người dùng với ARPU $60. Gói nào tạo tổng doanh thu hàng tháng cao hơn?",
    choices: {
      A: "Gói B vì mức ARPU cao hơn.",
      B: "Gói A, đạt $80,000 so với mức $60,000 của Gói B.",
      C: "Hai gói bằng nhau vì đều có người dùng trả phí.",
      D: "Gói B vì 60 lớn hơn 8.",
      E: "Không thể tính từ số lượng người dùng và ARPU.",
    },
    explanation:
      "Tổng doanh thu bằng số người dùng nhân với ARPU. Gói A tạo ra 10,000 x $8 = $80,000, trong khi Gói B tạo ra 1,000 x $60 = $60,000.",
  },
  "di-009": {
    prompt:
      "Một bảng dữ liệu sử dụng cho thấy người dùng mobile có tỷ lệ chuyển đổi thấp hơn nhưng tần suất phiên truy cập cao hơn hẳn so với người dùng desktop. PM nên làm gì?",
    choices: {
      A: "Khẳng định desktop là nền tảng duy nhất có giá trị.",
      B: "So sánh hành trình người dùng và giá trị theo từng nền tảng trước khi đánh đổi.",
      C: "Loại bỏ các phiên trên mobile khỏi phân tích.",
      D: "Mặc định rằng tần suất phiên làm giảm tỷ lệ chuyển đổi.",
      E: "Gộp chung mobile và desktop để đỡ phức tạp.",
    },
    explanation:
      "Mỗi nền tảng thường phục vụ một nhu cầu khác nhau. PM cần xem xét ý định sử dụng, giai đoạn trong hành trình, cơ hội chuyển đổi và giá trị mang lại trước khi chỉ ưu tiên một chỉ số.",
  },
  "di-010": {
    prompt:
      "Một bảng số liệu ghi nhận 120 lượt hủy gói trên tổng số 2,400 thuê bao trong tháng này. Tỷ lệ churn hàng tháng là bao nhiêu?",
    choices: {
      A: "2%, vì 120 là con số nhỏ.",
      B: "20%, vì 2,400 chia 120 bằng 20.",
      C: "5%, vì 120 chia 2,400 bằng 0.05.",
      D: "120%, vì có 120 người dùng đã hủy gói.",
      E: "Không thể tính được.",
    },
    explanation:
      "Tỷ lệ churn bằng số lượt hủy chia cho tổng số thuê bao. Ở đây 120 / 2,400 = 0.05, tức 5% cho tháng đó.",
  },
  "di-011": {
    prompt:
      "Một báo cáo chiến dịch cho thấy tỷ lệ nhấp (CTR) tăng gấp đôi, nhưng tỷ lệ chuyển đổi sau khi nhấp giảm một nửa. Chuyện gì xảy ra với tỷ lệ chuyển đổi cuối cùng tính trên lượt hiển thị?",
    choices: {
      A: "Tăng gấp đôi.",
      B: "Giảm một nửa.",
      C: "Gần như giữ nguyên.",
      D: "Không thể suy luận được.",
      E: "Giảm về 0.",
    },
    explanation:
      "Nếu CTR tăng gấp đôi còn tỷ lệ chuyển đổi sau nhấp giảm một nửa, tích của hai tỷ lệ này gần như không đổi. Chiến dịch có thể chỉ kéo thêm lượt nhấp mà không cải thiện kết quả cuối cùng.",
  },
  "di-012": {
    prompt:
      "Một bảng số liệu ghi nhận lượt đăng ký dùng thử: 1,000 lượt từ Kênh X với tỷ lệ chuyển đổi trả phí 8%, và 200 lượt từ Kênh Y với tỷ lệ chuyển đổi trả phí 20%. Kênh nào mang về nhiều người dùng trả phí hơn?",
    choices: {
      A: "Kênh Y vì tỷ lệ chuyển đổi cao hơn.",
      B: "Hai kênh mang về số người dùng trả phí ngang nhau.",
      C: "Kênh X, với 80 người dùng trả phí so với 40 người của Kênh Y.",
      D: "Kênh Y, với 200 người dùng trả phí.",
      E: "Không thể tính nếu thiếu dữ liệu retention.",
    },
    explanation:
      "Số người dùng trả phí bằng số lượt đăng ký nhân với tỷ lệ chuyển đổi. Kênh X mang về 80 người dùng trả phí, còn Kênh Y chỉ đạt 40 người dù có tỷ lệ chuyển đổi cao hơn.",
  },
  "di-013": {
    prompt:
      "Một bảng số liệu cho thấy thời gian xử lý trung bình tăng từ 4 lên 6 phút, nhưng tỷ lệ giải quyết ngay lần liên hệ đầu cải thiện từ 50% lên 72%. Cách diễn giải nào hợp lý nhất?",
    choices: {
      A: "Đội hỗ trợ chắc chắn đã làm việc kém đi.",
      B: "Đội hỗ trợ chắc chắn đã cải thiện về mọi mặt.",
      C: "Hai chỉ số đang đánh đổi nhau: cuộc hỗ trợ kéo dài hơn có thể giúp giải quyết xong nhiều vấn đề hơn.",
      D: "Nên bỏ chỉ số thời gian xử lý trung bình.",
      E: "Tỷ lệ giải quyết ngay lần liên hệ đầu không liên quan đến chất lượng hỗ trợ.",
    },
    explanation:
      "Hai chỉ số đang vận động ngược chiều về mặt vận hành. PM cần đánh giá xem cuộc gọi kéo dài hơn có đáng chấp nhận hay không nếu nó giảm số lần khách phải liên hệ lại và nâng cao kết quả cho khách hàng.",
  },
  "di-014": {
    prompt:
      "Một tính năng có tỷ lệ sử dụng chung là 5%, nhưng đạt 48% ở nhóm admin và chỉ 1% ở nhóm viewer. Số liệu này gợi ý điều gì?",
    choices: {
      A: "Tính năng này thất bại với mọi người dùng.",
      B: "Tỷ lệ sử dụng chung là con số duy nhất có ích.",
      C: "Phải tăng tỷ lệ sử dụng của nhóm viewer trước thì mới rút ra được kết luận.",
      D: "Tính năng này có thể nhắm tới hoặc mang lại giá trị cho một vai trò cụ thể.",
      E: "Cần loại bỏ hành vi của nhóm admin khỏi tập dữ liệu.",
    },
    explanation:
      "Tỷ lệ sử dụng tổng thể che khuất hành vi theo từng vai trò. Nếu admin mới là đối tượng mục tiêu, tỷ lệ sử dụng chung thấp hoàn toàn có thể chấp nhận được, thậm chí đúng như kỳ vọng.",
  },
  "di-015": {
    prompt:
      "Một báo cáo cho thấy tỷ lệ chuyển đổi tăng sau khi thiết kế lại giao diện, nhưng traffic cũng dịch chuyển từ quảng cáo tiếp cận mới sang tìm kiếm theo thương hiệu. Rủi ro diễn giải chính là gì?",
    choices: {
      A: "Không bao giờ nên đưa tìm kiếm theo thương hiệu vào báo cáo chuyển đổi.",
      B: "Bản thiết kế lại chắc chắn đã tạo ra toàn bộ mức tăng này.",
      C: "Cần thay tỷ lệ chuyển đổi bằng tỷ lệ nhấp (CTR).",
      D: "Mức cải thiện có thể đến một phần từ cơ cấu traffic có ý định mua cao hơn.",
      E: "Nguồn traffic không tác động đến tỷ lệ chuyển đổi.",
    },
    explanation:
      "Nhóm traffic có ý định cao sẵn sàng chuyển đổi tốt hơn mà không phụ thuộc vào thay đổi thiết kế. PM cần kiểm soát hoặc phân tách theo từng kênh trước khi quy mức tăng này cho bản thiết kế lại.",
  },
  "di-016": {
    prompt:
      "Một bảng kết quả thử nghiệm cho thấy tỷ lệ chuyển đổi +2%, doanh thu trên mỗi khách truy cập -6%, và tỷ lệ hoàn tiền +20%. Khung ra quyết định nào phù hợp nhất?",
    choices: {
      A: "Phát hành ngay vì chuyển đổi đang dương.",
      B: "Bác bỏ ngay vì bất kỳ chỉ số guardrail âm nào cũng làm vô hiệu hóa mọi thử nghiệm.",
      C: "Bỏ qua doanh thu vì chuyển đổi mới là chỉ số chính.",
      D: "Đánh giá xem mức tăng chuyển đổi có đáng để đánh đổi với mức giảm doanh thu và mức tăng tỷ lệ hoàn tiền hay không.",
      E: "Đổi chỉ số chính sau khi đã nhìn thấy bảng kết quả.",
    },
    explanation:
      "Bảng số liệu đặt ra một bài toán đánh đổi chứ không tự động quyết định phát hành hay bác bỏ. PM cần cân nhắc mức tăng của chỉ số chính so với các chỉ số guardrail và tác động kinh doanh.",
  },
  "di-017": {
    prompt:
      "Một bảng dữ liệu cho thấy 70% tài khoản enterprise dùng SSO, nhưng tính trên toàn bộ tài khoản thì chỉ có 8% dùng SSO. Cách diễn giải nào hữu ích nhất?",
    choices: {
      A: "SSO không quan trọng vì mức dùng chung còn thấp.",
      B: "Nên gỡ bỏ SSO khỏi các gói enterprise.",
      C: "Bảng sử dụng chứng minh SSO giúp mở rộng tệp khách enterprise.",
      D: "SSO có thể là tính năng then chốt với một phân khúc trọng yếu dù tỷ lệ dùng chung thấp.",
      E: "Nên bắt buộc mọi tài khoản đều phải dùng SSO.",
    },
    explanation:
      "Một tính năng có thể đóng vai trò sống còn với phân khúc giá trị cao dù trông khá nhỏ khi nhìn trên số tổng hợp. PM cần đọc mức độ sử dụng trong bối cảnh nhu cầu phân khúc và giá trị kinh doanh.",
  },
  "di-018": {
    prompt:
      "Một bảng số liệu cho thấy 300 người dùng bắt đầu onboarding và 180 người hoàn thành. Tỷ lệ hoàn thành là bao nhiêu?",
    choices: {
      A: "40%, vì có 120 người không hoàn thành.",
      B: "180%, vì có 180 người dùng hoàn thành.",
      C: "30%, vì có 300 người dùng bắt đầu.",
      D: "Không thể tính từ số lượt bắt đầu và số lượt hoàn thành.",
      E: "60%, vì 180 chia 300 bằng 0.60.",
    },
    explanation:
      "Tỷ lệ hoàn thành bằng số lượt hoàn thành chia cho số lượt bắt đầu. Ở đây 180 / 300 = 0.60, tức 60% người dùng đã hoàn thành onboarding.",
  },
  "di-019": {
    prompt:
      "Một bảng dữ liệu theo tuần cho thấy doanh thu đi ngang, nhưng số khách hàng hoạt động tăng 20%. Điều gì nhiều khả năng đã xảy ra với doanh thu trên mỗi khách hàng hoạt động?",
    choices: {
      A: "Tăng thêm 20%.",
      B: "Đi ngang vì tổng doanh thu đi ngang.",
      C: "Không thể suy luận được.",
      D: "Tăng gấp đôi.",
      E: "Giảm xuống vì cùng lượng doanh thu đó đang chia cho nhiều khách hàng hoạt động hơn.",
    },
    explanation:
      "Nếu tổng doanh thu giữ nguyên trong khi số khách hàng hoạt động tăng lên, doanh thu trên mỗi khách hàng hoạt động sẽ giảm. Đây là hiệu ứng mẫu số (denominator effect) mà số tổng hợp thường che khuất.",
  },
  "di-020": {
    prompt:
      "Một bảng số liệu cho thấy nhóm người dùng chuyên sâu (power users) có tỷ lệ giữ chân cao nhưng mức độ hài lòng với hỗ trợ khách hàng lại thấp do vướng các giới hạn nâng cao. PM nên rút ra nhận định gì?",
    choices: {
      A: "Power users không có giá trị vì mức độ hài lòng thấp hơn.",
      B: "Đội ngũ chỉ nên tối ưu cho người dùng phổ thông.",
      C: "Không bao giờ có thể diễn giải retention và mức độ hài lòng cùng lúc.",
      D: "Nên bỏ qua các giới hạn nâng cao vì retention vẫn đang cao.",
      E: "Người dùng giá trị cao vẫn có thể ở lại dù đang gặp trở ngại, qua đó báo hiệu một mảng quan trọng cần cải thiện.",
    },
    explanation:
      "Retention cao vẫn có thể đi kèm những giới hạn gây khó chịu khi người dùng đã phụ thuộc vào sản phẩm. PM không nên phớt lờ mức độ không hài lòng ở một phân khúc quan trọng.",
  },
  "ab-006": {
    prompt:
      "Trước khi chạy một thử nghiệm onboarding, bước thiết lập nào quan trọng nhất?",
    choices: {
      A: "Xác định trước giả thuyết, chỉ số chính, các chỉ số guardrail, cỡ mẫu và quy tắc ra quyết định.",
      B: "Chọn biến thể mà CEO thích nhất.",
      C: "Đợi có kết quả rồi mới chọn chỉ số đo lường.",
      D: "Chỉ chạy thử nghiệm trên những người dùng từng phàn nàn.",
      E: "Dừng thử nghiệm ngay khi thấy bất kỳ chỉ số nào thay đổi.",
    },
    explanation:
      "Một thử nghiệm hợp lệ cần định nghĩa trước giả thuyết, các chỉ số, cỡ mẫu và quy tắc ra quyết định. Chọn sau khi xem kết quả sẽ gây thiên lệch (bias) và khiến kết quả khó đáng tin.",
  },
  "ab-007": {
    prompt:
      "Một thử nghiệm báo cáo p=0.03 sau khi đội ngũ kiểm tra kết quả mỗi giờ và dừng ngay khoảnh khắc p xuống dưới 0.05. Rủi ro ở đây là gì?",
    choices: {
      A: "Thử nghiệm đáng tin hơn vì đội ngũ theo dõi rất sát.",
      B: "Xem kết quả liên tục và dừng thử nghiệm sớm có thể làm tăng tỷ lệ dương tính giả.",
      C: "p-value chỉ mất ý nghĩa khi đo lường tỷ lệ chuyển đổi.",
      D: "Thử nghiệm chứng minh nhóm biến thể gây hại.",
      E: "Kiểm tra mỗi giờ chắc chắn gây ra lệch tỷ lệ phân bổ mẫu (SRM).",
    },
    explanation:
      "Xem kết quả liên tục và dừng thử nghiệm sớm (peeking / early stopping) khi không có phương pháp tuần tự định sẵn sẽ làm tăng khả năng bắt gặp một kết quả có ý nghĩa thống kê tạm thời và dễ dính dương tính giả. Quy tắc dừng phải chốt trước khi chạy thử nghiệm.",
  },
  "ab-008": {
    prompt:
      "Một thử nghiệm thông báo giúp tăng lượt mở nhưng cũng làm tăng lượt hủy đăng ký nhận tin. Lượt hủy đăng ký nhiều khả năng đóng vai trò chỉ số nào?",
    choices: {
      A: "Chỉ số ảo (vanity metric) nên bỏ qua.",
      B: "Chỉ số chính duy nhất.",
      C: "Chỉ số guardrail cảnh báo tác động xấu đến người dùng.",
      D: "Phép tính cỡ mẫu.",
      E: "Đơn vị phân ngẫu nhiên.",
    },
    explanation:
      "Lượt hủy đăng ký phản ánh rủi ro gây tổn hại trải nghiệm người dùng khi gửi thông báo dồn dập hơn. Đây là một chỉ số guardrail giúp đánh giá xem mức tăng lượt mở có xứng đáng với chi phí đánh đổi hay không.",
  },
  "ab-009": {
    prompt:
      "Một A/B test trang bảng giá chọn tỷ lệ chuyển đổi checkout làm chỉ số chính. Doanh thu trên mỗi khách truy cập tăng, nhưng tỷ lệ chuyển đổi checkout lại giảm. PM nên làm gì?",
    choices: {
      A: "Tự động phát hành vì doanh thu đi lên.",
      B: "Tự động bác bỏ vì chuyển đổi đi xuống.",
      C: "Diễn giải dựa trên mục tiêu định sẵn và bài toán đánh đổi kinh doanh.",
      D: "Đổi chỉ số chính sau khi đã thấy cả hai kết quả.",
      E: "Bỏ qua doanh thu vì tỷ lệ chuyển đổi checkout đứng đầu danh sách.",
    },
    explanation:
      "Thay đổi giá thường tạo ra đánh đổi giữa tỷ lệ chuyển đổi và doanh thu. Quyết định cần bám theo mục tiêu đã chốt trước và bối cảnh kinh doanh thay vì phản ứng máy móc theo một chỉ số đơn lẻ.",
  },
  "ab-010": {
    prompt:
      "Một PM muốn chạy thử nghiệm bản thiết kế lại trang checkout với kỳ vọng tăng chuyển đổi chỉ 0.2 điểm phần trăm. Điều này hàm ý gì về cỡ mẫu?",
    choices: {
      A: "Mức tác động nhỏ hơn thì cần cỡ mẫu nhỏ hơn.",
      B: "Cỡ mẫu không liên quan đến mức tác động kỳ vọng.",
      C: "Mức tác động tối thiểu cần phát hiện càng nhỏ thì thường đòi hỏi cỡ mẫu càng lớn.",
      D: "PM nên bỏ qua bước phân ngẫu nhiên.",
      E: "Thử nghiệm chỉ nên chạy đúng một ngày.",
    },
    explanation:
      "Muốn phát hiện các mức tác động nhỏ một cách đáng tin cậy, ta thường cần nhiều quan sát hơn. Mức tác động tối thiểu cần phát hiện (MDE), tỷ lệ nền (baseline rate), lực thống kê (statistical power) và mức ý nghĩa thống kê sẽ quyết định kế hoạch cỡ mẫu.",
  },
  "ab-011": {
    prompt:
      "Một A/B test phân ngẫu nhiên theo từng người dùng, nhưng các thành viên cùng công ty dùng chung workspace và nhìn thấy thay đổi của nhau. Mối lo ngại ở đây là gì?",
    choices: {
      A: "Thử nghiệm không thể đo được bất kỳ chỉ số sản phẩm nào.",
      B: "Bắt buộc phải hiển thị biến thể cho tất cả mọi người.",
      C: "Hiện tượng nhiễu chéo có thể làm lẫn lộn trải nghiệm giữa nhóm đối chứng và nhóm biến thể.",
      D: "p-value sẽ luôn bằng đúng 0.",
      E: "Cần loại bỏ toàn bộ tài khoản công ty khỏi mọi thử nghiệm.",
    },
    explanation:
      "Khi người dùng tương tác trong cùng một tài khoản dùng chung, phiên bản biến thể của người này có thể tác động sang trải nghiệm của người khác. Phân ngẫu nhiên theo công ty hoặc theo workspace thường cho kết quả hợp lệ hơn.",
  },
  "ab-012": {
    prompt:
      "Một thử nghiệm chỉ cho kết quả dương tính ở một phân khúc rất nhỏ sau khi kiểm tra 25 phân khúc. PM cần thận trọng điều gì?",
    choices: {
      A: "Phân tích theo phân khúc luôn làm mất hiệu lực của thử nghiệm.",
      B: "Phân khúc nhỏ đó chắc chắn là tệp người dùng duy nhất đáng quan tâm.",
      C: "PM nên xóa toàn bộ các phân khúc còn lại.",
      D: "Kiểm định nhiều lần dễ tạo ra các phát hiện dương tính giả do nhiễu.",
      E: "Chỉ số chính ban đầu không còn quan trọng nữa.",
    },
    explanation:
      "Đội ngũ kiểm tra càng nhiều phân khúc thì càng dễ có một phân khúc đạt ý nghĩa thống kê chỉ nhờ may rủi, do hiệu ứng so sánh bội (multiple comparisons). Các phát hiện theo phân khúc nên được lên kế hoạch trước hoặc chỉ xem như gợi ý khám phá.",
  },
  "ab-013": {
    prompt:
      "Một thử nghiệm dự kiến chia người dùng 50/50, nhưng log lại ghi nhận 70% vào nhóm biến thể và 30% vào nhóm đối chứng. PM nên kiểm tra điều gì trước tiên?",
    choices: {
      A: "Tỷ lệ chuyển đổi của nhóm biến thể có cao hơn không.",
      B: "Màu nút bấm có bắt mắt không.",
      C: "Thử nghiệm có chạy vào ngày thường trong tuần không.",
      D: "Hiện tượng lệch tỷ lệ phân bổ mẫu (SRM) hoặc lỗi phân nhóm và ghi log.",
      E: "PM có thích nhóm biến thể hơn không.",
    },
    explanation:
      "Chênh lệch tỷ lệ chia mẫu lớn như vậy thường báo hiệu lệch tỷ lệ phân bổ mẫu (SRM) do trục trặc ở khâu phân nhóm, điều kiện tham gia hoặc ghi nhận log. PM cần kiểm tra tính hợp lệ trước khi tin vào các chỉ số đầu ra.",
  },
  "ab-014": {
    prompt:
      "Một thử nghiệm xếp hạng tìm kiếm làm tăng lượt nhấp nhưng lại giảm số đơn mua hàng hoàn tất. Cách diễn giải nào hợp lý nhất?",
    choices: {
      A: "Lượt nhấp luôn là chỉ số chính đúng đắn.",
      B: "Thuật toán xếp hạng chắc chắn đã nâng cao chất lượng sản phẩm.",
      C: "Nên bỏ qua số đơn mua hàng vì bước đó diễn ra về sau.",
      D: "Biến thể có thể đang tối ưu cho sự tò mò thay vì ý định mua thật.",
      E: "Các thử nghiệm xếp hạng tìm kiếm không thể dùng chỉ số guardrail.",
    },
    explanation:
      "Nhiều lượt nhấp hơn nhưng tỷ lệ mua phía sau lại giảm có thể cho thấy kết quả kém liên quan hoặc chỉ kích thích tò mò. PM cần chọn chỉ số phản ánh đúng kết quả thực chất cho người dùng và doanh nghiệp.",
  },
  "ab-015": {
    prompt:
      "Một thử nghiệm trên marketplace giúp tăng tỷ lệ chuyển đổi của người mua nhưng lại giảm tỷ lệ phản hồi của người bán. PM cần cân nhắc điều gì?",
    choices: {
      A: "Chỉ xét chuyển đổi của người mua vì người mua là bên trả tiền.",
      B: "Chỉ xét phản hồi của người bán vì người bán cung cấp nguồn hàng.",
      C: "Đổi chỉ số sau khi có kết quả để dễ chốt phương án.",
      D: "Mức cân bằng của marketplace và xem lợi ích ở một phía có đang làm tổn hại phía còn lại hay không.",
      E: "Loại bỏ người bán khỏi phân tích thử nghiệm.",
    },
    explanation:
      "Thử nghiệm trên marketplace thường tác động đến nhiều phía. Mức tăng ở phía người mua vẫn có thể làm suy giảm thanh khoản hoặc sức khỏe nhóm người bán, nên chỉ số guardrail cần bảo vệ thế cân bằng của cả hệ sinh thái.",
  },
  "ab-016": {
    prompt:
      "Một PM nhìn thấy kết quả âm chưa có ý nghĩa thống kê khi thử nghiệm mới đi được nửa chặng đường theo kế hoạch. Nếu không có vấn đề về tính hợp lệ, cách xử lý nào thường tốt nhất?",
    choices: {
      A: "Dừng ngay lập tức vì bất kỳ biến động âm nào cũng chứng minh biến thể gây hại.",
      B: "Khởi động lại thử nghiệm với một chỉ số mới.",
      C: "Phát hành nhóm đối chứng như một biến thể mới.",
      D: "Kết luận biến thể hoàn toàn trung tính mãi mãi.",
      E: "Tiếp tục chạy đến đủ cỡ mẫu hoặc thời lượng đã định trước khi ra quyết định.",
    },
    explanation:
      "Số liệu giữa chừng thường chứa nhiều nhiễu. Trừ khi chỉ số guardrail bị vi phạm nghiêm trọng hoặc có lỗi hợp lệ, PM nên bám đúng thiết kế thử nghiệm đã lập kế hoạch.",
  },
  "ab-017": {
    prompt:
      "Một thử nghiệm cho gói năm cần đo tỷ lệ gia hạn, nhưng phải mất một năm mới có số gia hạn thật. PM nên làm gì?",
    choices: {
      A: "Bỏ qua chỉ số gia hạn vì phải đợi quá lâu.",
      B: "Chỉ dùng lượt nhấp tức thời và phát hành nếu lượt nhấp tăng.",
      C: "Không bao giờ thử nghiệm thay đổi trên gói năm.",
      D: "Đổi ngày gia hạn của nhóm người dùng biến thể.",
      E: "Dùng một chỉ số dẫn dắt hợp lệ đồng thời vẫn theo dõi tỷ lệ gia hạn dài hạn như chỉ số kết quả trễ.",
    },
    explanation:
      "Các kết quả dài hạn thường cần chỉ số dẫn dắt (leading indicator), nhưng các chỉ số này phải được kiểm chứng dựa trên kết quả kinh doanh thực tế. Song song đó, đội ngũ vẫn cần theo dõi chỉ số trễ (lagging metric) về sau.",
  },
  "ab-018": {
    prompt:
      "Vì sao một A/B test cần xác định rõ chỉ số chính trước khi khởi chạy?",
    choices: {
      A: "Để đội ngũ có thể chọn chỉ số đẹp nhất sau khi đã có kết quả.",
      B: "Để thử nghiệm không cần phân ngẫu nhiên nữa.",
      C: "Để có thể bỏ qua toàn bộ các chỉ số guardrail.",
      D: "Để PM tránh được bước ước tính cỡ mẫu.",
      E: "Để ngăn chọn lọc số liệu có lợi và thống nhất quy tắc ra quyết định từ đầu.",
    },
    explanation:
      "Chốt trước chỉ số chính giúp hạn chế tình trạng chọn lọc số liệu đẹp (cherry-picking) và làm rõ cách đội ngũ sẽ ra quyết định phát hành khi có dữ liệu.",
  },
  "ab-019": {
    prompt:
      "Một thử nghiệm làm tăng chuyển đổi ở người dùng mới nhưng lại làm giảm chuyển đổi ở người dùng quay lại. PM nên làm gì tiếp theo?",
    choices: {
      A: "Lấy trung bình chung và bỏ qua chênh lệch giữa hai phân khúc.",
      B: "Phát hành cho tất cả mọi người vì có một phân khúc cải thiện.",
      C: "Bác bỏ biến thể vì có một phân khúc đi xuống.",
      D: "Xóa nhóm người dùng quay lại khỏi phân tích.",
      E: "Đánh giá xem khác biệt theo phân khúc có đáng tin cậy không và cân nhắc phương án rollout có chọn lọc.",
    },
    explanation:
      "Khác biệt giữa các phân khúc có thể mang nhiều ý nghĩa, nhưng phải đủ tin cậy và phục vụ đúng quyết định. Rollout có chọn lọc theo từng nhóm sẽ phù hợp nếu xu hướng này hợp lệ và khả thi về mặt vận hành.",
  },
  "ab-020": {
    prompt:
      "Một PM muốn thử nghiệm ưu đãi referral, nhưng người dùng ở nhóm biến thể có thể mời người dùng ở nhóm đối chứng và làm thay đổi hành vi của họ. Thách thức thử nghiệm chính là gì?",
    choices: {
      A: "Chỉ số đo bắt buộc phải là chỉ số khảo sát.",
      B: "Thử nghiệm referral không bao giờ cần nhóm đối chứng.",
      C: "Mức ưu đãi phải giấu kín với tất cả người dùng.",
      D: "Thử nghiệm chỉ nên chạy trong đúng một ngày.",
      E: "Hiệu ứng mạng lưới hoặc nhiễu lan truyền có thể vi phạm giả định độc lập giữa các nhóm thử nghiệm.",
    },
    explanation:
      "Sản phẩm referral dễ tạo ra hiệu ứng mạng lưới / nhiễu lan truyền (network effects / spillover) vì người dùng ở nhóm biến thể tác động sang người dùng chưa tiếp xúc ưu đãi. PM có thể cần phân ngẫu nhiên theo cụm (cluster randomization) hoặc thiết kế thử nghiệm có tính đến hiệu ứng mạng lưới.",
  },
  "pa-021": {
    prompt:
      "Một đội ngũ sản phẩm B2B bổ sung danh sách hướng dẫn onboarding (checklist). Tỷ lệ hoàn thành checklist tăng gấp đôi từ 28% lên 56%, nhưng số nhóm trả phí tạo mới vẫn đi ngang. PM nên kiểm tra điều gì trước khi mở rộng làm tiếp checklist?",
    choices: {
      A: "Xem các bước checklist đã hoàn thành có dẫn người dùng tới những hành động cộng tác thường đi trước quyết định tạo nhóm trả phí hay không.",
      B: "Xem thông báo ra mắt có kéo đủ lượt xem trang một lần để coi checklist là thành công hay chưa.",
      C: "Xem đội kinh doanh có thể chuyển đổi thủ công mọi người dùng mới bắt đầu nhưng chưa làm xong checklist hay không.",
      D: "Xem có nên gỡ chỉ số tạo nhóm trả phí khỏi cây chỉ số vì nó không tăng hay không.",
      E: "Xem có nên nhân rộng checklist ra mọi trang trước khi hiểu hành vi ở các bước sau hay không.",
    },
    explanation:
      "Hoàn thành checklist chỉ có giá trị nếu nó thúc đẩy người dùng thực hiện những hành vi dự báo khả năng tạo nhóm trả phí. PM cần kiểm tra xem các bước đã hoàn thành có nối liền với kích hoạt cộng tác (collaborative activation) hay không, thay vì vội ăn mừng một chỉ số hoàn thành bề nổi.",
  },
};
