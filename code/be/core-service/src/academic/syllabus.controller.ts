import { Controller, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Post, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { AuthenticatedUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { SyllabusActionResultDto, SyllabusStatusDto } from './dto/syllabus.dto';
import { SyllabusService } from './syllabus.service';

/** Cùng biên trên với `MaterialsController` — chặn sớm trước khi vào tầng nghiệp vụ. */
const HARD_UPLOAD_CAP_BYTES = 50 * 1024 * 1024;

/**
 * `FC.LMSC.CDR` — tab *Chuẩn đầu ra môn học* của `SCR-03`, phần đề cương + AI
 * bóc tách. Phần CRUD chuẩn đầu ra nhập tay nằm ở `OutcomesController`; hai
 * controller cùng phục vụ 1 tab vì chia theo NGUỒN dữ liệu (đề cương vs tay),
 * không theo màn hình.
 */
@ApiTags('Chuẩn đầu ra — đề cương & AI bóc tách (FC.LMSC.CDR)')
@ApiBearerAuth()
@Controller('academic')
export class SyllabusController {
  constructor(private readonly syllabus: SyllabusService) {}

  @Get('courses/:courseId/syllabus')
  @ApiOperation({ summary: 'Đề cương hiện hành của môn kèm kết quả AI đề xuất nếu đang Chờ duyệt' })
  @ApiResponse({ status: 200, description: '`syllabus: null` khi môn chưa từng tải đề cương nào' })
  current(
    @Param('courseId', ParseUUIDPipe) courseId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<SyllabusStatusDto> {
    return this.syllabus.current(courseId, user);
  }

  @Post('courses/:courseId/syllabus')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: HARD_UPLOAD_CAP_BYTES } }))
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: { file: { type: 'string', format: 'binary', description: 'Tệp .pdf hoặc .docx' } },
    },
  })
  @ApiOperation({ summary: 'Tải đề cương mới, đẩy việc bóc tách chuẩn đầu ra bằng AI vào hàng đợi' })
  @ApiResponse({ status: 201, description: 'Đã tạo bản ghi đề cương, đang chờ AI bóc tách' })
  @ApiResponse({ status: 400, description: 'E-LM-13 — tệp sai định dạng hoặc vượt giới hạn dung lượng' })
  @ApiResponse({ status: 403, description: 'E-LM-12 — không phụ trách lớp đang hoạt động nào của môn' })
  @ApiResponse({ status: 409, description: 'Còn 1 đề cương đang xử lý/chờ duyệt — phải xong trước' })
  upload(
    @Param('courseId', ParseUUIDPipe) courseId: string,
    @UploadedFile() file: Express.Multer.File | undefined,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<SyllabusActionResultDto> {
    return this.syllabus.upload(courseId, file, user);
  }

  @Post('syllabi/:syllabusId/retry')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Thử lại bóc tách sau khi dịch vụ AI báo lỗi (E-LM-15)" })
  @ApiResponse({ status: 409, description: "Chỉ áp dụng khi đề cương đang ở trạng thái 'Lỗi xử lý'" })
  retry(
    @Param('syllabusId', ParseUUIDPipe) syllabusId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<SyllabusActionResultDto> {
    return this.syllabus.retry(syllabusId, user);
  }

  @Post('syllabi/:syllabusId/approve')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Duyệt danh sách AI đề xuất, mở hiệu lực cho QLTN/CBTL/LTHT' })
  @ApiResponse({ status: 409, description: 'E-LM-14 — danh sách chưa hợp lệ, hoặc không ở trạng thái Chờ duyệt' })
  approve(
    @Param('syllabusId', ParseUUIDPipe) syllabusId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<SyllabusActionResultDto> {
    return this.syllabus.approve(syllabusId, user);
  }
}
