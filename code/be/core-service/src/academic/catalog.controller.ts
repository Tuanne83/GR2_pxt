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
import { CatalogService } from './catalog.service';
import {
  CourseDto,
  CreateCourseDto,
  CreateDepartmentDto,
  CreateSemesterDto,
  DepartmentDto,
  ListCoursesQueryDto,
  SemesterDto,
  UpdateCourseDto,
  UpdateDepartmentDto,
  UpdateSemesterDto,
} from './dto/catalog.dto';

/**
 * FC.LMSC.DMH — màn hình `SCR-AD-02`, khu vực danh mục học vụ. Chỉ Quản trị viên.
 *
 * Ba danh mục gom vào một controller vì chúng cùng thuộc một khu vực trên màn
 * hình và cùng một bộ quy tắc (`BR.DMH.01` đến `BR.DMH.03`).
 */
@ApiTags('Danh mục học vụ (FC.LMSC.DMH)')
@ApiBearerAuth()
@Roles(user_role.admin)
@Controller('academic')
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}

  // ──────────────── Khoa / Viện ────────────────

  @Get('departments')
  @ApiOperation({
    summary: 'Danh mục Khoa / Viện',
    description: 'Kèm số bản ghi đang tham chiếu, để giao diện biết dòng nào không xóa được.',
  })
  @ApiResponse({ status: 200, type: [DepartmentDto] })
  listDepartments(): Promise<DepartmentDto[]> {
    return this.catalog.listDepartments();
  }

  @Post('departments')
  @ApiOperation({ summary: 'Thêm Khoa / Viện' })
  @ApiResponse({ status: 201, type: DepartmentDto })
  @ApiResponse({ status: 409, description: 'E-LM-01 — mã danh mục đã tồn tại' })
  createDepartment(
    @CurrentUser() admin: AuthenticatedUser,
    @Body() dto: CreateDepartmentDto,
  ): Promise<DepartmentDto> {
    return this.catalog.createDepartment(dto, admin.userId);
  }

  @Patch('departments/:id')
  @ApiOperation({ summary: 'Sửa Khoa / Viện' })
  @ApiResponse({ status: 200, type: DepartmentDto })
  updateDepartment(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() admin: AuthenticatedUser,
    @Body() dto: UpdateDepartmentDto,
  ): Promise<DepartmentDto> {
    return this.catalog.updateDepartment(id, dto, admin.userId);
  }

  @Delete('departments/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Xóa Khoa / Viện chưa có dữ liệu tham chiếu',
    description: 'Đã có tài khoản hoặc môn học trực thuộc thì bị chặn với E-LM-03.',
  })
  @ApiResponse({ status: 409, description: 'E-LM-03 — đã có dữ liệu tham chiếu' })
  deleteDepartment(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() admin: AuthenticatedUser,
  ): Promise<void> {
    return this.catalog.deleteDepartment(id, admin.userId);
  }

  // ──────────────── Học kỳ ────────────────

  @Get('semesters')
  @ApiOperation({ summary: 'Danh mục Học kỳ đào tạo, mới nhất trước' })
  @ApiResponse({ status: 200, type: [SemesterDto] })
  listSemesters(): Promise<SemesterDto[]> {
    return this.catalog.listSemesters();
  }

  @Post('semesters')
  @ApiOperation({
    summary: 'Thêm Học kỳ',
    description:
      'Bật cờ Học kỳ hiện hành sẽ tự gỡ cờ của học kỳ cũ trong cùng một giao dịch — tại mọi ' +
      'thời điểm chỉ có tối đa một học kỳ hiện hành.',
  })
  @ApiResponse({ status: 201, type: SemesterDto })
  @ApiResponse({ status: 400, description: 'E-LM-02 — ngày kết thúc không sau ngày bắt đầu' })
  @ApiResponse({ status: 409, description: 'E-LM-01 — mã học kỳ đã tồn tại' })
  createSemester(
    @CurrentUser() admin: AuthenticatedUser,
    @Body() dto: CreateSemesterDto,
  ): Promise<SemesterDto> {
    return this.catalog.createSemester(dto, admin.userId);
  }

  @Patch('semesters/:id')
  @ApiOperation({ summary: 'Sửa Học kỳ' })
  @ApiResponse({ status: 200, type: SemesterDto })
  updateSemester(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() admin: AuthenticatedUser,
    @Body() dto: UpdateSemesterDto,
  ): Promise<SemesterDto> {
    return this.catalog.updateSemester(id, dto, admin.userId);
  }

  @Delete('semesters/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Xóa Học kỳ chưa có lớp học phần' })
  @ApiResponse({ status: 409, description: 'E-LM-03 — học kỳ đã có lớp học phần' })
  deleteSemester(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() admin: AuthenticatedUser,
  ): Promise<void> {
    return this.catalog.deleteSemester(id, admin.userId);
  }

  // ──────────────── Môn học gốc ────────────────

  @Get('courses')
  @ApiOperation({ summary: 'Danh mục Môn học gốc, tìm theo mã/tên và lọc theo Khoa-Viện' })
  @ApiResponse({ status: 200, type: [CourseDto] })
  listCourses(@Query() query: ListCoursesQueryDto): Promise<CourseDto[]> {
    return this.catalog.listCourses(query);
  }

  @Post('courses')
  @ApiOperation({ summary: 'Thêm Môn học gốc' })
  @ApiResponse({ status: 201, type: CourseDto })
  @ApiResponse({ status: 409, description: 'E-LM-01 — mã môn học đã tồn tại' })
  createCourse(
    @CurrentUser() admin: AuthenticatedUser,
    @Body() dto: CreateCourseDto,
  ): Promise<CourseDto> {
    return this.catalog.createCourse(dto, admin.userId);
  }

  @Patch('courses/:id')
  @ApiOperation({
    summary: 'Sửa Môn học gốc',
    description: 'Mã môn học khóa lại sau khi môn đã có lớp học phần kế thừa.',
  })
  @ApiResponse({ status: 200, type: CourseDto })
  updateCourse(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() admin: AuthenticatedUser,
    @Body() dto: UpdateCourseDto,
  ): Promise<CourseDto> {
    return this.catalog.updateCourse(id, dto, admin.userId);
  }

  @Delete('courses/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Xóa Môn học gốc chưa có lớp học phần và chưa khai chương' })
  @ApiResponse({ status: 409, description: 'E-LM-03 — môn học đã có dữ liệu tham chiếu' })
  deleteCourse(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() admin: AuthenticatedUser,
  ): Promise<void> {
    return this.catalog.deleteCourse(id, admin.userId);
  }
}
