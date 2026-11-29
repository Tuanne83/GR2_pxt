import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  UseFilters,
  UseGuards,
} from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { Public } from '../auth/decorators/public.decorator';
import { InternalPassthroughFilter } from '../common/filters/internal-passthrough.filter';
import { InternalServiceGuard } from '../common/guards/internal-service.guard';
import {
  ApprovedOutcomeDto,
  ReportExtractionFailureDto,
  SubmitExtractionResultDto,
  SubmitExtractionResultResult,
} from './dto/syllabus-extraction.dto';
import { SyllabusExtractionService } from './syllabus-extraction.service';

/**
 * Điểm cuối NỘI BỘ (service-to-service) cho `FC.LMSC.CDR` phần AI bóc tách.
 *
 * `@Public()` để `JwtAuthGuard` toàn cục bỏ qua (không có phiên người dùng
 * đứng sau lời gọi từ `ai-quiz-service`), `@UseGuards(InternalServiceGuard)`
 * là lớp kiểm duy nhất — xem chú thích của guard đó.
 *
 * `@ApiExcludeController` — không hiện trong `/api/docs` công khai; đây không
 * phải API cho client biết tới.
 */
@ApiExcludeController()
@Public()
@UseGuards(InternalServiceGuard)
@UseFilters(InternalPassthroughFilter)
@Controller('internal')
export class SyllabusExtractionController {
  constructor(private readonly extraction: SyllabusExtractionService) {}

  @Post('syllabi/:syllabusId/extraction-result')
  async submitExtractionResult(
    @Param('syllabusId', ParseUUIDPipe) syllabusId: string,
    @Body() dto: SubmitExtractionResultDto,
  ): Promise<SubmitExtractionResultResult> {
    return this.extraction.submitExtractionResult(syllabusId, dto);
  }

  @Post('syllabi/:syllabusId/extraction-failed')
  async reportExtractionFailure(
    @Param('syllabusId', ParseUUIDPipe) syllabusId: string,
    @Body() dto: ReportExtractionFailureDto,
  ): Promise<{ ok: true }> {
    await this.extraction.reportExtractionFailure(syllabusId, dto.failureReason);
    return { ok: true };
  }

  @Get('courses/:courseId/outcomes')
  async approvedOutcomes(
    @Param('courseId', ParseUUIDPipe) courseId: string,
  ): Promise<{ outcomes: ApprovedOutcomeDto[] }> {
    const outcomes = await this.extraction.approvedOutcomesForCourse(courseId);
    return { outcomes };
  }
}
