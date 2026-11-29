import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  StreamableFile,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { material_file_type } from '@prisma/client';
import { AuthenticatedUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { MaterialsService } from './materials.service';
import {
  MaterialImpactDto,
  MaterialListDto,
  MaterialResultDto,
  UpdateMaterialDto,
  UploadMaterialDto,
} from './dto/materials.dto';

/**
 * Chặn cứng ở tầng nhận tệp: 100 MB là biên TRÊN của hạn mức giáo trình
 * (`BR.CHH.02`), tức mức cao nhất mà Quản trị viên có thể đặt.
 *
 * Đây KHÔNG phải phép kiểm nghiệp vụ — giới hạn thật lấy từ cấu hình đang chạy
 * và do `MaterialsService` áp (`E-LM-10`). Con số này chỉ để một yêu cầu cố ý
 * gửi tệp 2 GB không kịp ngốn hết bộ nhớ trước khi tầng nghiệp vụ nói không.
 */
const HARD_UPLOAD_CAP_BYTES = 100 * 1024 * 1024;

export const MIME_OF: Record<material_file_type, string> = {
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  txt: 'text/plain; charset=utf-8',
};

/**
 * FC.LMSC.TLH — tab *Tài liệu học phần* của `SCR-03`.
 *
 * KHÔNG gắn `@Roles` ở mức lớp, cùng lý do như `TopicsController`: quyền xem mở
 * cho mọi thành viên lớp (giảng viên phụ trách, sinh viên đang học) và Quản trị
 * viên, còn quyền sửa hẹp hơn mọi vai trò đơn lẻ — phải là giảng viên phụ trách
 * CHÍNH lớp đó và lớp còn *Đang hoạt động*. Phép kiểm ấy nằm ở tầng nghiệp vụ.
 */
@ApiTags('Kho tài liệu học phần (FC.LMSC.TLH)')
@ApiBearerAuth()
@Controller('academic')
export class MaterialsController {
  constructor(private readonly materials: MaterialsService) {}

  @Get('classes/:classId/materials')
  @ApiOperation({
    summary: 'Kho tài liệu của một lớp, nhóm theo chương',
    description:
      'Sinh viên chỉ thấy bản *Đang dùng*; giảng viên phụ trách thấy thêm bản *Đã thay thế* để ' +
      'tra chuỗi phiên bản. Cờ `canManage` cho biết có hiện nút thao tác hay không.',
  })
  @ApiResponse({ status: 200, type: MaterialListDto })
  @ApiResponse({ status: 403, description: 'E-LM-07 — không phải thành viên lớp học phần' })
  list(
    @Param('classId', ParseUUIDPipe) classId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<MaterialListDto> {
    return this.materials.list(classId, user);
  }

  @Post('classes/:classId/materials')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: HARD_UPLOAD_CAP_BYTES } }))
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file', 'title'],
      properties: {
        file: { type: 'string', format: 'binary', description: 'Tệp .pdf, .docx hoặc .txt' },
        title: { type: 'string', maxLength: 200 },
        topicId: { type: 'string', description: 'Mã chương liên quan, có thể bỏ trống' },
      },
    },
  })
  @ApiOperation({
    summary: 'Tải lên tài liệu mới',
    description:
      'Hệ thống tự đếm số trang và xác định tệp có lớp văn bản số. Bản quét thuần ảnh vẫn được ' +
      'lưu cho sinh viên đọc nhưng bị đánh dấu không dùng được cho AI.',
  })
  @ApiResponse({ status: 201, type: MaterialResultDto })
  @ApiResponse({ status: 400, description: 'E-LM-10 — tệp sai định dạng hoặc vượt giới hạn dung lượng' })
  @ApiResponse({ status: 403, description: 'E-LM-07 — không phụ trách lớp, hoặc lớp đã kết thúc' })
  upload(
    @Param('classId', ParseUUIDPipe) classId: string,
    @UploadedFile() file: Express.Multer.File | undefined,
    @Body() dto: UploadMaterialDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<MaterialResultDto> {
    return this.materials.upload(classId, file, dto, user);
  }

  @Post('materials/:materialId/versions')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: HARD_UPLOAD_CAP_BYTES } }))
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: { file: { type: 'string', format: 'binary' } },
    },
  })
  @ApiOperation({
    summary: 'Thay tài liệu bằng phiên bản mới',
    description:
      'Tạo bản ghi mới trỏ về bản cũ và chuyển bản cũ sang *Đã thay thế*. Tiêu đề và chương giữ ' +
      'nguyên — muốn đổi thì dùng điểm cuối sửa thông tin.',
  })
  @ApiResponse({ status: 200, type: MaterialResultDto })
  @ApiResponse({ status: 400, description: 'E-LM-10 — tệp sai định dạng hoặc vượt giới hạn' })
  replaceVersion(
    @Param('materialId', ParseUUIDPipe) materialId: string,
    @UploadedFile() file: Express.Multer.File | undefined,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<MaterialResultDto> {
    return this.materials.replaceVersion(materialId, file, user);
  }

  @Patch('materials/:materialId')
  @ApiOperation({
    summary: 'Sửa tiêu đề hoặc chương liên quan',
    description: 'Không tạo phiên bản mới. Gửi topicId là chuỗi rỗng để bỏ gắn chương.',
  })
  @ApiResponse({ status: 200, type: MaterialResultDto })
  update(
    @Param('materialId', ParseUUIDPipe) materialId: string,
    @Body() dto: UpdateMaterialDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<MaterialResultDto> {
    return this.materials.update(materialId, dto, user);
  }

  @Get('materials/:materialId/impact')
  @ApiOperation({
    summary: 'Danh sách ảnh hưởng trước khi gỡ tài liệu',
    description:
      'Phục vụ hộp thoại xác nhận. Ba con số ảnh hưởng nằm ở CSDL riêng của các dịch vụ AI nên ' +
      'hiện trả về rỗng kèm ghi chú, không trả 0 để tránh hiểu sai là không ảnh hưởng gì.',
  })
  @ApiResponse({ status: 200, type: MaterialImpactDto })
  impact(
    @Param('materialId', ParseUUIDPipe) materialId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<MaterialImpactDto> {
    return this.materials.impact(materialId, user);
  }

  @Delete('materials/:materialId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Gỡ tài liệu khỏi kho',
    description:
      'Xóa mềm: tài liệu chuyển sang *Đã gỡ* và không còn hiện trong danh sách, nhưng tệp cùng ' +
      'các trích dẫn đã lưu vẫn còn nguyên. Không có thao tác xóa cứng.',
  })
  @ApiResponse({ status: 204, description: 'Đã gỡ' })
  remove(
    @Param('materialId', ParseUUIDPipe) materialId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<void> {
    return this.materials.remove(materialId, user);
  }

  @Get('materials/:materialId/download')
  @ApiOperation({
    summary: 'Xem hoặc tải tệp tài liệu',
    description:
      'Tệp chảy qua dịch vụ chứ không qua đường dẫn có chữ ký tạm, để tư cách thành viên lớp ' +
      'được kiểm ở MỖI lần tải.',
  })
  @ApiResponse({ status: 200, description: 'Nội dung tệp gốc' })
  async download(
    @Param('materialId', ParseUUIDPipe) materialId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<StreamableFile> {
    const { stream, fileName, fileType } = await this.materials.download(materialId, user);

    return new StreamableFile(stream, {
      type: MIME_OF[fileType],
      // Tên tệp tiếng Việt phải mã hóa theo RFC 5987, nếu không trình duyệt
      // nhận được chuỗi hỏng hoặc bỏ luôn tên tệp.
      disposition: `attachment; filename*=UTF-8''${encodeURIComponent(fileName)}`,
    });
  }
}
