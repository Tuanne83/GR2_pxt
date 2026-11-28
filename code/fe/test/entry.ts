// Điểm vào để gói lớp API thành MỘT mô-đun duy nhất.
//
// Gói từng tệp riêng lẻ sẽ cho mỗi tệp một bản sao của kho phiên, nên mã phiên
// lưu ở `auth` không thấy được từ `accounts` — bài thử sẽ sai mà không phải lỗi mã.
import * as auth from '../src/api/auth';
import * as accounts from '../src/api/accounts';
import * as catalog from '../src/api/catalog';
import * as classes from '../src/api/classes';
import * as topics from '../src/api/topics';
import * as session from '../src/api/session';
import * as config from '../src/api/config';
import * as materials from '../src/api/materials';
import * as notifications from '../src/api/notifications';
import * as outcomes from '../src/api/outcomes';
import * as tutor from '../src/api/tutor';
import * as workspace from '../src/api/workspace';

export {
  auth,
  accounts,
  catalog,
  classes,
  config,
  materials,
  notifications,
  outcomes,
  session,
  topics,
  tutor,
  workspace,
};
