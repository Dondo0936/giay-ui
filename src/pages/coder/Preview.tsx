import { useEffect, useMemo, useRef, useState } from 'react';
import { Tool } from '../agent/popups';
import * as Icon from './icons';
import { PaneHead } from './Pane';
import { send } from './play';
import { buildPage } from './sandbox';
import { patchJob, type Files, type Job } from './tho';

type PageProps = {
  files: Files;
  picking?: boolean;
  onPick?: (label: string) => void;
  onError: (text?: string) => void;
};

/** Trang của dự án đang chạy thật trong khung cách ly. Tệp đổi là trang chạy lại. */
function Page({ files, picking = false, onPick, onError }: PageProps) {
  const frame = useRef<HTMLIFrameElement>(null);
  const page = useMemo(() => buildPage(files), [files]);

  useEffect(() => {
    onError(undefined);
    const hear = ({ source, data }: MessageEvent) => {
      if (source !== frame.current?.contentWindow || !data?.tho) return;
      if (data.error) onError(data.error);
      if ('picked' in data) onPick?.(data.picked && (data.words ? `${data.picked} “${data.words}”` : data.picked));
    };
    addEventListener('message', hear);
    return () => removeEventListener('message', hear);
  }, [page, onPick, onError]);

  const tell = () => frame.current?.contentWindow?.postMessage({ pick: picking }, '*');
  useEffect(tell, [picking]);

  if (!page) return <p className="t-trong">Dự án không có index.html</p>;
  return <iframe ref={frame} title="Trang đang chạy" sandbox="allow-scripts" srcDoc={page} onLoad={tell} />;
}

function Broken({ job, error }: { job: Job; error: string }) {
  return (
    <p className="t-hong" role="alert">
      <Icon.Alert />
      <span>{error}</span>
      <button
        type="button"
        className="nut"
        onClick={() => send(job.id, `Trang đang bị lỗi: ${error}`)}
      >
        Nhờ Thợ sửa
      </button>
    </p>
  );
}

/** Ngăn Xem thử. */
export function Preview({ job }: { job: Job }) {
  const [size, setSize] = useState<'phone' | 'wide'>('phone');
  const [picking, setPicking] = useState(false);
  const [round, setRound] = useState(0);
  const [error, setError] = useState<string>();
  const pick = useMemo(
    () => (label: string) => {
      setPicking(false);
      if (!label) return;
      patchJob(job.id, ({ pins = [] }) => ({
        pins: pins.some((one) => one.kind === 'element' && one.label === label)
          ? pins
          : [...pins, { kind: 'element', label }],
      }));
      document.querySelector<HTMLElement>('.t-soan textarea')?.focus();
    },
    [job.id],
  );
  useEffect(() => {
    if (!picking) return;
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setPicking(false);
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [picking]);
  return (
    <>
      <PaneHead pane="page" title="Xem thử">
        <Tool label="Chọn một chỗ để nhắn" icon={<Icon.Target />} pressed={picking} side="bottom" onClick={() => setPicking(!picking)} />
        <Tool
          label="Cỡ điện thoại"
          icon={<Icon.Phone />}
          pressed={size === 'phone'}
          side="bottom"
          onClick={() => setSize(size === 'phone' ? 'wide' : 'phone')}
        />
        <Tool label="Tải lại" icon={<Icon.Again />} side="bottom" onClick={() => setRound(round + 1)} />
      </PaneHead>
      {/* Đang sửa dở thì trang hỏng tạm là chuyện thường, làm xong còn hỏng mới báo */}
      {error && job.state !== 'busy' && <Broken job={job} error={error} />}
      <div className="t-xem__khung" data-size={size} data-picking={picking || undefined}>
        <Page key={round} files={job.now} picking={picking} onPick={pick} onError={setError} />
      </div>
    </>
  );
}
