import NumberFlow from '@number-flow/react';
import { useEffect, useRef, useState } from 'react';
import { toast, Toaster } from 'sonner';
import { PageNav } from '../../components/PageNav';
import { Receipt } from '../../components/Receipt';
import { Segmented } from '../../components/Segmented';
import { Tick } from '../../components/Tick';
import { FREE_MONTHS, planFor, PLANS, QUESTIONS, SHOPS, vnd, type Billing } from './plans';
import { Sky } from './Sky';
import { Street } from './Street';
import './pricing.css';

const SHOP_OPTIONS = SHOPS.map((value) => ({ value, label: String(value) }));
const BILLING_OPTIONS: { value: Billing; label: string }[] = [
  { value: 'thang', label: 'Từng tháng' },
  { value: 'nam', label: 'Cả năm' },
];

export function PricingPage() {
  const [shops, setShops] = useState(3);
  const [billing, setBilling] = useState<Billing>('thang');

  const plan = planFor(shops);
  const free = plan.price === 0;
  const yearly = billing === 'nam' && !free;
  const monthly = plan.price * shops;
  const total = yearly ? monthly * (12 - FREE_MONTHS) : monthly;
  const period = yearly ? 'mỗi năm' : 'mỗi tháng';

  const button = useRef<HTMLButtonElement>(null);
  const [buttonSeen, setButtonSeen] = useState(true);

  // Màn hình hẹp có thêm thanh giá ở đáy, chỉ hiện khi nút trên hóa đơn không nằm trong tầm mắt.
  useEffect(() => {
    const watcher = new IntersectionObserver(([entry]) => {
      setButtonSeen(entry.isIntersecting);
      // Thanh sắp rút đi mà con trỏ bàn phím còn ở trong đó thì chuyển sang nút trên hóa đơn.
      if (entry.isIntersecting && document.activeElement?.closest('.thanh')) {
        button.current!.focus({ preventScroll: true });
      }
    }, { rootMargin: '0px 0px -76px', threshold: 1 });
    watcher.observe(button.current!);
    return () => watcher.disconnect();
  }, []);

  const choose = () =>
    toast(`Đã chọn gói ${plan.name}`, {
      id: 'chon-goi',
      icon: <Tick />,
      description: 'Trang mẫu, chưa mở phần trả tiền.',
    });

  return (
    <div className="trang" data-thanh={!buttonSeen}>
      <header className="dau">
        <span>Quầy</span>
        <PageNav current="pricing" variant="bar" />
      </header>

      <main className="noidung">
        <div className="hoi">
          <h1 id="cau-hoi">Bạn có mấy cửa{'\u00a0'}hàng?</h1>
          <p>
            Quầy là phần mềm tính tiền cho người bán hàng. Chưa có cửa hàng thì dùng miễn phí, có rồi thì giá tính theo số
            cửa hàng.
          </p>

          <div className="pho-va-so">
            <Sky />
            <Street name="so-cua-hang" shops={shops} />
            <div className="so" role="radiogroup" aria-labelledby="cau-hoi">
              <Segmented name="so-cua-hang" options={SHOP_OPTIONS} value={shops} onChange={setShops} />
            </div>
          </div>
          <div className="khoang" aria-hidden="true">
            {PLANS.map(({ name, from, to }) => (
              <span key={name} data-on={name === plan.name} style={{ gridColumn: `${from + 1} / ${to + 2}` }}>
                {name}
              </span>
            ))}
          </div>

          <fieldset className="ky" disabled={free}>
            <legend>Trả tiền</legend>
            <Segmented name="ky-tra" options={BILLING_OPTIONS} value={billing} onChange={setBilling} />
            <span>Trả cả năm được tặng {FREE_MONTHS} tháng</span>
          </fieldset>
        </div>

        <aside className="ben">
          <Receipt label="Tạm tính" kind={plan.bill}>
            <h2 className="gia__ten">Gói {plan.name}</h2>
            <dl className="gia__dong">
              <div>
                <dt>
                  {free ? 'Chưa có cửa hàng' : `${shops} cửa hàng`}
                  {shops > 1 && ` ×\u00a0${vnd(plan.price)}`}
                </dt>
                <dd>
                  <Money value={monthly} />
                </dd>
              </div>
              <div className="gia__nam" data-on={yearly} aria-hidden={!yearly}>
                <dt>12 tháng</dt>
                <dd>
                  <Money value={monthly * 12} />
                </dd>
              </div>
              <div className="gia__nam gia__bot" data-on={yearly} aria-hidden={!yearly}>
                <dt>Tặng {FREE_MONTHS} tháng</dt>
                <dd>
                  <Money value={monthly * FREE_MONTHS} prefix="−" />
                </dd>
              </div>
            </dl>
            <p className="gia__tong">
              <span>{free ? 'Dùng bao lâu cũng được' : `Tổng ${period}`}</span>
              <Money value={total} />
            </p>
            <button ref={button} type="button" className="gia__nut" onClick={choose}>
              Chọn gói {plan.name}
            </button>
            <p className="gia__ghi">
              {plan.note}
            </p>
          </Receipt>
        </aside>

        <div className="co">
          {PLANS.map(({ name, from, features }) => {
            const on = shops >= from;
            return (
              <section key={name} data-on={on}>
                <header>
                  <h2>{from === 0 ? 'Có' : 'Thêm'} ở gói {name}</h2>
                  {!on && <span>Cần từ {from} cửa hàng</span>}
                </header>
                <ul>
                  {features.map(([feature, note], i) => (
                    <li key={feature}>
                      <Tick on={on} delay={i * 45} />
                      <span>{feature}</span>
                      <span>{note}</span>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}

          <dl className="dap">
            {QUESTIONS.map(({ q, a }) => (
              <div key={q}>
                <dt>{q}</dt>
                <dd>{a}</dd>
              </div>
            ))}
          </dl>
        </div>
      </main>

      <footer className="cuoi">Trang mẫu của Giấy UI, mã nguồn mở. Quầy là sản phẩm không có thật.</footer>

      <div className="thanh" data-on={!buttonSeen} inert={buttonSeen}>
        <p>
          <span>Gói {plan.name}, {free ? 'miễn phí' : period}</span>
          <Money value={total} />
        </p>
        <button type="button" className="gia__nut" onClick={choose}>
          Chọn gói
        </button>
      </div>

      {/*
        Bấm vào thông báo xong thì bỏ tiêu điểm ngay để thư viện không tự kéo tiêu điểm về nút cũ
        khi người dùng đã bấm sang chỗ khác.
      */}
      <div
        onClick={() => {
          const at = document.activeElement;
          if (at instanceof HTMLElement && at.closest('[data-sonner-toaster]')) at.blur();
        }}
      >
        <Toaster
          position="bottom-center"
          offset={{ bottom: 'var(--day)' }}
          mobileOffset={{ bottom: 'var(--day)' }}
          containerAriaLabel="Thông báo"
          toastOptions={{ unstyled: true, classNames: { toast: 'bao', title: 'bao__ten', description: 'bao__ta' } }}
        />
      </div>
    </div>
  );
}

function Money({ value, prefix }: { value: number; prefix?: string }) {
  return <NumberFlow value={value} locales="vi-VN" prefix={prefix} suffix={'\u00a0₫'} />;
}
