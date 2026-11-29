import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Res,
  StreamableFile,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { MIME_OF } from '../academic/materials.controller';
import { AuthenticatedUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { AskQuestionDto, QuotaDto } from './dto/tutor.dto';
import { TutorService } from './tutor.service';

/**
 * FC.TGAR.HDS — Trợ giảng ảo trong Không gian lớp học (`SCR-TR-01`).
 *
 * KHÔNG gắn `@Roles`: phép kiểm ở đây hẹp hơn mọi vai trò đơn lẻ — phải là
 * sinh viên ĐANG HỌC đúng lớp đó, và lớp đó phải đang bật Trợ giảng. Vai trò
 * `student` nói chung không đủ. Phép kiểm nằm ở `TutorService.guard`.
 */
@ApiTags('Trợ giảng ảo (TGAR)')
@ApiBearerAuth()
@Controller('tutor/classes/:classId')
export class TutorController {
  constructor(private readonly tutor: TutorService) {}

  @Get('quota')
  @ApiOperation({ summary: 'Số lượt hỏi còn lại hôm nay (BR-03: 50 lượt/môn/ngày)' })
  @ApiResponse({ status: 200, type: QuotaDto })
  async quota(
    @Param('classId', ParseUUIDPipe) classId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<QuotaDto> {
    await this.tutor.guard(classId, user);
    return this.tutor.quota(classId, user.userId);
  }

  @Post('ask')
  @ApiOperation({
    summary: 'Đặt câu hỏi, nhận câu trả lời theo luồng (SSE)',
    description:
      'Luồng phát các sự kiện: session, mode, delta (nhiều lần), citations, ' +
      'hoặc refusal (E-TR-03) / error (E-TR-02, E-TR-05). Đóng kết nối giữa ' +
      'chừng để dừng sinh câu trả lời (TD.03).',
  })
  async ask(
    @Param('classId', ParseUUIDPipe) classId: string,
    @Body() dto: AskQuestionDto,
    @CurrentUser() user: AuthenticatedUser,
    @Res() res: Response,
  ): Promise<void> {
    await this.tutor.guard(classId, user);

    const upstream = await this.tutor.openStream({
      classId,
      studentId: user.userId,
      question: dto.question,
      sessionId: dto.sessionId,
    });

    res.status(200);
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    // Tắt đệm ở mọi lớp trung gian. Có lớp nào gom luồng lại thành một khối là
    // mốc "chữ đầu tiên <= 2 giây" của `BR-08` mất hết ý nghĩa.
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders();

    const reader = upstream.body!.getReader();

    // Sinh viên đóng tab hoặc bấm Dừng (`TD.03`) → hủy luồng ĐẾN dịch vụ AI.
    // Không có dòng này thì Core vẫn hút hết câu trả lời vào hư không và dịch
    // vụ AI vẫn sinh tiếp, đúng thứ `TD.03` yêu cầu phải dừng.
    res.on('close', () => {
      void reader.cancel().catch(() => undefined);
    });

    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        res.write(value);
      }
    } finally {
      res.end();
    }
  }

  @Get('sessions/:sessionId/messages')
  @ApiOperation({
    summary: 'Khôi phục hội thoại của một phiên sau khi tải lại trang',
    description:
      'KHÔNG phải quản lý nhiều phiên (`FC.TGAR.QLP`, đã cắt khỏi phạm vi) — chỉ khôi phục ĐÚNG ' +
      'một phiên sinh viên đang hỏi dở sau khi F5. Phiên không tồn tại hoặc không thuộc sinh viên ' +
      'gọi thì trả mảng rỗng, không báo lỗi riêng.',
  })
  @ApiResponse({ status: 200, description: 'Danh sách lượt hỏi-đáp đã hoàn thành của phiên' })
  async sessionMessages(
    @Param('classId', ParseUUIDPipe) classId: string,
    @Param('sessionId', ParseUUIDPipe) sessionId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<{ messages: unknown[] }> {
    return this.tutor.sessionMessages(classId, sessionId, user);
  }

  @Get('materials/:materialId/view')
  @ApiOperation({
    summary: 'Mở tệp PDF gốc từ một thẻ trích dẫn (FC.TGAR.TDP)',
    description:
      'Phục vụ trình xem PDF đối chiếu 2 cột `SCR-TR-02`. Trả `410 E-TR-06` khi tài liệu gốc đã bị ' +
      'giảng viên gỡ hoặc thay bằng phiên bản mới sau thời điểm câu trả lời được tạo — giao diện tự ' +
      'chuyển sang khung dự phòng bằng đoạn trích dẫn đã lưu từ sự kiện `citations`, không cần gọi lại.',
  })
  @ApiResponse({ status: 200, description: 'Nội dung tệp PDF gốc' })
  @ApiResponse({ status: 410, description: 'E-TR-06 — tài liệu gốc đã thay đổi' })
  async viewCitationDocument(
    @Param('classId', ParseUUIDPipe) classId: string,
    @Param('materialId', ParseUUIDPipe) materialId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<StreamableFile> {
    const { stream, fileName, fileType } = await this.tutor.openCitationDocument(
      classId,
      materialId,
      user,
    );

    return new StreamableFile(stream, {
      type: MIME_OF[fileType],
      // `inline`, KHÔNG `attachment`: trình xem `SCR-TR-02` hiển thị PDF ngay
      // trong khung đối chiếu, không phải tải tệp xuống máy sinh viên.
      disposition: `inline; filename*=UTF-8''${encodeURIComponent(fileName)}`,
    });
  }
}
