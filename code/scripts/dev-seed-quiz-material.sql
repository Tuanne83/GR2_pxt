-- Tài liệu chỉ để xem UI: không có object PDF trong SeaweedFS, không gửi qua AI.
-- Chạy trên gr2_core; giữ ID cố định để seed QLTN tham chiếu logic.
INSERT INTO course_materials (
  id, class_id, uploaded_by, title, file_name, storage_key, file_type,
  file_size_mb, page_count, has_text_layer, status
)
SELECT
  '00000000-0000-4000-8000-00000000a501'::uuid,
  c.id, c.instructor_id,
  'Demo duyệt câu hỏi trắc nghiệm', 'quiz-preview-only.pdf',
  'dev/quiz-preview-only-no-object.pdf', 'pdf'::material_file_type,
  0.01, 4, true, 'active'::material_status
FROM course_classes c
WHERE c.class_code = 'IT3080-01' AND c.status = 'active'
ON CONFLICT (id) DO NOTHING;
