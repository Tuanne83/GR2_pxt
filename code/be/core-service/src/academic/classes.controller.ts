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
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { user_role } from '@prisma/client';
import { AuthenticatedUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { ClassesService } from './classes.service';
import {
  CourseClassDto,
  InstructorDto,
  ListClassesQueryDto,
  OpenClassDto,
  OpenClassResultDto,
  UpdateClassDto,
} from './dto/classes.dto';

/** FC.LMSC.MLH — màn hình `SCR-AD-02` và hộp thoại `SCR-AD-02-M1`. Chỉ Quản trị viên. */
@ApiTags('Lớp học phần (FC.LMSC.MLH)')
@ApiBearerAuth()
@Roles(user_role.admin)
@Controller('academic')
export class ClassesController {
  constructor(private readonly classes: ClassesService) {}

  @Get('instructors')
  @ApiOperation({
    summary: 'Danh bạ Giảng viên để phân công',
    description:
      'Đã loại tài khoản Đã khóa. Tài khoản Chờ kích hoạt VẪN còn trong danh bạ — giảng viên ' +
      'mới được cấp tài khoản phải nhận được lớp trước khi đăng nhập lần đầu.',
  })
  @ApiResponse({ status: 200, type: [InstructorDto] })
  listInstructors(): Promise<InstructorDto[]> {
    return this.classes.listInstructors();
  }

  @Get('classes')
  @ApiOperation({ summary: 'Danh sách lớp học phần, lọc theo học kỳ / môn / giảng viên / trạng thái' })
  @ApiResponse({ status: 200, type: [CourseClassDto] })
  list(@Query() query: ListClassesQueryDto): Promise<CourseClassDto[]> {
    return this.classes.list(query);
  }

  @Post('classes')
  @ApiOperation({
    summary: 'Mở lớp học phần và phân công giảng viên',
    description:
      'Lớp mở ra ở trạng thái Đang hoạt động, sĩ số mặc định 60, bật sẵn cả bốn phân hệ AI, ' +
      'và gửi thông báo nội bộ cho giảng viên được phân công. Lớp khởi tạo TRỐNG — việc ghi ' +
      'danh sinh viên thuộc FC.LMSC.GDS, không nằm trong phạm vi GR2.',
  })
  @ApiResponse({ status: 201, type: OpenClassResultDto })
  @ApiResponse({ status: 400, description: 'E-LM-05 — giảng viên không hợp lệ hoặc sĩ số ngoài 1–300' })
  @ApiResponse({ status: 409, description: 'E-LM-04 — mã lớp đã tồn tại trong học kỳ đang chọn' })
  open(
    @CurrentUser() admin: AuthenticatedUser,
    @Body() dto: OpenClassDto,
  ): Promise<OpenClassResultDto> {
    return this.classes.open(dto, admin.userId);
  }

  @Patch('classes/:id')
  @ApiOperation({
    summary: 'Sửa lớp, đổi giảng viên phụ trách, bật/tắt phân hệ AI cấp lớp',
    description:
      'Học kỳ, Môn học gốc và Mã lớp KHÔNG sửa được — chúng là định danh học vụ của lớp. ' +
      'Đổi giảng viên thì cả người cũ và người mới đều nhận thông báo nội bộ.',
  })
  @ApiResponse({ status: 200, type: CourseClassDto })
  @ApiResponse({
    status: 400,
    description: 'E-LM-05 — giảng viên không hợp lệ, hoặc sĩ số mới nhỏ hơn số sinh viên đang học',
  })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() admin: AuthenticatedUser,
    @Body() dto: UpdateClassDto,
  ): Promise<CourseClassDto> {
    return this.classes.update(id, dto, admin.userId);
  }

  @Post('classes/:id/end')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Kết thúc / lưu trữ lớp học phần',
    description:
      'Chỉ đổi trạng thái sang Đã kết thúc. Giảng viên và sinh viên vẫn xem được học liệu và ' +
      'sổ điểm; việc chặn phát sinh dữ liệu mới do từng phân hệ tự kiểm.',
  })
  @ApiResponse({ status: 200, type: CourseClassDto })
  end(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() admin: AuthenticatedUser,
  ): Promise<CourseClassDto> {
    return this.classes.end(id, admin.userId);
  }

  @Delete('classes/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Xóa lớp mở nhầm, chưa phát sinh dữ liệu',
    description: 'Đã có sinh viên ghi danh hoặc học liệu thì bị chặn — dùng Kết thúc thay vì xóa.',
  })
  @ApiResponse({ status: 409, description: 'E-LM-03 — lớp đã có dữ liệu phát sinh' })
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() admin: AuthenticatedUser,
  ): Promise<void> {
    return this.classes.remove(id, admin.userId);
  }
}
