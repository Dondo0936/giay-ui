import type { BillKind } from '../../components/Receipt';

export type Billing = 'thang' | 'nam';

/** Số cửa hàng chọn được trên trang. Nhiều hơn nữa thì báo giá riêng. */
export const SHOPS = [0, 1, 2, 3, 4, 5, 6, 7];

/** Trả theo năm được tặng 2 tháng. */
export const FREE_MONTHS = 2;

export type Plan = {
  name: string;
  /** Số cửa hàng nhỏ nhất và lớn nhất mà gói này nhận. */
  from: number;
  to: number;
  /** Giá một cửa hàng trong một tháng. */
  price: number;
  /** Loại giấy của hóa đơn, càng lên gói càng trang trọng. */
  bill: BillKind;
  /** Dòng nhỏ cuối hóa đơn. */
  note: string;
  features: [name: string, note: string][];
};

/** Gói sau có đủ mọi thứ của gói trước, nên mỗi gói chỉ ghi phần thêm vào. */
export const PLANS: Plan[] = [
  {
    name: 'Gánh',
    from: 0,
    to: 0,
    price: 0,
    bill: 'note',
    note: 'Tối đa 50 đơn mỗi ngày, không cần thẻ',
    features: [
      ['Tính tiền trên điện thoại', 'Tiền mặt, chuyển khoản hoặc cả hai'],
      ['Nhận tiền bằng mã VietQR', 'Máy đọc số tiền khi khách chuyển xong'],
      ['Sổ nợ khách quen', 'Ghi ai còn thiếu, nhắc vào ngày hẹn trả'],
      ['Bán khi mất mạng', 'Đơn tự gửi lên khi có mạng trở lại'],
    ],
  },
  {
    name: 'Tiệm',
    from: 1,
    to: 1,
    price: 199_000,
    bill: 'till',
    note: 'Đã gồm thuế, có hóa đơn điện tử',
    features: [
      ['Không giới hạn số đơn', 'Gói Gánh dừng ở 50 đơn mỗi ngày'],
      ['Hóa đơn từ máy tính tiền', 'Xuất ngay lúc thu tiền, gửi thẳng cơ quan thuế'],
      ['Đối soát chuyển khoản', 'Khớp đúng đơn cả khi khách ghi sai nội dung'],
      ['5 thiết bị mỗi cửa hàng', 'Dùng cùng lúc, số liệu khớp nhau'],
      ['Tồn kho', 'Báo khi hàng sắp hết'],
      ['Phân quyền nhân viên', 'Ai được giảm giá, ai được hủy đơn'],
    ],
  },
  {
    name: 'Chuỗi',
    from: 2,
    to: SHOPS.at(-1)!,
    price: 169_000,
    bill: 'invoice',
    note: 'Có hóa đơn điện tử',
    features: [
      ['Doanh thu từng cửa hàng', 'Xem chung trên một màn hình'],
      ['Chuyển hàng giữa các kho', 'Hai bên cùng xác nhận số lượng'],
      ['Người phụ trách riêng', 'Gọi thẳng, không qua tổng đài'],
    ],
  },
];

export const planFor = (shops: number) => PLANS.find((plan) => shops >= plan.from && shops <= plan.to)!;

/** 199000 → "199.000 ₫", dấu cách không ngắt dòng. */
export const vnd = (amount: number) => `${new Intl.NumberFormat('vi-VN').format(amount)}\u00a0₫`;

export const QUESTIONS = [
  {
    q: 'Mở thêm cửa hàng giữa kỳ thì sao?',
    a: 'Cửa hàng mới chỉ tính những ngày còn lại của kỳ. Đơn cũ, sổ nợ và danh sách hàng giữ nguyên.',
  },
  {
    q: 'Trả theo năm rồi muốn nghỉ?',
    a: 'Quầy trừ những tháng đã dùng theo giá tháng rồi hoàn lại phần còn dư.',
  },
  {
    q: 'Trả tiền bằng cách nào?',
    a: 'VietQR, thẻ Napas hoặc ví điện tử. Điền mã số thuế lúc trả để nhận hóa đơn điện tử.',
  },
  {
    q: `Có nhiều hơn ${SHOPS.at(-1)} cửa hàng?`,
    a: 'Quầy báo giá riêng theo số cửa hàng và số thiết bị bạn cần.',
  },
];
