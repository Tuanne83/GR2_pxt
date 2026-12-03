-- Chạy trên gr2_qltn với -v instructor_id=<ID giảng viên GV001>.
-- Câu hỏi tổng hợp, không gọi AI và không tham chiếu tệp thật.
BEGIN;
INSERT INTO question_sets (
  id, material_id, created_by, page_from, page_to, requested_count,
  ratio_recognize, ratio_understand, ratio_apply, language,
  generated_count, status, completed_at
) VALUES (
  '00000000-0000-4000-8000-00000000a502',
  '00000000-0000-4000-8000-00000000a501', :'instructor_id'::uuid,
  1, 4, 3, 34, 33, 33, 'vi', 3, 'pending_review', now()
) ON CONFLICT (id) DO NOTHING;

INSERT INTO draft_questions (
  id, question_set_id, order_no, stem, bloom_level, explanation,
  source_material_id, source_page, source_section, is_multi_answer
) VALUES
(
  '00000000-0000-4000-8000-00000000a511',
  '00000000-0000-4000-8000-00000000a502', 1,
  'Địa chỉ IP được dùng để làm gì trong mạng máy tính?', 'recognize',
  'Địa chỉ IP xác định thiết bị ở tầng mạng để gói tin được định tuyến đến đúng đích.',
  '00000000-0000-4000-8000-00000000a501', 1, 'Địa chỉ IP', false
),
(
  '00000000-0000-4000-8000-00000000a512',
  '00000000-0000-4000-8000-00000000a502', 2,
  'Vì sao bộ định tuyến cần bảng định tuyến khi chuyển gói tin?', 'understand',
  'Bảng định tuyến cho biết cổng ra hoặc chặng tiếp theo phù hợp với địa chỉ đích.',
  '00000000-0000-4000-8000-00000000a501', 2, 'Định tuyến', false
),
(
  '00000000-0000-4000-8000-00000000a513',
  '00000000-0000-4000-8000-00000000a502', 3,
  'Một máy không truy cập được mạng khác; cần kiểm tra những cấu hình nào trước?', 'apply',
  'Địa chỉ IP, subnet mask và default gateway cùng quyết định khả năng gửi gói ra ngoài mạng cục bộ.',
  '00000000-0000-4000-8000-00000000a501', 3, 'Cấu hình mạng', true
) ON CONFLICT (id) DO NOTHING;

INSERT INTO draft_options (id, draft_question_id, label, content, is_correct) VALUES
('00000000-0000-4000-8000-00000000a521','00000000-0000-4000-8000-00000000a511','A','Xác định thiết bị và hỗ trợ định tuyến gói tin',true),
('00000000-0000-4000-8000-00000000a522','00000000-0000-4000-8000-00000000a511','B','Mã hóa nội dung mọi gói tin',false),
('00000000-0000-4000-8000-00000000a523','00000000-0000-4000-8000-00000000a511','C','Cấp nguồn cho thiết bị mạng',false),
('00000000-0000-4000-8000-00000000a524','00000000-0000-4000-8000-00000000a511','D','Đo tốc độ đường truyền vật lý',false),
('00000000-0000-4000-8000-00000000a525','00000000-0000-4000-8000-00000000a512','A','Để nén dữ liệu trước khi gửi',false),
('00000000-0000-4000-8000-00000000a526','00000000-0000-4000-8000-00000000a512','B','Để thay thế địa chỉ MAC của mọi thiết bị',false),
('00000000-0000-4000-8000-00000000a527','00000000-0000-4000-8000-00000000a512','C','Để chọn chặng tiếp theo theo địa chỉ đích',true),
('00000000-0000-4000-8000-00000000a528','00000000-0000-4000-8000-00000000a512','D','Để phát Wi-Fi cho máy khách',false),
('00000000-0000-4000-8000-00000000a529','00000000-0000-4000-8000-00000000a513','A','Màu vỏ cáp mạng',false),
('00000000-0000-4000-8000-00000000a52a','00000000-0000-4000-8000-00000000a513','B','Subnet mask',true),
('00000000-0000-4000-8000-00000000a52b','00000000-0000-4000-8000-00000000a513','C','Default gateway',true),
('00000000-0000-4000-8000-00000000a52c','00000000-0000-4000-8000-00000000a513','D','Địa chỉ IP',true)
ON CONFLICT (id) DO UPDATE SET
  content = EXCLUDED.content,
  is_correct = EXCLUDED.is_correct;
COMMIT;
