import type { LocalizedQuestionCopy } from "./types";

export const QUESTIONS_VI_CI_IR: Record<string, LocalizedQuestionCopy> = {
  "ci-006": {
    prompt:
      "Một biểu đồ cột so sánh các tỷ lệ chuyển đổi nhưng mỗi cột lại dùng một mẫu số khác nhau. PM cần kiểm tra điều gì trước tiên?",
    choices: {
      A: "Mỗi tỷ lệ có tính trên nhóm đối tượng đủ điều kiện tương đương nhau không.",
      B: "Các cột có dùng cùng một màu thương hiệu không.",
      C: "Biểu đồ có đủ hiệu ứng chuyển động không.",
      D: "Cột cao nhất có đặt ở vị trí đầu tiên không.",
      E: "Tiêu đề biểu đồ có dùng dấu hỏi chấm không.",
    },
    explanation:
      "Các tỷ lệ chỉ so sánh được với nhau khi mẫu số đại diện cho những nhóm đối tượng tương đương. Điều kiện lọc lệch nhau dễ tạo cảm giác biểu đồ có ý nghĩa trong khi thực chất không phản ánh đúng.",
  },
  "ci-007": {
    prompt:
      "Một đường cong retention giảm sâu ở ngày 1 rồi đi ngang. Cách đọc nào hữu ích nhất cho PM?",
    choices: {
      A: "Đường cong chứng minh người dùng dài hạn không thích sản phẩm.",
      B: "Cơ hội lớn nhất có thể nằm ở giai đoạn onboarding sớm hoặc điểm chạm giá trị đầu tiên.",
      C: "Sản phẩm không có vấn đề gì về retention sau ngày 1.",
      D: "Đường cong retention không giúp ích cho công việc làm sản phẩm.",
      E: "Biểu đồ retention luôn phải ẩn trục tung.",
    },
    explanation:
      "Mức sụt giảm mạnh ở giai đoạn đầu cho thấy nhiều người dùng chưa chạm tới giá trị ban đầu. Phần đuôi đi ngang gợi ý PM nên ưu tiên xem lại onboarding, cách đặt kỳ vọng hoặc giá trị ngay trong phiên đầu tiên.",
  },
  "ci-008": {
    prompt:
      "Một biểu đồ miền xếp chồng cho thấy tổng mức sử dụng đang tăng, nhưng phân khúc mới nhất lại thu hẹp bên trong phần xếp chồng. PM cần tránh kết luận nào?",
    choices: {
      A: "Tổng chung vẫn có thể tăng ngay cả khi một phân khúc suy yếu.",
      B: "Mọi phân khúc đều đang tăng trưởng vì đường biên trên cùng đi lên.",
      C: "Tỷ trọng của từng phân khúc đáng để kiểm tra thêm.",
      D: "Cần đối chiếu biểu đồ với số liệu chi tiết của từng phân khúc.",
      E: "Cơ cấu thành phần có thể thay đổi bên dưới một đường tổng đang đi lên.",
    },
    explanation:
      "Tổng tăng không đồng nghĩa với mọi thành phần đều tăng. Khi đọc biểu đồ xếp chồng, PM phải nhìn cả đường biên tổng thể lẫn độ dày riêng của từng phân khúc.",
  },
  "ci-009": {
    prompt:
      "Một biểu đồ heatmap theo cohort cho thấy các cohort mới hơn đều nhạt màu hơn ở mọi tuần so với các cohort cũ. Dấu hiệu này nhiều khả năng cảnh báo điều gì?",
    choices: {
      A: "Bảng màu đang chọn quá nhạt nên khó dùng.",
      B: "Người dùng cũ luôn mang lại ít giá trị hơn.",
      C: "Các cohort gần đây có thể giữ chân người dùng kém đi và cần chẩn đoán nguyên nhân.",
      D: "Nhóm phát triển chỉ nên theo dõi tổng số người dùng hoạt động.",
      E: "Biểu đồ cohort không thể hiện được các quy luật retention.",
    },
    explanation:
      "Nếu từng cohort mới hơn đều cho retention yếu hơn ở cùng độ tuổi sử dụng, chất lượng sản phẩm hoặc chất lượng tệp người dùng thu hút vào có thể đã giảm. Góc nhìn theo cohort giúp phát hiện điều này sớm hơn các chỉ số tổng hợp.",
  },
  "ci-010": {
    prompt:
      "Một biểu đồ ghi nhãn doanh thu tính theo hàng nghìn, nhưng PM lại đọc mốc $250 thành $250 thay vì $250,000. Đây là dạng lỗi gì?",
    choices: {
      A: "Lỗi về tính mùa vụ (seasonality).",
      B: "Lỗi về khoảng tin cậy (confidence interval).",
      C: "Lỗi đọc sai đơn vị và thang đo (scale).",
      D: "Lỗi lệch tỷ lệ mẫu (sample ratio mismatch).",
      E: "Lỗi định nghĩa cohort.",
    },
    explanation:
      "Đơn vị tính và thang đo là một phần gắn liền với dữ liệu biểu đồ. Đọc nhầm đơn vị hàng nghìn thành giá trị gốc làm quy mô con số lệch đi 1,000x và dễ dẫn tới sắp xếp sai thứ tự ưu tiên.",
  },
  "ci-011": {
    prompt:
      "Một biểu đồ dùng thang log (log-scale) hiển thị hai sản phẩm tăng trưởng thành hai đường song song. Điều này thường hàm ý gì?",
    choices: {
      A: "Hai sản phẩm có cùng mức tăng tuyệt đối sau mỗi kỳ.",
      B: "Hai sản phẩm không có mối liên hệ nào với nhau.",
      C: "Hai sản phẩm có thể đang tăng trưởng với tỷ lệ phần trăm tương đương nhau.",
      D: "Sản phẩm nhỏ hơn chắc chắn sẽ vượt qua sản phẩm lớn hơn.",
      E: "Biểu đồ chứng minh cả hai sản phẩm đều đang có lãi.",
    },
    explanation:
      "Trên thang log, độ dốc bằng nhau thường phản ánh tốc độ tăng trưởng tương đối hoặc tỷ lệ phần trăm gần giống nhau, chứ không phải mức tăng tuyệt đối bằng nhau. PM cần đọc đúng thang đo trước khi diễn giải độ dốc.",
  },
  "ci-012": {
    prompt:
      "Một biểu đồ đường có một điểm vọt cực đại phát sinh từ ngày khôi phục dữ liệu sau sự cố gián đoạn. PM nên làm gì trước khi nhận định xu hướng?",
    choices: {
      A: "Kẻ đường xu hướng đi qua điểm vọt đó và báo cáo đà tăng trưởng đang bứt tốc.",
      B: "Xóa toàn bộ dữ liệu trước ngày xuất hiện điểm vọt.",
      C: "Ghi chú rõ và tách riêng giá trị ngoại lai (outlier) đó khỏi xu hướng nền.",
      D: "Đổi biểu đồ đường sang biểu đồ tròn.",
      E: "Mặc định rằng mọi ngày sau đó đều sẽ đạt mức cao như điểm vọt này.",
    },
    explanation:
      "Những giá trị ngoại lai đã rõ nguyên nhân vận hành rất dễ làm méo nhận định về xu hướng. Ghi chú và tách riêng ngày khôi phục sự cố giúp PM không nhầm sai lệch từ hệ thống đo đạc thành hành vi thật của người dùng.",
  },
  "ci-013": {
    prompt:
      "Một biểu đồ tròn có tới 14 kênh thu hút người dùng nhỏ lẻ và ba lát cắt trông gần như bằng nhau. Vấn đề chính về khả năng đọc hiểu là gì?",
    choices: {
      A: "Biểu đồ tròn luôn cần có hiệu ứng chuyển động.",
      B: "Biểu đồ chứng minh các kênh này có ROI ngang nhau.",
      C: "Biểu đồ chỉ nên dùng các gam màu nóng.",
      D: "Biểu đồ tròn khó giúp so sánh nhiều hạng mục và các mức chênh lệch nhỏ.",
      E: "PM nên chia thêm nhiều lát cắt nữa để tăng độ chi tiết.",
    },
    explanation:
      "Biểu đồ tròn vốn yếu khi cần so sánh nhiều nhóm hoặc các khác biệt nhỏ về tỷ trọng. Một biểu đồ cột đã sắp xếp thứ tự hoặc bảng số liệu thường hỗ trợ PM ra quyết định tốt hơn.",
  },
  "ci-014": {
    prompt:
      "Một biểu đồ thống kê tổng số ticket hỗ trợ theo tháng. Lượng ticket tăng 25%, trong khi số người dùng hoạt động tăng 80%. Biểu đồ nào giúp trả lời đúng hơn câu hỏi liệu chất lượng có đi xuống hay không?",
    choices: {
      A: "Tổng số ticket lũy kế (cumulative) từ lúc ra mắt.",
      B: "Chỉ vẽ tổng số người dùng hoạt động.",
      C: "Biểu đồ tròn phân loại các nhóm ticket.",
      D: "Số ticket trên mỗi người dùng hoạt động hoặc trên mỗi 1,000 phiên sử dụng theo thời gian.",
      E: "Một biểu đồ bỏ nhãn trên trục tung.",
    },
    explanation:
      "Tổng số ticket thô có thể tăng đơn thuần vì quy mô sản phẩm lớn lên. Khi chuẩn hóa theo số người dùng hoạt động hoặc số phiên, PM mới thấy rõ trải nghiệm có thực sự phát sinh nhiều vấn đề hơn trên cùng một đơn vị sử dụng hay không.",
  },
  "ci-015": {
    prompt:
      "Một dashboard hiển thị tỷ lệ chuyển đổi qua từng tuần nhưng không kèm cỡ mẫu. Vì sao đây là một vấn đề?",
    choices: {
      A: "Không bao giờ nên vẽ tỷ lệ chuyển đổi theo từng tuần.",
      B: "Cỡ mẫu chỉ quan trọng đối với các biểu đồ doanh thu.",
      C: "PM chỉ nên báo cáo tuần có mức tăng lớn nhất.",
      D: "PM không thể đánh giá mức độ nhiễu hay tính ổn định nếu thiếu mẫu số.",
      E: "Biểu đồ chỉ nên dùng tỷ lệ chuyển đổi lũy kế (cumulative).",
    },
    explanation:
      "Tỷ lệ chuyển đổi đứng một mình mà thiếu ngữ cảnh mẫu số dễ che giấu những tập mẫu quá nhỏ và nhiều nhiễu. Cỡ mẫu giúp PM phân biệt biến động qua các tuần là ổn định hay chỉ là dao động ngẫu nhiên.",
  },
  "ci-016": {
    prompt:
      "Một bản đồ cho thấy doanh số cao ở California và Texas, nhưng không hiển thị doanh số bình quân đầu người. PM cần thận trọng với điều gì?",
    choices: {
      A: "Bản đồ không thể hiển thị dữ liệu sản phẩm.",
      B: "Luôn phải loại bỏ các bang lớn khỏi biểu đồ.",
      C: "Bản đồ chứng minh tiếp thị hiệu quả nhất tại hai bang đó.",
      D: "Quy mô dân số lớn có thể giải thích cho số lượng cao, nên có thể cần xem thêm theo tỷ lệ.",
      E: "Góc nhìn bình quân đầu người chỉ có ích cho bộ phận tài chính.",
    },
    explanation:
      "Dân số đông tự nhiên tạo ra sản lượng lớn ngay cả khi mức độ thâm nhập chỉ ở mức trung bình. Góc nhìn theo tỷ lệ hoặc bình quân đầu người giúp tách bạch quy mô thị trường khỏi sức mạnh tương đối.",
  },
  "ci-017": {
    prompt:
      "Một biểu đồ hộp (box plot) cho thấy thời gian tải trang trung vị đã cải thiện, nhưng bách phân vị thứ 95 lại tệ đi. Mối lo ngại nào của PM là phù hợp nhất?",
    choices: {
      A: "Sản phẩm đã cải thiện cho tất cả người dùng.",
      B: "Biểu đồ hộp không hợp lệ vì các phân vị biến động khác chiều nhau.",
      C: "Cần gỡ bỏ chỉ số trung vị khỏi các dashboard hiệu năng.",
      D: "Chỉ có thời gian tải trung bình mới quan trọng cho trải nghiệm người dùng.",
      E: "Độ trễ ở phần đuôi (tail latency) có thể đang làm hại một nhóm người dùng dù nhóm phổ thông đã cải thiện.",
    },
    explanation:
      "Trung vị tốt lên hoàn toàn có thể đi cùng phần đuôi xấu đi. Với hiệu năng sản phẩm, độ trễ ở các phân vị cao thường tác động trực tiếp tới nhóm người dùng đang bức xúc nhất và cần theo dõi như một chỉ số rào chắn (guardrail).",
  },
  "ci-018": {
    prompt:
      "Một biểu đồ chuyển đổi chỉ bắt đầu từ sau khi một cú sụt giảm lớn đã xảy ra, khiến đường số liệu gần đây trông ổn định. PM nên yêu cầu gì?",
    choices: {
      A: "Một biểu đồ ngắn hơn chỉ lấy đúng hai ngày cuối cùng.",
      B: "Một biểu đồ không có trục tung.",
      C: "Một biểu đồ tròn vẽ lại đúng dữ liệu chuyển đổi đó.",
      D: "Một biểu đồ sắp xếp theo giá trị chuyển đổi thay vì theo thời gian.",
      E: "Một khung thời gian dài hơn có cả mức nền (baseline) trước khi sụt giảm kèm các ghi chú sự kiện.",
    },
    explanation:
      "Khung thời gian hẹp rất dễ che khuất biến động thật. Khi đưa thêm giai đoạn nền trước đó cùng các ghi chú liên quan, PM mới đánh giá được mặt bằng hiện tại đang bình thường hay thực chất đã suy giảm.",
  },
  "ci-019": {
    prompt:
      "Một biểu đồ cho thấy giá trị đơn hàng trung bình đang tăng, nhưng biểu đồ histogram lại cho thấy đa số đơn hàng giữ nguyên và chỉ xuất hiện thêm vài đơn rất lớn. Kết luận nào xác đáng hơn?",
    choices: {
      A: "Mọi người dùng đều đang chi tiêu nhiều hơn.",
      B: "Biểu đồ histogram không liên quan tới giá trị đơn hàng trung bình.",
      C: "PM chỉ nên báo cáo duy nhất số trung bình.",
      D: "Biểu đồ chứng minh nên tăng giá bán cho tất cả mọi người.",
      E: "Các giá trị ngoại lai (outlier) có thể đang kéo số trung bình lên thay vì hành vi chung thực sự thay đổi.",
    },
    explanation:
      "Góc nhìn phân phối cho thấy số trung bình dịch chuyển trên diện rộng hay chỉ nhờ vài giá trị cực đại kéo theo. Điều này rất quan trọng trước khi đổi giá bán hoặc dự báo nhu cầu.",
  },
  "ci-020": {
    prompt:
      "Một dashboard dùng màu xanh lá cho mọi chỉ số tăng và màu đỏ cho mọi chỉ số giảm, áp dụng cho cả tỷ lệ churn lẫn tỷ lệ lỗi. Vấn đề về UX và dữ liệu ở đây là gì?",
    choices: {
      A: "Không bao giờ nên dùng màu xanh lá và màu đỏ trong dashboard.",
      B: "Mọi chỉ số tăng lên đều đáng ăn mừng.",
      C: "Chỉ nên đưa các chỉ số kinh doanh tích cực lên biểu đồ.",
      D: "Chỉ các chỉ số tài chính mới cần quy ước ý nghĩa màu sắc.",
      E: "Quy ước màu sắc cần phản ánh chiều biến động đó là tốt hay xấu đối với chỉ số.",
    },
    explanation:
      "Tỷ lệ churn hay tỷ lệ lỗi tăng lên là tín hiệu xấu dù con số đang đi lên. Màu sắc trên dashboard cần mã hóa hướng biến động tốt hay xấu theo bản chất chỉ số, thay vì gán máy móc cứ tăng là màu xanh.",
  },
  "ir-006": {
    prompt:
      "Ba nhóm người dùng cùng phàn nàn về thời gian thiết lập lâu, nhiều trường bắt buộc và tiến trình không rõ ràng. Suy luận sản phẩm nào có cơ sở vững nhất?",
    choices: {
      A: "Trang bảng giá là rào cản chính.",
      B: "Luồng onboarding nhiều khả năng đang có điểm nghẽn cần kiểm tra kỹ.",
      C: "Sản phẩm đang nhắm sai ngành khách hàng.",
      D: "Nhóm phát triển nên gỡ bỏ phần phân tích số liệu khỏi sản phẩm.",
      E: "Người dùng đang yêu cầu thêm nhiều phân quyền cho gói doanh nghiệp.",
    },
    explanation:
      "Các bằng chứng đều lặp lại quanh khâu thiết lập rườm rà, chứ không phải bảng giá, độ khớp ngành, công cụ phân tích hay phân quyền. Suy luận chắc chắn nhất luôn bám sát các quan sát lặp lại trực tiếp.",
  },
  "ir-007": {
    prompt:
      "Một PM quan sát thấy nhóm người dùng thực hiện đủ các bước lưu template, mời đồng đội và đặt lịch gửi báo cáo là nhóm duy nhất có retention cao. Giả thuyết nào hợp lý nhất?",
    choices: {
      A: "Chỉ riêng template đã đảm bảo giữ chân người dùng.",
      B: "Một chuỗi thao tác kết hợp có thể đại diện cho mức độ tiếp nhận sản phẩm thực chất.",
      C: "Mời đồng đội là hành động gây hại vì chỉ một số người dùng làm vậy.",
      D: "Báo cáo không liên quan gì tới retention.",
      E: "Khảo sát lúc onboarding là chỉ số duy nhất cần theo dõi.",
    },
    explanation:
      "Quy luật quan sát được gợi ý một cụm hành vi đi cùng nhau có thể đánh dấu mức độ tiếp nhận thực sự. Đây mới là giả thuyết để kiểm chứng, chưa phải bằng chứng cho thấy riêng lẻ hành động nào tạo ra retention.",
  },
  "ir-008": {
    prompt:
      "Một bảng số liệu cho thấy các cohort từ quảng cáo mạng xã hội có lượt đăng ký cao nhưng mức kích hoạt thấp, trong khi nhóm đến từ giới thiệu (referral) có ít lượt đăng ký hơn nhưng mức kích hoạt cao. Suy luận nào rút ra hợp lý nhất?",
    choices: {
      A: "Quảng cáo mạng xã hội luôn là kênh kém hiệu quả.",
      B: "Nguồn thu hút người dùng có thể dự báo phần nào ý định sử dụng hoặc độ phù hợp sản phẩm.",
      C: "Cần loại nhóm người dùng từ kênh giới thiệu khỏi phần phân tích.",
      D: "Mức độ kích hoạt không thể thay đổi theo từng kênh.",
      E: "Sản phẩm chỉ nên tối ưu tổng số lượt đăng ký.",
    },
    explanation:
      "Số liệu cho thấy chất lượng giữa các kênh có độ chênh rõ rệt. Dữ liệu này chưa chứng minh quảng cáo mạng xã hội lúc nào cũng tệ, nhưng gợi ý nguồn người dùng gắn với ý định sử dụng hoặc độ khớp sản phẩm.",
  },
  "ir-009": {
    prompt:
      "Số dự án tạo mới hằng tuần sau khi ra mắt tính năng template lần lượt là 4, 8, 16, 32. Quy luật đơn giản nào mô tả đúng nhất dãy số này?",
    choices: {
      A: "Tăng thêm 4 sau mỗi tuần.",
      B: "Tăng giảm luân phiên qua các tuần.",
      C: "Tăng gấp đôi sau mỗi tuần.",
      D: "Giảm đi một nửa sau mỗi tuần.",
      E: "Giữ nguyên không đổi sau tuần 2.",
    },
    explanation:
      "Mỗi giá trị sau đều gấp hai lần giá trị liền trước. PM vẫn cần tránh dự báo đà nhân đôi kéo dài vô hạn khi chưa có thêm bối cảnh, nhưng dãy số đã quan sát cho thấy mức tăng gấp đôi mỗi tuần.",
  },
  "ir-010": {
    prompt:
      "Một phân tích hỗ trợ khách hàng cho thấy ticket hóa đơn tăng vọt sau khi xuất hóa đơn, ticket mật khẩu tăng vọt sau đợt ép đặt lại mật khẩu, và ticket giao hàng tăng vọt sau khi đơn vị vận chuyển giao trễ. Quan sát này củng cố nguyên lý nào?",
    choices: {
      A: "Ticket hỗ trợ phát sinh ngẫu nhiên và không thể dự báo.",
      B: "Ticket hóa đơn là nguyên nhân gây ra ticket mật khẩu.",
      C: "Lượng ticket thường theo sau các sự kiện kích hoạt từ sản phẩm hoặc vận hành.",
      D: "Mọi nhóm ticket đều nên giao cho cùng một người phụ trách.",
      E: "PM nên gộp tất cả các nhóm ticket làm một.",
    },
    explanation:
      "Mỗi đợt tăng đột biến của ticket đều theo sau một sự kiện liên quan, nên quy luật hợp lý là nhu cầu hỗ trợ phát sinh theo sự kiện kích hoạt. Suy luận dừng ở mức mô tả quy luật, không khẳng định nhóm ticket này gây ra nhóm khác.",
  },
  "ir-011": {
    prompt:
      "Người dùng có thử bộ lọc nâng cao thường xuyên quay lại, nhưng các buổi phỏng vấn cho thấy nhiều người dùng mới không tìm thấy ngay cả bộ lọc cơ bản. Suy luận tiếp theo nào hợp lý nhất?",
    choices: {
      A: "Cần gỡ bỏ bộ lọc nâng cao khỏi sản phẩm.",
      B: "Người dùng mới không cần dùng bộ lọc.",
      C: "Khả năng tìm thấy bộ lọc có thể đang cản trở người dùng tiếp cận một hành vi giá trị.",
      D: "Retention không liên quan tới cách điều hướng trong sản phẩm.",
      E: "Giới hạn bộ lọc cơ bản cho gói doanh nghiệp vì nhóm dùng sâu có retention cao hơn.",
    },
    explanation:
      "Bằng chứng gắn việc dùng bộ lọc với retention và cho thấy người dùng mới gặp khó khi tìm công cụ này. Suy luận tốt nhất là rào cản về độ dễ thấy đang chặn người dùng tiếp cận một hành vi có giá trị.",
  },
  "ir-012": {
    prompt:
      "Một PM thấy mức độ sử dụng chung của một tính năng khá thấp, nhưng số ít đội ngũ dùng nó lại có tỷ lệ gia hạn cao và thường nhắc tới trong các buổi phỏng vấn. PM nên suy luận điều gì?",
    choices: {
      A: "Lượt dùng thấp chứng tỏ tính năng không có giá trị.",
      B: "Tỷ lệ gia hạn cao chứng minh chính tính năng đó tạo ra việc gia hạn.",
      C: "Tính năng này có thể giá trị với một phân khúc cụ thể dù tổng lượt dùng toàn hệ thống thấp.",
      D: "Cần xóa bỏ ngay tính năng đó trước khi phân tích thêm.",
      E: "Dữ liệu phỏng vấn luôn đáng ưu tiên hơn dữ liệu hành vi sử dụng.",
    },
    explanation:
      "Tổng mức sử dụng thấp dễ che khuất giá trị lớn mà tính năng mang lại cho một phân khúc hẹp hơn. PM nên kiểm tra độ khớp theo từng phân khúc trước khi quyết định gỡ bỏ hay nhân rộng đại trà.",
  },
  "ir-013": {
    prompt:
      "Nếu toàn bộ tài khoản doanh nghiệp rời bỏ (churn) đều chưa gán người quản trị phụ trách, còn các tài khoản ở lại thường có người phụ trách rõ ràng, giả thuyết nào mạnh nhất?",
    choices: {
      A: "Các tài khoản doanh nghiệp luôn churn vì cùng một lý do.",
      B: "Vai trò quản trị phụ trách không quan trọng vì đó không phải tính năng sản phẩm.",
      C: "Các tài khoản ở lại không bao giờ cần hỗ trợ.",
      D: "Việc thiếu một đầu mối phụ trách rõ ràng có thể liên quan tới rủi ro churn.",
      E: "Sản phẩm nên bỏ hẳn các vai trò quản trị viên.",
    },
    explanation:
      "Quy luật này ủng hộ mối liên hệ giữa tình trạng thiếu người phụ trách và rủi ro churn. Đây chưa phải bằng chứng nhân quả dứt khoát, nhưng đủ mạnh để đưa vào điều tra.",
  },
  "ir-014": {
    prompt:
      "Một sản phẩm ghi nhận nhiều phàn nàn về tốc độ tải chậm trên Android, tỷ lệ chuyển đổi trên Android thấp hơn và tỷ lệ treo ứng dụng trên Android cao hơn. Kết luận nào có cơ sở tốt nhất?",
    choices: {
      A: "Sản phẩm nên ngừng hỗ trợ người dùng trên web.",
      B: "Người dùng Android không thích thương hiệu này.",
      C: "Tỷ lệ chuyển đổi không liên quan tới độ ổn định kỹ thuật.",
      D: "Độ ổn định và hiệu năng trên Android nhiều khả năng xứng đáng tập trung điều tra.",
      E: "Nhóm sản phẩm nên đổi giá trên iOS trước tiên.",
    },
    explanation:
      "Nhiều tín hiệu độc lập cùng chỉ thẳng vào độ ổn định và hiệu năng trên Android. Suy luận này khoanh đúng nền tảng gặp vấn đề và đứng vững trên cả bằng chứng định tính lẫn định lượng.",
  },
  "ir-015": {
    prompt:
      "Chuỗi số lần vi phạm cam kết hỗ trợ (SLA) là 2, 4, 8, 16. Nếu quy luật này tiếp tục, con số tiếp theo là bao nhiêu?",
    choices: {
      A: "18",
      B: "20",
      C: "24",
      D: "32",
      E: "64",
    },
    explanation:
      "Dãy số tăng gấp đôi qua từng bước: 2, 4, 8, 16 rồi đến 32. PM cũng cần đặt câu hỏi liệu quy trình xử lý có đang xuống cấp theo cấp số nhân hay không.",
  },
  "ir-016": {
    prompt:
      "Những người bỏ dở bước thanh toán thường nhắc tới các khoản phí bất ngờ, và điểm rơi rụng lớn nhất xảy ra ngay sau khi hiển thị các khoản phí. Suy luận nào hợp lý nhất?",
    choices: {
      A: "Trang tìm kiếm mới là vấn đề chính.",
      B: "Người dùng không hứng thú với nhóm sản phẩm này.",
      C: "Không thể chẩn đoán lý do người dùng bỏ ngang bước thanh toán.",
      D: "Mức độ minh bạch về phí hoặc số tiền phí nhiều khả năng góp phần gây bỏ bước.",
      E: "Dời bảng chi tiết phí sang email biên lai sau thanh toán để làm mượt phễu.",
    },
    explanation:
      "Cả phản hồi người dùng lẫn thời điểm rơi rụng trong funnel đều chỉ vào các khoản phí như một tác nhân tiềm ẩn. Suy luận này chưa phải bằng chứng cuối cùng, nhưng là hướng có cơ sở nhất để thử nghiệm tiếp.",
  },
  "ir-017": {
    prompt:
      "Một PM so sánh ba lần ra mắt: lần nào giảm bước thiết lập thì tỷ lệ hoàn tất đều tăng, còn lần nào thêm bước thiết lập thì tỷ lệ hoàn tất đều giảm. PM nên suy luận gì?",
    choices: {
      A: "Các bước thiết lập không có liên hệ nào với tỷ lệ hoàn tất.",
      B: "Tỷ lệ hoàn tất sẽ luôn cải thiện đúng bằng một mức như nhau.",
      C: "Giả định mỗi bước cắt bỏ luôn cộng thêm đúng một mức điểm phần trăm cố định mãi mãi.",
      D: "Cần xóa sạch toàn bộ các trường thiết lập ngay lập tức.",
      E: "Quy trình thiết lập rườm rà dường như ảnh hưởng tới tỷ lệ hoàn tất và nên định hướng cho các thử nghiệm tới.",
    },
    explanation:
      "Bằng chứng lặp lại cùng một chiều hướng củng cố giả thuyết về ma sát thao tác. Phát hiện này nên dẫn dắt các thử nghiệm tương lai, đồng thời vẫn cân nhắc giá trị của từng trường thông tin, chất lượng người dùng và tác động ở các bước sau.",
  },
  "ir-018": {
    prompt:
      "Một sản phẩm bán hàng qua đội ngũ tư vấn (sales-led) ghi nhận người dùng tự trải nghiệm (self-serve) thường thất bại khi thiết lập đòi hỏi thông tin thu mua, trong khi nhóm có nhân viên bán hàng hỗ trợ lại hoàn tất được. Suy luận nào hợp lý nhất?",
    choices: {
      A: "Người dùng tự trải nghiệm không có ý định mua hàng.",
      B: "Nên loại người dùng có nhân viên bán hàng hỗ trợ khỏi phần phân tích.",
      C: "Dữ liệu thủ tục thu mua không liên quan tới khâu thiết lập.",
      D: "Ứng dụng nên ép mọi người dùng phải gọi trao đổi với bộ phận bán hàng.",
      E: "Lộ trình thiết lập hiện tại có thể lệch pha với bối cảnh và lượng thông tin sẵn có của nhóm tự trải nghiệm.",
    },
    explanation:
      "Cùng một yêu cầu khai báo có thể xoay xở được khi có nhân viên bán hàng hỗ trợ, nhưng lại quá nặng cho người tự thao tác. PM nên suy luận đây là vấn đề lệch bối cảnh sử dụng, không phải người dùng thiếu nhu cầu mua.",
  },
  "ir-019": {
    prompt:
      "Một bảng dữ liệu cho thấy các đội ngũ có thói quen lập kế hoạch hằng tuần thường dùng tính năng roadmap, trong khi các đội ngũ làm việc phát sinh theo vụ việc (ad hoc) chủ yếu chỉ dùng ghi chú. Suy luận nào hữu ích nhất?",
    choices: {
      A: "Ghi chú là một tính năng tệ.",
      B: "Nên bắt buộc mọi đội ngũ phải tuân theo lịch lập kế hoạch hằng tuần.",
      C: "Tính năng roadmap vô dụng với các nhóm nhỏ.",
      D: "Chính tính năng roadmap tạo ra thói quen lập kế hoạch.",
      E: "Mức độ trưởng thành trong quy trình làm việc của đội ngũ có thể định hình tính năng nào mang lại giá trị.",
    },
    explanation:
      "Dữ liệu gợi ý giá trị của tính năng phụ thuộc vào mức độ bài bản trong quy trình làm việc. PM nên phân tách nhu cầu theo từng phân khúc thay vì mặc định một tính năng nào đó tối ưu cho tất cả.",
  },
  "ir-020": {
    prompt:
      "Một PM nhận thấy mọi phiên onboarding nhận đánh giá thấp đều dính lỗi phân quyền, trong khi các phiên điểm cao rất hiếm khi gặp lỗi này. Hành động nào có cơ sở tốt nhất?",
    choices: {
      A: "Bỏ qua vấn đề phân quyền vì điểm đánh giá mang tính chủ quan.",
      B: "Thay khảo sát onboarding bằng khảo sát về mức giá.",
      C: "Gỡ bỏ hoàn toàn cơ chế phân quyền khỏi sản phẩm.",
      D: "Mặc định lỗi phân quyền là nguyên nhân duy nhất gây hỏng onboarding về lâu dài.",
      E: "Điều tra lỗi phân quyền như một tác nhân nhiều khả năng kéo tụt trải nghiệm onboarding.",
    },
    explanation:
      "Mô thức lặp đi lặp lại này đưa lỗi phân quyền thành nghi phạm hàng đầu. PM nên điều tra và thử nghiệm cách sửa mà không vội khẳng định đây là nguyên nhân duy nhất có thể xảy ra.",
  },
};
