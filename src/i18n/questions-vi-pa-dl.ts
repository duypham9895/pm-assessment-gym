import type { LocalizedQuestionCopy } from "./types";

export const QUESTIONS_VI_PA_DL: Record<string, LocalizedQuestionCopy> = {
  "pa-006": {
    prompt:
      "Một sản phẩm freemium định nghĩa activation là tạo một dự án. Người dùng đã đạt activation vẫn churn nhanh nếu họ không mời thêm đồng đội. PM nên làm gì tiếp theo?",
    choices: {
      A: "Đánh giá xem hành động mời đồng đội có phải mốc activation tốt hơn không.",
      B: "Giữ nguyên chỉ số activation vì chỉ số này đã cải thiện.",
      C: "Gỡ bỏ chỉ số churn khỏi dashboard cho đến khi activation ổn định.",
      D: "Tính mọi lượt truy cập website là activation để kéo chỉ số tăng lên.",
      E: "Chỉ tập trung vào kênh thu hút trả phí vì activation là chỉ số sản phẩm.",
    },
    explanation:
      "Activation cần đại diện cho hành vi dự báo giá trị giữ chân người dùng. Nếu tạo dự án còn quá nông và các nhóm có mời đồng đội đạt retention tốt hơn, PM nên kiểm chứng một định nghĩa activation sâu hơn.",
  },
  "pa-007": {
    prompt:
      "Một sàn marketplace bổ sung tính năng thanh toán không cần tài khoản (guest checkout). Tỷ lệ hoàn tất checkout tăng, nhưng tỷ lệ mua lại ở nhóm dùng guest checkout lại giảm. Cần phân tích điều gì đầu tiên?",
    choices: {
      A: "So sánh cohort khách không tạo tài khoản và cohort có tài khoản về tỷ lệ mua lại, vấn đề hỗ trợ và LTV.",
      B: "Gỡ bỏ guest checkout ngay lập tức vì có một chỉ số giảm.",
      C: "Tuyên bố thành công vì hoàn tất checkout nằm gần doanh thu nhất.",
      D: "Ngừng theo dõi tỷ lệ mua lại với những người dùng không tạo tài khoản.",
      E: "Chuyển nút guest checkout xuống thấp hơn mà không đo lường thêm gì khác.",
    },
    explanation:
      "PM cần cân nhắc đánh đổi xuyên suốt cả funnel và vòng đời khách hàng. Guest checkout có thể cải thiện chuyển đổi ngắn hạn nhưng lại làm yếu đi mối quan hệ hoặc chất lượng retention về sau.",
  },
  "pa-008": {
    prompt:
      "Một ứng dụng giao đồ ăn muốn đo xem người dùng có đang nhận giá trị đáng tin cậy hay không. Chỉ số đầu vào (input metric) nào phù hợp nhất cho trải nghiệm này?",
    choices: {
      A: "Các đơn hàng giao đúng giờ và không phát sinh yêu cầu hoàn tiền.",
      B: "Tổng lượt cài đặt ứng dụng từ quảng cáo trả phí.",
      C: "Số thông báo đẩy gửi đi mỗi tuần.",
      D: "Số nhà hàng có trong cơ sở dữ liệu.",
      E: "Tổng lượt xem trang chủ.",
    },
    explanation:
      "Giao hàng đáng tin cậy bám sát lời hứa giá trị với khách hàng. Lượt cài đặt, thông báo, danh sách nhà hàng hay lượt xem trang đều có ý nghĩa, nhưng chúng phản ánh yếu hơn mức độ người dùng thực sự nhận đủ giá trị.",
  },
  "pa-009": {
    prompt:
      "Một đội ngũ thấy doanh thu gói thuê bao tăng 12%, nhưng yêu cầu hoàn tiền tăng 40% và chất lượng chuyển đổi từ dùng thử sang trả phí giảm xuống. Cách diễn giải nào đúng nhất với PM?",
    choices: {
      A: "Doanh thu là chỉ số duy nhất quan trọng, nên đợt ra mắt này thành công trọn vẹn.",
      B: "Mức tăng doanh thu có thể kém chất lượng và cần rà soát cùng các chỉ số guardrail.",
      C: "Yêu cầu hoàn tiền chứng minh sản phẩm không khớp thị trường.",
      D: "Không thể so sánh chất lượng chuyển đổi dùng thử sang trả phí sau khi doanh thu tăng.",
      E: "PM nên đổi định nghĩa hoàn tiền sau khi ra mắt.",
    },
    explanation:
      "Tăng trưởng doanh thu có thể che khuất nhiều vấn đề chất lượng. Hoàn tiền và lượt chuyển đổi chất lượng thấp chính là các guardrail giúp quyết định tăng trưởng đó đang bền vững hay gây hại.",
  },
  "pa-010": {
    prompt:
      "Một ứng dụng tiêu dùng có retention ngày 1 cao nhờ một tính năng lan truyền, nhưng retention ngày 30 lại đi ngang. Câu hỏi nào kiểm chứng tốt nhất xem tính năng đó có tạo giá trị bền vững không?",
    choices: {
      A: "Thông báo ra mắt thu về bao nhiêu lượt hiển thị?",
      B: "Những người dùng lặp lại tính năng ở tuần 2 có đạt retention tốt hơn vào ngày 30 không?",
      C: "Tên tính năng trong thông cáo báo chí có dễ nhớ không?",
      D: "Đội ngũ có thể thêm hiệu ứng chuyển động để tăng mức dùng ở ngày 1 không?",
      E: "Thứ hạng trên kho ứng dụng có cải thiện vào ngày ra mắt không?",
    },
    explanation:
      "Giá trị bền vững của sản phẩm cần hiện rõ qua hành vi lặp lại và retention về sau. Cohort dùng lặp lại ở tuần 2 cho nhiều thông tin hơn hẳn độ chú ý lúc ra mắt hay nét mới lạ ở ngày 1.",
  },
  "pa-011": {
    prompt:
      "Báo cáo funnel cho thấy lượt xem trang sản phẩm ổn định, lượt thêm vào giỏ hàng ổn định, nhưng tỷ lệ thanh toán thành công sụt giảm sau khi ra mắt nhà cung cấp thanh toán mới. PM nên ưu tiên làm gì?",
    choices: {
      A: "Thiết kế lại trang chi tiết sản phẩm vì doanh thu giảm.",
      B: "Tăng khuyến mãi giảm giá để bù cho các giao dịch thanh toán thất bại.",
      C: "Điều tra lỗi từ nhà cung cấp thanh toán, tỷ lệ từ chối và độ trễ theo từng phương thức.",
      D: "Bỏ bước thêm vào giỏ hàng khỏi funnel vì bước này không thay đổi.",
      E: "Dừng phân tích vì lượt xem trang vẫn ổn định.",
    },
    explanation:
      "Bước đầu tiên biến động trong funnel là thanh toán thành công, và nó thay đổi ngay sau khi ra mắt nhà cung cấp liên quan. PM cần chẩn đoán khâu vận hành này trước khi sửa các màn hình không liên quan.",
  },
  "pa-012": {
    prompt:
      "Một ứng dụng học ngôn ngữ tăng số lượt bắt đầu bài học mỗi ngày bằng cách rút ngắn bài học, nhưng tổng số phút học hàng tuần lại giảm. PM nên kết luận thế nào?",
    choices: {
      A: "Bài học ngắn chắc chắn có hại và nên gỡ bỏ ngay lập tức.",
      B: "Lượt bắt đầu bài học luôn quan trọng hơn tổng mức độ gắn kết.",
      C: "Chỉ số tăng lên có thể quá nông; cần đánh giá chiều sâu học tập và retention.",
      D: "Nên ẩn số phút học hàng tuần vì nó mâu thuẫn với lượt bắt đầu.",
      E: "Ứng dụng nên tính mọi thông báo gửi ra là một lượt bắt đầu bài học.",
    },
    explanation:
      "Số lượt bắt đầu tăng cao dễ gây hiểu nhầm nếu mỗi phiên học kém giá trị hơn. PM cần nối chỉ số đầu vào này với mức gắn kết sâu hơn và kết quả học tập.",
  },
  "pa-013": {
    prompt:
      "Một chiến dịch thu hút mang về 50,000 người dùng mới với CAC thấp, nhưng retention 7 ngày của họ chỉ bằng một nửa cohort tự nhiên (organic). Cần phân tích gì tiếp theo?",
    choices: {
      A: "Mở rộng chiến dịch vì CAC đang thấp.",
      B: "Dừng toàn bộ kênh thu hút trả phí vì một cohort giữ chân kém hơn.",
      C: "Gộp chung tất cả cohort để tránh phản ứng quá mức.",
      D: "So sánh thời gian hoàn vốn, retention và chuyển đổi về sau theo từng kênh thu hút.",
      E: "Chỉ đánh giá chiến dịch qua tổng lượt cài đặt.",
    },
    explanation:
      "Chi phí thu hút thấp vẫn có thể là bài toán kinh doanh kém hiệu quả nếu người dùng không ở lại hoặc không tạo doanh thu. Hiệu quả kinh tế theo cohort ở từng kênh sẽ làm rõ tăng trưởng có thực chất hay không.",
  },
  "pa-014": {
    prompt:
      "Một dashboard cho thấy số phiên trung bình mỗi người dùng tăng từ 3.1 lên 3.8, nhưng trung vị (median) vẫn giữ ở mức 2. Đâu là mối lo ngại hợp lý nhất?",
    choices: {
      A: "Số trung vị không hợp lệ vì chỉ số này không tăng.",
      B: "Không thể dùng số phiên trung bình cho phân tích sản phẩm.",
      C: "Mọi người dùng đều gắn kết hơn trước.",
      D: "Một nhóm nhỏ người dùng tần suất cao có thể đang kéo mức trung bình tăng lên.",
      E: "Sản phẩm nên ngừng theo dõi số phiên.",
    },
    explanation:
      "Khi trung bình cộng tăng nhưng trung vị đứng yên, thay đổi có thể dồn ở phần đuôi trên. Cần kiểm tra phân phối và từng phân khúc trước khi tuyên bố mức gắn kết tăng trên diện rộng.",
  },
  "pa-015": {
    prompt:
      "Một sản phẩm B2B có số workspace tạo mới tăng, nhưng số workspace chạm mốc 3 thành viên hoạt động lại giảm. PM nên nhấn mạnh chỉ số nào?",
    choices: {
      A: "Chỉ tính tổng số workspace tạo mới.",
      B: "Lượt truy cập trang marketing từ mọi kênh.",
      C: "Số lượng feature flag đã phát hành.",
      D: "Số workspace đạt ngưỡng activation có cộng tác.",
      E: "Số bài viết trợ giúp đã cập nhật.",
    },
    explanation:
      "Với sản phẩm cộng tác, giá trị thường chỉ xuất hiện khi cả nhóm thực sự làm việc cùng nhau. Số workspace đạt ngưỡng thành viên hoạt động là chỉ số activation mạnh hơn nhiều so với chỉ đếm lượt tạo mới.",
  },
  "pa-016": {
    prompt:
      "Một tính năng cá nhân hóa mới giúp tăng lượt nhấp vào sản phẩm gợi ý, nhưng lại làm giảm lượt dùng tìm kiếm và tổng số đơn mua. Mối lo ngại đúng của PM là gì?",
    choices: {
      A: "Lượt nhấp vào mục gợi ý chứng minh tính năng thành công.",
      B: "Không bao giờ nên đo lượt dùng tìm kiếm cùng với mục gợi ý.",
      C: "Đội ngũ chỉ nên tối ưu riêng mô-đun gợi ý.",
      D: "Tính năng này có thể đang ăn mòn hoặc làm phân tán hành vi có ý định mua cao hơn.",
      E: "Lượt mua hàng không liên quan đến chất lượng gợi ý.",
    },
    explanation:
      "Chỉ số cục bộ của một mô-đun có thể đi lên trong khi kết quả chung của sản phẩm lại đi xuống. PM cần kiểm tra xem lượt nhấp gợi ý có đang thay thế các luồng ý định mua cao hơn hoặc gây phân tâm hay không.",
  },
  "pa-017": {
    prompt:
      "Một đội ngũ muốn chẩn đoán nguyên nhân tỷ lệ chuyển đổi đặt chỗ sụt giảm đột ngột. Lát cắt đầu tiên nào hữu ích nhất?",
    choices: {
      A: "Đọc lại nội dung chiến dịch thương hiệu gần nhất.",
      B: "Hỏi lãnh đạo xem cá nhân họ không thích trang nào.",
      C: "So sánh tổng doanh thu toàn công ty theo từng quý.",
      D: "Đếm xem có bao nhiêu kỹ sư đã làm việc trên sản phẩm.",
      E: "Tách funnel đặt chỗ thành tỷ lệ chuyển đổi theo từng bước trước và sau thời điểm sụt giảm.",
    },
    explanation:
      "Chuyển đổi theo từng bước trong funnel giúp chỉ ra điểm bắt đầu rơi rụng. Cách làm này thu hẹp phạm vi điều tra trước khi ý kiến chủ quan, số doanh thu tổng thể hoặc dữ liệu đội ngũ không liên quan làm PM xao nhãng.",
  },
  "pa-018": {
    prompt:
      "DAU của một sản phẩm nhắn tin tăng sau khi thêm trạng thái đã xem (read receipts), nhưng số tin nhắn gửi đi trên mỗi người dùng hoạt động lại giảm. PM nên kiểm tra điều gì?",
    choices: {
      A: "Chỉ theo dõi DAU vì chỉ số này đang tăng.",
      B: "Số lượng màu sắc dùng trong biểu tượng đã xem.",
      C: "Thứ hạng trên kho ứng dụng vào ngày ra mắt.",
      D: "Người dùng có mở trang cài đặt hay không.",
      E: "Trạng thái đã xem có làm thay đổi hành vi, tâm lý e ngại hoặc độ sâu cuộc trò chuyện hay không.",
    },
    explanation:
      "Một chỉ số đếm lượt dùng có thể tăng trong khi tương tác có ý nghĩa lại giảm. PM cần kiểm tra chất lượng hành vi và các tác dụng phụ tiềm ẩn, không chỉ nhìn vào tổng số người dùng hoạt động.",
  },
  "pa-019": {
    prompt:
      "Một đội ngũ SaaS cải thiện tỷ lệ hoàn tất onboarding từ 60% lên 76%, nhưng doanh thu mở rộng 6 tháng sau vẫn không đổi. Giả thuyết tiếp theo nào hợp lý nhất?",
    choices: {
      A: "Hoàn tất onboarding là vô dụng ở mọi sản phẩm SaaS.",
      B: "Hành vi sản phẩm không thể tác động đến doanh thu mở rộng.",
      C: "Rút ngắn thêm danh sách bước onboarding cho tới khi tỷ lệ hoàn tất đạt 95%.",
      D: "Đội ngũ kinh doanh là nguyên nhân khiến hai chỉ số lệch nhau.",
      E: "Sự kiện hoàn tất mới có thể không phản ánh những hành động dự báo khả năng mở rộng.",
    },
    explanation:
      "Chỉ số hoàn tất có thể quá nông hoặc tách rời khỏi giá trị về sau. PM cần xác định những hành vi onboarding nào thực sự dự báo khả năng mở rộng và tinh chỉnh lại mô hình activation.",
  },
  "pa-020": {
    prompt:
      "Một đội ngũ checkout ăn mừng vì lỗi biểu mẫu giảm, nhưng tỷ lệ chuyển đổi không cải thiện. Câu hỏi phân tích sản phẩm nào hữu ích nhất?",
    choices: {
      A: "Đội ngũ có đổi tên các trường biểu mẫu không?",
      B: "Có thể xóa bỏ chỉ số lỗi biểu mẫu không?",
      C: "Tỷ lệ chuyển đổi có quá khó để đo lường không?",
      D: "Có nên để mọi trường thông tin đều là không bắt buộc không?",
      E: "Những lỗi vừa giảm có nằm trên các trường từng chặn đứng hoặc làm nản lòng người mua không?",
    },
    explanation:
      "Giảm lỗi chỉ có ý nghĩa nhất khi những lỗi đó ảnh hưởng trực tiếp đến quyết định hoặc luồng hoàn tất của người dùng. PM cần gắn chỉ số chất lượng cục bộ này với hành vi mua hàng.",
  },
  "dl-006": {
    prompt:
      "Tỷ lệ chuyển đổi tăng từ 10% lên 12%. Mức tăng tương đối (relative lift) là bao nhiêu?",
    choices: {
      A: "20%, vì tỷ lệ tăng thêm 2 điểm phần trăm trên mức nền 10%.",
      B: "2%, vì 12 trừ 10 bằng 2.",
      C: "12%, vì tỷ lệ chuyển đổi mới là 12%.",
      D: "120%, vì 12 bằng 120% của 10.",
      E: "Không thể tính mức tăng tương đối từ các con số này.",
    },
    explanation:
      "Thay đổi tuyệt đối là 2 điểm phần trăm, còn mức tăng tương đối là 2 chia cho mức nền 10%, tức 20%. PM phải tách bạch điểm phần trăm với mức tăng theo phần trăm.",
  },
  "dl-007": {
    prompt:
      "Một khảo sát cho thấy 68% trong số 50 người trả lời thích một tính năng. Lý do chính cần thận trọng là gì?",
    choices: {
      A: "Tỷ lệ phần trăm từ khảo sát không bao giờ hữu ích.",
      B: "Cỡ mẫu nhỏ, nên ước lượng có thể mang độ bất định rộng.",
      C: "Mức độ yêu thích luôn dự báo chuyển đổi trả phí.",
      D: "Kết quả chứng minh toàn bộ tập người dùng đều thích tính năng đó.",
      E: "PM nên nhân 68 với 50 để ra tỷ lệ yêu thích.",
    },
    explanation:
      "Cỡ mẫu nhỏ dễ tạo ra ước lượng thiếu ổn định, đặc biệt khi mẫu chưa mang tính đại diện. PM nên coi đó là bằng chứng định hướng, chứ không phải chân lý của cả tổng thể.",
  },
  "dl-008": {
    prompt:
      "Một mô hình đạt độ chính xác tổng thể (accuracy) 95% khi phát hiện nội dung lạm dụng, nhưng chỉ 2% nội dung là lạm dụng. Chỉ riêng accuracy che giấu điều gì?",
    choices: {
      A: "Mô hình có dùng hạ tầng hiện đại hay không.",
      B: "Dương tính giả và âm tính giả so với tỷ lệ nền thấp.",
      C: "Tổng số phiên truy cập ứng dụng.",
      D: "Sản phẩm có đủ kiểm duyệt viên trong biên chế hay không.",
      E: "Màu sắc của giao diện hàng chờ kiểm duyệt.",
    },
    explanation:
      "Với các sự kiện hiếm gặp, điểm accuracy cao vẫn có thể tạo ra nhiều xử lý sai hoặc bỏ sót các ca quan trọng. Tỷ lệ nền (base rate) và ma trận nhầm lẫn quan trọng hơn chỉ số accuracy đứng một mình.",
  },
  "dl-009": {
    prompt:
      "Một PM thấy tương quan 0.72 giữa số email gửi đi và lượt mua hàng. Cách diễn giải an toàn nhất là gì?",
    choices: {
      A: "Gửi nhiều email hơn chắc chắn gây ra nhiều lượt mua hơn.",
      B: "Lượt mua hàng chắc chắn khiến đội ngũ gửi nhiều email hơn.",
      C: "Hai biến biến động cùng nhau, nhưng quan hệ nhân quả vẫn cần bằng chứng mạnh hơn.",
      D: "Tương quan đồng nghĩa thử nghiệm đã có ý nghĩa thống kê.",
      E: "Tăng gấp đôi tần suất gửi email cho mọi phân khúc để thu về mức tăng tương ứng.",
    },
    explanation:
      "Tương quan chỉ thể hiện mức liên hệ, không chứng minh nguyên nhân. PM cần thiết kế chặt chẽ hơn như thử nghiệm có đối chứng, nhóm holdout hoặc phân tích nhân quả trước khi ghi công lượt mua cho email.",
  },
  "dl-010": {
    prompt:
      "Một bảng dữ liệu có 18% số dòng thiếu kênh thu hút, và các dòng thiếu này chuyển đổi kém hơn. PM nên tránh làm gì?",
    choices: {
      A: "Kiểm tra xem tình trạng thiếu dữ liệu có tập trung theo nền tảng không.",
      B: "Hỏi cách hệ thống thu thập trường thông tin kênh.",
      C: "Xóa bỏ các dòng thiếu mà không tìm hiểu xem chúng có gây sai lệch hay không.",
      D: "So sánh chuyển đổi khi có và khi không có các dòng thiếu.",
      E: "Điều tra các thay đổi trong hệ thống tracking.",
    },
    explanation:
      "Dữ liệu thiếu có thể mang tính hệ thống chứ không ngẫu nhiên. Xóa thẳng các dòng này dễ làm kết luận sai lệch, nhất là khi các dòng thiếu hành xử khác hẳn các dòng đầy đủ.",
  },
  "dl-011": {
    prompt:
      "Doanh thu tăng từ $80,000 lên $100,000. Mức tăng theo phần trăm là bao nhiêu?",
    choices: {
      A: "20%, vì doanh thu tăng thêm $20,000.",
      B: "80%, vì giá trị ban đầu là $80,000.",
      C: "25%, vì $20,000 chia cho $80,000 bằng 25%.",
      D: "125%, vì giá trị mới bằng 125% giá trị cũ.",
      E: "Không thể tính mức tăng phần trăm.",
    },
    explanation:
      "Tỷ lệ tăng phần trăm lấy mức thay đổi chia cho giá trị ban đầu. Mức thay đổi là $20,000 trên mức nền $80,000, nên mức tăng là 25%.",
  },
  "dl-012": {
    prompt:
      "Một kết quả thử nghiệm có p=0.07 so với ngưỡng 0.05 đặt ra trước đó. PM nên nói gì?",
    choices: {
      A: "Đã chứng minh biến thể gây hại.",
      B: "Đã chứng minh biến thể không tạo tác động.",
      C: "Kết quả chưa đạt ngưỡng ý nghĩa thống kê đã đặt trước.",
      D: "PM nên hạ ngưỡng xuống sau khi đã xem kết quả.",
      E: "Chỉ số p-value nghĩa là có 7% khả năng biến thể hiệu quả.",
    },
    explanation:
      "Khi p-value cao hơn ngưỡng đặt trước, thử nghiệm chưa đạt mức chuẩn thống kê đã thống nhất. Kết quả không chứng minh biến thể vô tác dụng, và PM không nên đổi ngưỡng sau khi đã xem trước số liệu.",
  },
  "dl-013": {
    prompt:
      "Phân khúc A có 100 người dùng với ARPU $10. Phân khúc B có 900 người dùng với ARPU $2. ARPU bình quân gộp (blended ARPU) là bao nhiêu?",
    choices: {
      A: "$6.00, trung bình cộng giản đơn của $10 và $2.",
      B: "$10.00, vì Phân khúc A có giá trị cao hơn.",
      C: "$2.00, vì Phân khúc B có nhiều người dùng hơn.",
      D: "$2.80, vì tổng doanh thu là $2,800 trên 1,000 người dùng.",
      E: "$12.00, vì cần cộng hai mức ARPU lại với nhau.",
    },
    explanation:
      "Trung bình có trọng số tính theo quy mô từng phân khúc. Phân khúc A đóng góp $1,000 và Phân khúc B đóng góp $1,800, tổng cộng $2,800 trên 1,000 người dùng, tức ARPU là $2.80.",
  },
  "dl-014": {
    prompt:
      "Một dashboard KPI so sánh thứ Hai tuần này với Chủ nhật tuần trước và cho thấy lưu lượng tăng 30%. Vấn đề đọc hiểu dữ liệu chính là gì?",
    choices: {
      A: "Không bao giờ nên đo lưu lượng theo ngày.",
      B: "Dashboard cần thêm nhiều màu sắc hơn.",
      C: "Mức tăng 30% luôn có ý nghĩa thống kê.",
      D: "Hiệu ứng ngày trong tuần có thể khiến phép so sánh gây hiểu nhầm.",
      E: "Luôn nên xóa bỏ dữ liệu ngày Chủ nhật.",
    },
    explanation:
      "Các ngày khác nhau trong tuần thường có quy luật lưu lượng khác nhau. Phép so sánh công bằng cần kiểm soát tính mùa vụ hoặc so sánh các chu kỳ tương đương trước khi rút ra kết luận.",
  },
  "dl-015": {
    prompt:
      "Một tính năng có vẻ cải thiện retention ở nhóm tự nguyện bật (opt-in). Vì sao bằng chứng này yếu hơn một thử nghiệm?",
    choices: {
      A: "Không thể đo retention cho người dùng opt-in.",
      B: "Nhóm opt-in luôn quá nhỏ để phân tích.",
      C: "Tính năng chắc chắn có hại nếu người dùng đã tự chọn nó.",
      D: "Người dùng chủ động opt-in có thể vốn có động lực cao hơn hoặc khác biệt ngay từ đầu.",
      E: "Thử nghiệm chỉ hữu ích cho trang bảng giá.",
    },
    explanation:
      "Chấp nhận tự nguyện tạo ra sai lệch chọn mẫu: nhóm opt-in có thể sẵn có ý định cao hơn hoặc nhu cầu khác biệt. Nếu thiếu thiết kế chặt chẽ hơn, ta không thể quy hoàn toàn tác động cho tính năng.",
  },
  "dl-016": {
    prompt:
      "Một PM muốn so sánh NPS giữa các quốc gia, nhưng một nước có 25 phản hồi còn nước kia có 4,000. PM nên cân nhắc điều gì?",
    choices: {
      A: "Chỉ so sánh hai giá trị NPS thô.",
      B: "Bỏ qua nước lớn vì nó áp đảo bộ dữ liệu.",
      C: "Dùng nước nhỏ làm chuẩn đối chiếu chính.",
      D: "Cỡ mẫu, khoảng tin cậy và mức độ đại diện của người trả lời.",
      E: "Đổi NPS sang doanh thu vì khảo sát vô dụng.",
    },
    explanation:
      "Một quốc gia có 25 phản hồi mang độ bất định cao hơn nhiều so với nơi có 4,000 phản hồi. Tính đại diện và khoảng tin cậy đều quan trọng trước khi xếp hạng các quốc gia.",
  },
  "dl-017": {
    prompt:
      "Nếu 40 trong số 500 người dùng thử chuyển đổi sang trả phí, tỷ lệ chuyển đổi là bao nhiêu?",
    choices: {
      A: "4%, vì 40 xấp xỉ 4 trên 100.",
      B: "5%, vì có 500 người dùng.",
      C: "12.5%, vì 500 chia cho 40 bằng 12.5.",
      D: "40%, vì có 40 người dùng đã chuyển đổi.",
      E: "8%, vì 40 chia cho 500 bằng 0.08.",
    },
    explanation:
      "Tỷ lệ chuyển đổi bằng số lượt chuyển đổi chia cho tập người dùng đủ điều kiện. Ở đây 40 / 500 = 0.08, nên tỷ lệ là 8%.",
  },
  "dl-018": {
    prompt:
      "Một báo cáo retention loại trừ người dùng chưa từng hoàn tất onboarding. Cách làm này tạo ra rủi ro gì?",
    choices: {
      A: "Khiến retention khó tính hơn trên bảng tính.",
      B: "Đưa vào quá nhiều người dùng chưa thành công.",
      C: "Chứng minh onboarding không có tác dụng.",
      D: "Khiến ứng dụng trông tệ hơn thực tế.",
      E: "Có thể phóng đại retention vì đã gạt nhóm rơi rụng sớm khỏi mẫu số.",
    },
    explanation:
      "Loại trừ người dùng thất bại ở bước onboarding làm thay đổi mẫu số và có thể khiến retention trông khả quan hơn thực tế. PM nên định nghĩa cohort từ một sự kiện bắt đầu nhất quán.",
  },
  "dl-019": {
    prompt:
      "Khoảng tin cậy 95% cho mức tăng doanh thu trên mỗi người dùng là từ -$0.10 đến +$0.80. Cách diễn giải nào tốt nhất?",
    choices: {
      A: "Mức tăng chắc chắn dương.",
      B: "Mức tăng chắc chắn âm.",
      C: "Kết quả chứng minh chỉ số đã cấu hình sai.",
      D: "PM chỉ nên báo cáo cận trên.",
      E: "Khoảng này chứa giá trị 0, nên chiều hướng vẫn chưa chắc chắn theo thiết kế hiện tại.",
    },
    explanation:
      "Vì khoảng tin cậy vắt qua giá trị 0, dữ liệu nhất quán với cả mức giảm nhẹ, không có tác động lẫn mức tăng. PM nên tránh khẳng định quá mức về một tác động dương.",
  },
  "dl-020": {
    prompt:
      "Một PM so sánh doanh thu trung bình trên mỗi người dùng trước và sau khi đổi giá, nhưng cơ cấu người dùng lại dịch chuyển sang nhóm tài khoản doanh nghiệp. PM nên làm gì?",
    choices: {
      A: "Quy toàn bộ mức tăng ARPU cho đợt đổi giá.",
      B: "Bỏ qua cơ cấu tài khoản vì ARPU vốn là số trung bình.",
      C: "Chỉ dùng phân khúc doanh nghiệp và xóa phần còn lại.",
      D: "Đổi chỉ số sang tổng lượt đăng ký mới.",
      E: "Phân tách theo phân khúc hoặc chuẩn hóa theo cơ cấu người dùng trước khi ước tính tác động của giá.",
    },
    explanation:
      "Dịch chuyển cơ cấu (mix shift) có thể làm ARPU biến động ngay cả khi hành vi bên trong từng phân khúc không đổi. Phân tách nhóm hoặc chuẩn hóa (standardize) giúp tách riêng tác động của giá khỏi hiệu ứng thành phần.",
  },
};
