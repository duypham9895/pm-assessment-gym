import type { LocalizedQuestionCopy } from "./types";

export const QUESTIONS_VI_SEED: Record<string, LocalizedQuestionCopy> = {
  "pa-001": {
    prompt:
      "Trong một signup funnel, tỷ lệ từ ghé thăm sang bắt đầu đăng ký đang ổn định, nhưng tỷ lệ từ bắt đầu sang xác minh xong giảm từ 58% xuống 41% sau khi sản phẩm thay đổi bước xác minh email. PM nên kiểm tra gì đầu tiên?",
    choices: {
      A: "Tăng chi cho kênh thu hút người dùng trả phí (paid acquisition) để bù lượng đăng ký hụt.",
      B: "Kiểm tra tình trạng gửi, độ trễ và log lỗi của email xác minh.",
      C: "Thiết kế lại trang bảng giá vì ít người dùng chuyển đổi hơn.",
      D: "Đổi chỉ số North Star sang số người dùng đã xác minh.",
      E: "Khảo sát khách hàng đã rời bỏ về retention dài hạn.",
    },
    explanation:
      "Mức sụt giảm bắt đầu đúng tại bước xác minh ngay sau một thay đổi liên quan. Cần chẩn đoán thẳng bước này trước khi đổi chiến thuật thu hút người dùng, bảng giá hay retention.",
  },
  "pa-002": {
    prompt:
      "DAU tăng 25% so với tháng trước, nhưng retention tuần 4 giảm từ 32% xuống 21%. Cách lý giải nào nhiều khả năng đúng nhất?",
    choices: {
      A: "Sản phẩm đang khỏe hơn vì DAU là chỉ số lớn hơn.",
      B: "Không thể so sánh retention khi tốc độ thu hút người dùng thay đổi.",
      C: "Đà tăng thu hút người dùng mới có thể đang che lấp tình trạng retention yếu hơn ở nhóm người dùng mới.",
      D: "Đội ngũ nên bỏ qua các cohort và chỉ tập trung vào tổng số người dùng hoạt động.",
      E: "Sản phẩm đã chạm ngưỡng bão hòa thị trường.",
    },
    explanation:
      "DAU tổng hợp vẫn có thể tăng khi có thêm nhiều người dùng mới vào sản phẩm, ngay cả khi chính nhóm đó quay lại ít hơn. Cohort retention tách bạch lượng người dùng mới thu hút được khỏi độ gắn bó thực của sản phẩm.",
  },
  "pa-003": {
    prompt:
      "Với một công cụ phân tích B2B mang lại giá trị khi các đội ngũ ra quyết định định kỳ, chỉ số nào phù hợp nhất làm North Star?",
    choices: {
      A: "Tổng số tài khoản đã đăng ký.",
      B: "Số dashboard hàng tháng tạo ra và có ít nhất 2 thành viên trong nhóm cùng xem.",
      C: "Số bài viết trung tâm trợ giúp đã xuất bản.",
      D: "Lượt truy cập website từ tìm kiếm trả phí.",
      E: "Tổng số email do bộ phận marketing gửi đi.",
    },
    explanation:
      "Một North Star hữu ích phải phản ánh giá trị mang lại cho khách hàng. Hoạt động cùng tạo và xem dashboard bám sát nhịp ra quyết định định kỳ của đội ngũ hơn số tài khoản hay các chỉ số thu hút đầu vào.",
  },
  "pa-004": {
    prompt:
      "Một module gợi ý mới đạt tỷ lệ sử dụng 70%, nhưng tỷ lệ chuyển đổi checkout chung lại giảm 4%. Phân tích tiếp theo nào tốt nhất?",
    choices: {
      A: "Tuyên bố module thành công vì tỷ lệ sử dụng cao.",
      B: "Gỡ bỏ checkout vì đây là chỉ số đi xuống.",
      C: "So sánh tỷ lệ chuyển đổi checkout giữa nhóm tiếp xúc và nhóm chưa tiếp xúc module, kèm các chỉ số guardrail theo từng phân khúc.",
      D: "Đổi chỉ số theo dõi từ tỷ lệ chuyển đổi sang lượt xem trang.",
      E: "Đợi thêm 1 quý rồi mới xem dữ liệu.",
    },
    explanation:
      "Tỷ lệ sử dụng chỉ cho biết người dùng có tương tác với module, chưa cho biết nó có cải thiện kết quả kinh doanh hay không. Phân tách nhóm tiếp xúc với chưa tiếp xúc và rà các chỉ số guardrail theo phân khúc giúp khoanh vùng đúng tác động.",
  },
  "pa-005": {
    prompt:
      "Tỷ lệ kích hoạt (activation) tăng từ 44% lên 51%, nhưng chuyển đổi trả phí đứng yên. Trong cây chỉ số (metric tree), câu hỏi nào cần đặt ra tiếp theo?",
    choices: {
      A: "Người dùng đã kích hoạt có chạm tới các hành vi dự báo khả năng chuyển sang trả phí không?",
      B: "Đội ngũ đã đăng đủ release notes chưa?",
      C: "Đội ngũ kinh doanh có thể gọi điện cho từng người dùng mới không?",
      D: "Có nên gỡ chuyển đổi trả phí khỏi dashboard không?",
      E: "Có nên tính luôn bước kích hoạt là một gói trả phí không?",
    },
    explanation:
      "Cây chỉ số dùng để kiểm tra cách chỉ số này dẫn dắt chỉ số kia. Nếu kích hoạt tăng mà chuyển đổi trả phí không nhúc nhích, hãy kiểm tra xem hành vi kích hoạt hiện tại có thực chất hay đang quá nông.",
  },
  "dl-001": {
    prompt:
      "Một thử nghiệm ghi nhận mức tăng +2.0 điểm phần trăm với khoảng tin cậy 95% từ +0.4 đến +3.6 điểm phần trăm. Kết quả này hàm ý gì?",
    choices: {
      A: "Có 95% khả năng mức tăng thực tế bằng đúng +2.0 điểm phần trăm.",
      B: "Khoảng tin cậy phù hợp với một tác động dương, nhưng độ lớn chính xác vẫn chưa chắc chắn.",
      C: "Kết quả chứng minh mọi phân khúc đều cải thiện.",
      D: "Thử nghiệm không hợp lệ vì khoảng tin cậy rộng hơn 1 điểm phần trăm.",
      E: "PM nên bỏ qua kết quả này vì khoảng tin cậy không hữu ích.",
    },
    explanation:
      "Khoảng tin cậy đưa ra vùng giá trị hợp lý cho tác động dựa trên các giả định của thử nghiệm. Khoảng này nằm trên mức 0, nhưng vẫn còn độ bất định về độ lớn thực tế của tác động.",
  },
  "dl-002": {
    prompt:
      "Một trang đích (landing page) có 6 chuyển đổi trên 20 lượt ghé thăm vào thứ Hai và 44 chuyển đổi trên 400 lượt ghé thăm vào thứ Ba. Vì sao sẽ rủi ro nếu diễn giải quá mức tỷ lệ 30% của thứ Hai?",
    choices: {
      A: "Mẫu ngày thứ Hai nhỏ nên tỷ lệ có phương sai lớn.",
      B: "Không thể so sánh tỷ lệ chuyển đổi giữa các ngày.",
      C: "Thứ Ba chắc chắn tệ hơn vì có nhiều lượt ghé thăm hơn.",
      D: "Số lượng chuyển đổi thô luôn tốt hơn tỷ lệ chuyển đổi.",
      E: "Tỷ lệ 30% đồng nghĩa trang đích đã đạt product-market fit.",
    },
    explanation:
      "Cỡ mẫu nhỏ rất dễ sinh ra tỷ lệ nhiễu. Con số 6 chuyển đổi trên 20 lượt ghé thăm vào thứ Hai quá mỏng để coi là ước lượng ổn định khi chưa có thêm dữ liệu.",
  },
  "dl-003": {
    prompt:
      "Giá trị đơn hàng trung bình tăng từ $42 lên $57 sau khi một khách hàng doanh nghiệp đặt đơn $20,000. PM nên kiểm tra gì trước khi khẳng định mức chi tiêu cải thiện trên diện rộng?",
    choices: {
      A: "Trung vị (median) và phân phối giá trị các đơn hàng.",
      B: "Chỉ xem giá trị đơn hàng cao nhất.",
      C: "Tổng giá trị giao dịch gộp cộng dồn mà không tách theo phân khúc khách hàng.",
      D: "Tốc độ tăng doanh thu theo tuần mà không kiểm tra số lượng đơn hay cơ cấu khách hàng.",
      E: "Chỉ xem số trung bình (mean) không cần ngữ cảnh vì trung bình rất ít bị lệch.",
    },
    explanation:
      "Một giá trị ngoại lai lớn có thể kéo số trung bình (mean) đi lên trong khi hành vi số đông người dùng không đổi. Trung vị (median), các phân vị và phân phối dữ liệu sẽ cho thấy mức dịch chuyển diễn ra diện rộng hay chỉ do ngoại lai kéo lên.",
  },
  "dl-004": {
    prompt:
      "Kênh A chuyển đổi ở mức 8% trên 100 lượt ghé thăm. Kênh B chuyển đổi ở mức 3% trên 900 lượt ghé thăm. Tỷ lệ chuyển đổi gộp (blended) là bao nhiêu?",
    choices: {
      A: "5.5%, tính theo trung bình cộng đơn giản của 8% và 3%.",
      B: "3.5%, vì tổng số chuyển đổi là 35 trên 1,000 lượt.",
      C: "8.0%, vì Kênh A có tỷ lệ cao hơn.",
      D: "3.0%, vì Kênh B có nhiều lưu lượng hơn.",
      E: "11.0%, vì nên cộng hai tỷ lệ lại với nhau.",
    },
    explanation:
      "Trung bình có trọng số phải tính theo lưu lượng truy cập. Kênh A tạo ra 8 chuyển đổi và Kênh B tạo ra 27 chuyển đổi, cộng thành 35 chuyển đổi trên 1,000 lượt ghé thăm.",
  },
  "dl-005": {
    prompt:
      "Một mô hình chống gian lận gắn cờ 90% giao dịch gian lận, nhưng gian lận chỉ chiếm 1% tổng giao dịch. PM phải cân nhắc gì trước khi vội mừng vì lượng cảnh báo cao?",
    choices: {
      A: "Tỷ lệ nền (base rate) và gánh nặng cảnh báo nhầm (false positive) lên khâu vận hành.",
      B: "Chỉ cần độ phủ (recall), vì bắt phần lớn gian lận là đủ để đánh giá thành công.",
      C: "Chỉ cần tổng lượng cảnh báo, vì càng nhiều cảnh báo thì càng phát hiện nhiều gian lận.",
      D: "Số giao dịch gắn cờ qua từng tuần mà không chuẩn hóa theo tổng lượng giao dịch.",
      E: "Chỉ xem điểm số mô hình có tăng trên tập dữ liệu huấn luyện hay không.",
    },
    explanation:
      "Khi sự kiện gốc rất hiếm, ngay cả một bộ phát hiện mạnh vẫn có thể tạo ra nhiều cảnh báo nhầm. Tỷ lệ nền (base rate) quyết định trực tiếp chi phí vận hành và tác động lên người dùng.",
  },
  "ci-001": {
    prompt:
      "Một biểu đồ đường cho thấy chuyển đổi tăng từ 7.8% lên 8.2%, nhưng trục tung bắt đầu từ 7.5%. PM cần dè chừng điều gì?",
    choices: {
      A: "Trục bị cắt ngắn có thể phóng đại về mặt thị giác một thay đổi tuyệt đối vốn rất nhỏ.",
      B: "Biểu đồ này chứng minh thay đổi có ý nghĩa thống kê.",
      C: "Nên đổi chỉ số sang số người dùng tích lũy.",
      D: "Trục hoành luôn phải bắt đầu từ 0.",
      E: "Không thể tin tưởng các biểu đồ chuyển đổi.",
    },
    explanation:
      "Trục tung có dải hẹp dễ làm một biến động nhỏ trông như nhảy vọt. PM nên đánh giá cả biểu đồ lẫn độ chênh lệch tuyệt đối.",
  },
  "ci-002": {
    prompt:
      "Số đăng ký tích lũy tăng mỗi ngày, trong khi số đăng ký mới hàng ngày đã giảm suốt 2 tuần. Nhận định nào chính xác nhất?",
    choices: {
      A: "Tăng trưởng chắc chắn đang tăng tốc vì số đăng ký tích lũy tăng.",
      B: "Lượng thu hút người dùng mới hàng ngày đang yếu đi dù đường tích lũy vẫn tiếp tục tăng.",
      C: "Biểu đồ tích lũy không hợp lệ vì nó không bao giờ giảm.",
      D: "Retention đang tốt lên vì người dùng tích lũy tăng.",
      E: "Chỉ báo cáo con số tích lũy vì biến động theo ngày gây nhiễu.",
    },
    explanation:
      "Chỉ số tích lũy đương nhiên tăng mỗi khi có thêm người dùng mới. Số đăng ký mới hàng ngày mới bộc lộ tốc độ thu hút hiện tại và vẫn có thể giảm khi tổng tích lũy đi lên.",
  },
  "ci-003": {
    prompt:
      "Một biểu đồ hai trục cho thấy chi phí quảng cáo và doanh thu cùng biến động giống nhau, nhưng hai trục dùng thang đo rất khác nhau. Kết luận nào an toàn nhất?",
    choices: {
      A: "Chi phí quảng cáo đã tạo ra toàn bộ tăng trưởng doanh thu.",
      B: "Tương quan thị giác có tính gợi mở, nhưng PM cần một phân tích nhân quả chặt chẽ hơn.",
      C: "Doanh thu sẽ bằng 0 nếu không chạy quảng cáo.",
      D: "Biểu đồ hai trục luôn chứng minh được quan hệ nhân quả.",
      E: "Tăng ngay ngân sách quảng cáo theo đúng độ dốc của trục tung thứ hai.",
    },
    explanation:
      "Hai trục thang đo khác nhau có thể làm hai chuỗi số liệu không liên quan trông như ăn khớp. Biểu đồ giúp đặt hướng điều tra, nhưng không chứng minh quan hệ nhân quả.",
  },
  "ci-004": {
    prompt:
      "Biểu đồ người dùng hoạt động theo tuần luôn vọt lên mỗi thứ Hai và tụt xuống mỗi thứ Bảy. Một chiến dịch vừa khởi chạy vào thứ Hai. PM nên làm gì trước khi ghi nhận công cho chiến dịch?",
    choices: {
      A: "So sánh với quy luật mùa vụ ngày thường trong tuần và các ngày thứ Hai trước đó.",
      B: "Ghi công ngay cho chiến dịch vì ngày khởi chạy có nhịp tăng vọt.",
      C: "Lấy trực tiếp số ngày thứ Hai so với ngày thứ Bảy để đo toàn bộ mức tăng của chiến dịch.",
      D: "Dùng người dùng tích lũy thay cho người dùng theo tuần.",
      E: "Chuyển mọi đợt ra mắt sang thứ Bảy.",
    },
    explanation:
      "Dữ liệu vốn đã mang tính mùa vụ theo thứ trong tuần. Đối chiếu ngày thứ Hai chạy chiến dịch với các ngày thứ Hai trước giúp tách nhịp biến động quen thuộc khỏi tác động chiến dịch.",
  },
  "ci-005": {
    prompt:
      "Số phiếu hỗ trợ (ticket) tăng gấp đôi sau khi lưu lượng truy cập tăng gấp ba. Biểu đồ nào cho thấy rõ nhất liệu trải nghiệm có tệ đi hay không?",
    choices: {
      A: "Số ticket trên 1,000 người dùng hoạt động theo thời gian.",
      B: "Chỉ xem tổng số ticket.",
      C: "Chỉ xem tổng số người dùng hoạt động.",
      D: "Biểu đồ tròn tổng ticket từ trước tới nay.",
      E: "Tổng ticket tích lũy từ ngày ra mắt.",
    },
    explanation:
      "Số lượng tuyệt đối tăng có thể đơn thuần vì lưu lượng tăng. Một tỷ lệ chuẩn hóa, chẳng hạn số ticket trên nhóm người dùng hoạt động, cho thấy gánh nặng hỗ trợ trên mỗi người dùng có tệ đi hay không.",
  },
  "ir-001": {
    prompt:
      "Phỏng vấn cho thấy người dùng mới hiểu giá trị sản phẩm. Dữ liệu phân tích ghi nhận 62% bỏ cuộc khi thiết lập tài khoản. Các ticket nhắc tới email xác minh đến trễ. Kết luận nào có cơ sở nhất?",
    choices: {
      A: "Thông điệp giá trị sản phẩm chưa rõ ràng.",
      B: "Khâu thiết lập nhiều khả năng gặp trục trặc vận hành hoặc gửi email đáng kiểm tra.",
      C: "Đội ngũ nên thiết kế lại bảng giá trước.",
      D: "Retention mới là vấn đề chính.",
      E: "Người dùng không thuộc phân khúc mục tiêu.",
    },
    explanation:
      "Nhiều tín hiệu cùng trỏ về khâu thiết lập và xác minh, chứ không phải độ rõ của giá trị sản phẩm hay bảng giá. Suy luận vững nhất bám theo các bằng chứng lặp lại.",
  },
  "ir-002": {
    prompt:
      "3 đợt ra mắt thêm trường hồ sơ bắt buộc làm tỷ lệ hoàn tất giảm 9%, 11% và 10%. 2 đợt ra mắt bỏ trường bắt buộc giúp tỷ lệ hoàn tất tăng 7% và 8%. Quy luật nào có cơ sở nhất?",
    choices: {
      A: "Các trường bắt buộc nhiều khả năng tăng thêm ma sát trong onboarding.",
      B: "Chất lượng hồ sơ không liên quan đến onboarding.",
      C: "Tỷ lệ hoàn tất luôn thay đổi đúng 10%.",
      D: "Bỏ trường thông tin luôn cải thiện retention.",
      E: "Đợt ra mắt tiếp theo nên thêm nhiều trường hơn.",
    },
    explanation:
      "Hướng biến động lặp lại qua các đợt ra mắt tương đồng ủng hộ giả thuyết về ma sát onboarding. Tuy nhiên, nó chưa chứng minh mọi chỉ số hạ nguồn đều tốt lên hay mức tác động luôn giữ đúng một con số.",
  },
  "ir-003": {
    prompt:
      "Trong một bảng, mọi phân khúc có thời gian phản hồi dưới 1 giây đều đạt mức hài lòng trên 80%. Mọi phân khúc trên 3 giây đều có mức hài lòng dưới 55%. Giả thuyết tiếp theo nào thuyết phục nhất?",
    choices: {
      A: "Cải thiện thời gian phản hồi chậm có thể nâng mức độ hài lòng.",
      B: "Mức độ hài lòng cao làm thời gian phản hồi nhanh hơn.",
      C: "Giá bán chắc chắn đang quá cao.",
      D: "Thời gian phản hồi không liên quan.",
      E: "Mọi người dùng đều hành xử giống hệt nhau.",
    },
    explanation:
      "Quy luật trên gợi ý thời gian phản hồi là yếu tố tác động khả dĩ đáng kiểm tra. Đó là một giả thuyết, chưa phải bằng chứng nhân quả.",
  },
  "ir-004": {
    prompt:
      "Một PM đối chiếu các gói: người dùng Basic chủ yếu hỏi tính năng xuất dữ liệu, người dùng Pro hỏi cộng tác nhóm, còn người dùng Enterprise hỏi phân quyền. Suy luận sản phẩm nào hợp lý nhất?",
    choices: {
      A: "Các phân khúc khác nhau nhiều khả năng có mức độ trưởng thành khác nhau về nhu cầu công việc (JTBD).",
      B: "Mọi gói đều cần cùng một tính năng tiếp theo.",
      C: "Người dùng Enterprise không quan tâm tới cộng tác nhóm.",
      D: "Nên loại bỏ người dùng Basic khỏi sản phẩm.",
      E: "Yêu cầu từ người dùng chứng minh tính năng nào sẽ tăng doanh thu mạnh nhất.",
    },
    explanation:
      "Mẫu yêu cầu gợi ý mức độ trưởng thành và ngữ cảnh sử dụng khác nhau theo phân khúc. Dữ kiện này nên dẫn đường cho xếp ưu tiên, nhưng chỉ riêng yêu cầu chưa chứng minh được tác động doanh thu.",
  },
  "ir-005": {
    prompt:
      "Chuỗi tỷ lệ chuyển đổi từ dùng thử sang trả phí theo tuần là 12%, 13%, 13%, 19%, 20%, 20%. Trang bảng giá đã thay đổi trước tuần 4. Suy luận nào chuẩn xác nhất?",
    choices: {
      A: "Thay đổi ở trang bảng giá có thể liên quan tới bước nhảy mặt bằng tỷ lệ và cần kiểm tra thêm.",
      B: "Tỷ lệ này sẽ tăng mãi mãi.",
      C: "Dữ liệu 3 tuần đầu không hợp lệ.",
      D: "Sản phẩm không có tính mùa vụ.",
      E: "Trang bảng giá chắc chắn đã gây ra thay đổi này.",
    },
    explanation:
      "Tỷ lệ có dấu hiệu dịch chuyển lên mặt bằng cao hơn sau lần thay đổi, đủ cơ sở để kiểm tra sâu hơn. Thời điểm quan sát trùng khớp đơn thuần chưa đủ chứng minh quan hệ nhân quả.",
  },
  "di-001": {
    prompt:
      "Tỷ lệ chuyển đổi chung tăng từ 5.0% lên 5.4%, nhưng mobile giảm từ 4.0% xuống 3.5% và desktop giảm từ 8.0% xuống 7.6%. Điều gì nhiều khả năng giải thích cho mức tăng chung?",
    choices: {
      A: "Cơ cấu lưu lượng đã dịch chuyển sang phân khúc desktop có tỷ lệ chuyển đổi cao hơn.",
      B: "Cả hai phân khúc đều cải thiện.",
      C: "Dữ liệu chứng minh mobile làm desktop sụt giảm.",
      D: "Không thể phân tách phân khúc cho tỷ lệ chuyển đổi.",
      E: "Tỷ lệ chung luôn là chỉ số duy nhất đáng quan tâm.",
    },
    explanation:
      "Đây là mẫu hình dịch chuyển cơ cấu phân khúc khớp với nghịch lý Simpson: từng phân khúc đều giảm, nhưng con số gộp lại tăng vì tỷ trọng lưu lượng dồn sang phân khúc có tỷ lệ chuyển đổi cao hơn.",
  },
  "di-002": {
    prompt:
      "Một tuần chạy chiến dịch có doanh thu cao hơn mức nền 18%, nhưng cùng tuần này năm ngoái dù không có chiến dịch cũng cao hơn mức nền 20%. PM nên kết luận gì trước tiên?",
    choices: {
      A: "Tính mùa vụ có thể giải thích mức tăng này, nên cần một phép đối chiếu chặt chẽ hơn.",
      B: "Chiến dịch chắc chắn tạo ra toàn bộ mức tăng.",
      C: "Chiến dịch làm hại doanh thu vì 18 nhỏ hơn 20.",
      D: "So sánh cùng kỳ năm trước không bao giờ hữu ích.",
      E: "Không nên dùng doanh thu khi phân tích chiến dịch.",
    },
    explanation:
      "Mức tăng mùa vụ tương đương trong lịch sử làm yếu đi nhận định trước-sau đơn giản. PM cần một đối chứng giả định (counterfactual) tốt hơn, chẳng hạn ghép cặp giai đoạn tương đồng hoặc dùng nhóm holdout.",
  },
  "di-003": {
    prompt:
      "Một bảng cho thấy Enterprise có 2,000 người dùng với ARPU $400, SMB có 20,000 người dùng với ARPU $45, và Consumer có 200,000 người dùng với ARPU $4. Chỉ dựa vào bảng này, nên ưu tiên cơ hội nào?",
    choices: {
      A: "Không mặc định chọn nhóm nào; cần ước tính tác động, độ tin cậy, công sức và độ khớp chiến lược.",
      B: "Enterprise vì ARPU cao nhất.",
      C: "Consumer vì số người dùng nhiều nhất.",
      D: "SMB vì nằm ở mức giữa.",
      E: "Xóa ngay phân khúc có ARPU thấp nhất.",
    },
    explanation:
      "Một bảng số liệu có thể phác khung cơ hội, nhưng xếp ưu tiên đòi hỏi tiềm năng tác động, độ tin cậy, công sức và bối cảnh chiến lược. Chỉ riêng ARPU cao nhất hay quy mô lớn nhất đều chưa đủ.",
  },
  "di-004": {
    prompt:
      "Số lượt khách rời bỏ (churn) hàng tháng tăng từ 500 lên 650 trong khi khách hàng hoạt động tăng từ 10,000 lên 15,000. Tỷ lệ churn đã thay đổi thế nào?",
    choices: {
      A: "Giảm từ 5.0% xuống khoảng 4.3%.",
      B: "Tăng từ 5.0% lên 6.5%.",
      C: "Giữ nguyên hoàn toàn không đổi.",
      D: "Không thể tính từ các con số này.",
      E: "Thành 30% vì số lượt churn tăng 30%.",
    },
    explanation:
      "Tỷ lệ churn lấy số rời bỏ chia cho tập khách hàng hoạt động. 500/10,000 là 5.0%; 650/15,000 xấp xỉ 4.3%, nên tỷ lệ thực chất giảm dù số lượng tuyệt đối tăng.",
  },
  "di-005": {
    prompt:
      "Một bảng thống kê sử dụng cho thấy 5% người dùng tạo ra 70% số dự án. Cách diễn giải nào tốt nhất với PM?",
    choices: {
      A: "Nhóm người dùng chuyên sâu (power users) dẫn dắt phần lớn lượng tạo mới; cần kiểm tra sản phẩm phục vụ tốt cả nhóm chuyên sâu lẫn nhóm phổ thông chưa.",
      B: "Dữ liệu chắc chắn sai vì mức sử dụng phải chia đều.",
      C: "Người dùng phổ thông không có giá trị và nên chặn bớt.",
      D: "Số dự án trung bình trên mỗi người dùng đã đủ để hiểu hành vi.",
      E: "Tạo dự án không liên quan tới giá trị sản phẩm.",
    },
    explanation:
      "Phân phối lệch khiến giá trị trung bình dễ che khuất khác biệt giữa các nhóm người dùng. PM cần tìm hiểu riêng giá trị với nhóm power user và mức độ kích hoạt của nhóm phổ thông.",
  },
  "ab-001": {
    prompt:
      "Một A/B test ở bước checkout cho thấy chuyển đổi tăng +3.2% với p=0.04, nhưng nhóm thử nghiệm có ít hơn nhóm đối chứng 18% người dùng. PM nên làm gì trước tiên?",
    choices: {
      A: "Triển khai biến thể vì p < 0.05.",
      B: "Kiểm tra lệch tỷ lệ mẫu (sample ratio mismatch) trước khi ra quyết định.",
      C: "Kéo dài thử nghiệm tới khi mức tăng chuyển đổi đạt 5%.",
      D: "Đổi chỉ số chính sang doanh thu trên mỗi lượt ghé thăm.",
      E: "Bỏ qua vấn đề vì chuyển đổi đã có ý nghĩa thống kê.",
    },
    explanation:
      "Chênh lệch phân bổ bất thường có thể báo hiệu lệch tỷ lệ phân bổ mẫu (SRM) và làm mất hiệu lực thử nghiệm. Hãy điều tra lỗi chia nhóm, ghi nhận log hoặc điều kiện tham gia trước khi tin vào p-value.",
  },
  "ab-002": {
    prompt:
      "Một biến thể giúp chuyển đổi đăng ký tăng 4%, nhưng số ticket hỗ trợ trên mỗi đăng ký lại tăng 35%. Thái độ ra quyết định nào đúng đắn nhất?",
    choices: {
      A: "Triển khai ngay vì chỉ số chính đã cải thiện.",
      B: "Xem xét mức suy giảm ở chỉ số guardrail trước khi quyết định mức tăng có đáng đánh đổi không.",
      C: "Bỏ qua ticket hỗ trợ vì đó không phải doanh thu.",
      D: "Tuyên bố thử nghiệm chưa có kết luận vì hễ guardrail biến động là thử nghiệm mất hiệu lực.",
      E: "Đổi chỉ số chính sau khi đã thấy kết quả.",
    },
    explanation:
      "Guardrail sinh ra để phát hiện tác dụng phụ gây hại. Một mức tăng ở chỉ số chính vẫn có thể là đánh đổi bất lợi nếu gánh nặng hỗ trợ hay trải nghiệm người dùng tệ đi đáng kể.",
  },
  "ab-003": {
    prompt:
      "Một thử nghiệm có 400 người dùng mỗi nhánh cho mức tăng +6% nhưng p=0.18. Cỡ mẫu dự kiến là 3,000 người mỗi nhánh. PM nên nói gì?",
    choices: {
      A: "Thử nghiệm chứng minh không hề có tác động.",
      B: "Kết quả chưa đạt ý nghĩa thống kê; tiếp tục chạy nếu thiết kế thử nghiệm vẫn hợp lệ.",
      C: "Triển khai luôn vì +6% là mức tăng lớn.",
      D: "Dừng và chạy lại mỗi ngày cho đến khi p < 0.05.",
      E: "Hạ mức tin cậy xuống sau khi đã xem dữ liệu.",
    },
    explanation:
      "Thử nghiệm chưa chạm cỡ mẫu dự kiến, nên kết quả chưa đạt ý nghĩa thống kê không chứng minh là vô tác dụng. Tiếp tục theo đúng thiết kế đã định nếu không phát hiện vấn đề về tính hợp lệ.",
  },
  "ab-004": {
    prompt:
      "Một thử nghiệm phát hiện mức tăng chuyển đổi +0.1% với p=0.01, nhưng đội kỹ thuật ước tính cần 2 tháng dọn dẹp hệ thống mới triển khai được. Điều gì quan trọng nhất tiếp theo?",
    choices: {
      A: "Ý nghĩa thực tiễn về kinh doanh và chi phí cơ hội, không chỉ riêng ý nghĩa thống kê.",
      B: "Chỉ riêng p-value, vì p=0.01 luôn đồng nghĩa phải triển khai.",
      C: "Thử nghiệm có chạy vào thứ Ba hay không.",
      D: "Đổi chỉ số để mức tăng trông lớn hơn.",
      E: "Bỏ qua công sức kỹ thuật vì người dùng không nhìn thấy.",
    },
    explanation:
      "Một tác động đáng tin cậy về mặt thống kê vẫn có thể quá nhỏ để xứng với chi phí bỏ ra. Quyết định của PM đòi hỏi cân nhắc ý nghĩa thực tiễn về kinh doanh, công sức thực hiện và chi phí cơ hội.",
  },
  "ab-005": {
    prompt:
      "Một thử nghiệm thiết kế lại giao diện rất khả quan trong 2 ngày đầu, rồi trượt dần về mức trung tính ở ngày 14. PM cần cân nhắc rủi ro nào?",
    choices: {
      A: "Hiệu ứng mới lạ (novelty effect) hoặc thiên lệch dừng sớm.",
      B: "Lệch tỷ lệ phân bổ mẫu (SRM) không thể xảy ra sau ngày thứ 2.",
      C: "2 ngày đầu tiên luôn là dữ liệu duy nhất đáng tin.",
      D: "Nên triển khai bản thiết kế mới trước khi người dùng kịp thích nghi.",
      E: "Thử nghiệm chạy lâu hơn luôn tạo ra kết quả sai.",
    },
    explanation:
      "Giao diện mới có thể tạm thời làm đổi hành vi chỉ vì sự mới lạ. Chờ hết thời lượng dự kiến giúp tránh dừng sớm và tránh ra quyết định theo hiệu ứng mới lạ.",
  },
};
