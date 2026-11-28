import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import {
  CreateBucketCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  HeadBucketCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import type { Readable } from 'node:stream';

/**
 * Kho tệp tương thích S3 (SeaweedFS) — nơi chứa giáo trình, đề cương và bài nộp.
 *
 * Tệp KHÔNG nằm trong CSDL: tệp PDF giáo trình tới 50 MB, còn CSDL phải giữ
 * được tốc độ cho các truy vấn học vụ. CSDL chỉ giữ `storage_key` trỏ tới đây.
 *
 * `forcePathStyle` bắt buộc với SeaweedFS: nó không phục vụ kiểu tên-miền-con
 * (`bucket.host`) như Amazon, chỉ nhận `host/bucket/key`.
 */
@Injectable()
export class ObjectStorageService implements OnModuleInit {
  private readonly log = new Logger(ObjectStorageService.name);
  private readonly client: S3Client;
  readonly bucket: string;

  constructor() {
    this.bucket = process.env.S3_BUCKET ?? 'gr2-materials';
    this.client = new S3Client({
      endpoint: process.env.S3_ENDPOINT ?? 'http://localhost:8333',
      region: process.env.S3_REGION ?? 'us-east-1',
      forcePathStyle: true,
      credentials: {
        accessKeyId: process.env.S3_ACCESS_KEY ?? 'gr2storage',
        secretAccessKey: process.env.S3_SECRET_KEY ?? 'gr2storage123',
      },
    });
  }

  /**
   * Tạo ngăn chứa nếu chưa có, một lần lúc khởi động.
   *
   * Lỗi ở đây KHÔNG làm dịch vụ chết: `BR.KGL.02` yêu cầu sự cố của một thành
   * phần không được làm sập cả hệ thống. Kho tệp sập thì đăng nhập, danh mục
   * học vụ và sổ điểm vẫn phải dùng được; chỉ việc tải tệp lên là thất bại, và
   * khi đó nó báo lỗi rõ ràng ngay tại chỗ.
   */
  async onModuleInit(): Promise<void> {
    try {
      await this.client.send(new HeadBucketCommand({ Bucket: this.bucket }));
    } catch {
      try {
        await this.client.send(new CreateBucketCommand({ Bucket: this.bucket }));
        this.log.log(`Đã tạo ngăn chứa tệp "${this.bucket}"`);
      } catch (error) {
        this.log.warn(
          `Chưa kết nối được kho tệp "${this.bucket}": ${error instanceof Error ? error.message : error}. ` +
            'Các chức năng khác vẫn hoạt động; việc tải tệp lên sẽ báo lỗi cho tới khi kho tệp sẵn sàng.',
        );
      }
    }
  }

  async put(key: string, body: Buffer, contentType: string): Promise<void> {
    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: body,
        ContentType: contentType,
      }),
    );
  }

  /**
   * Xóa một tệp khỏi kho.
   *
   * KHÔNG dùng cho việc gỡ tài liệu — `BR.TLH.03` cấm xóa cứng, gỡ tài liệu chỉ
   * đổi trạng thái. Phương thức này dành riêng cho việc **bồi hoàn**: tệp đã đẩy
   * lên nhưng bản ghi trong CSDL không tạo được, nên tệp ấy không còn ai trỏ tới.
   */
  async delete(key: string): Promise<void> {
    await this.client.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: key }));
  }

  /**
   * Mở luồng đọc một tệp.
   *
   * Cố ý KHÔNG dùng đường dẫn có chữ ký tạm (*presigned URL*): đường dẫn ấy một
   * khi đã phát ra là dùng được bất kể người giữ nó còn là thành viên lớp hay
   * không, trong khi `BR.TLH.01` buộc kiểm tư cách thành viên ở MỖI lần xem.
   * Cho tệp chảy qua dịch vụ giữ được phép kiểm đó. Đổi lại là tốn băng thông
   * của Core — chấp nhận được với cỡ tệp và số người dùng của phạm vi này.
   */
  async openStream(key: string): Promise<Readable> {
    const res = await this.client.send(
      new GetObjectCommand({ Bucket: this.bucket, Key: key }),
    );
    return res.Body as Readable;
  }
}
