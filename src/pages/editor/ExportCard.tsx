import {
  autoUpdate,
  FloatingFocusManager,
  offset,
  shift,
  useClick,
  useDismiss,
  useFloating,
  useInteractions,
  useRole,
} from '@floating-ui/react';
import { useEffect, useRef, useState } from 'react';
import { Receipt } from '../../components/Receipt';
import { Segmented } from '../../components/Segmented';
import { comma, minutes, useEditor } from './editor';
import { exportFilm } from './export';
import { FPS } from './film';

const SIZES = [
  { value: 720, label: '720p' },
  { value: 1080, label: '1080p' },
];

type State =
  { at: 'ready' } | { at: 'working' } | { at: 'done'; url: string; bytes: number } | { at: 'failed'; why: string };

type Props = { open: boolean; onOpen: (open: boolean) => void };

/** Xuất phim: chọn cỡ, xem từng khung hình được ghi, rồi nhận hóa đơn 0 đồng kèm tệp. */
export function ExportCard({ open, onOpen }: Props) {
  const { film, library, total, shots, seek, clock } = useEditor();
  const [short, setShort] = useState(1080);
  const [state, setState] = useState<State>({ at: 'ready' });
  // Đóng hộp giữa chừng thì phim vẫn ghi tiếp, mở lại vẫn là khung vẽ này
  const [canvas] = useState(() => document.createElement('canvas'));
  const bar = useRef<HTMLElement>(null);
  const job = useRef<AbortController>(undefined);

  const { refs, floatingStyles, context } = useFloating({
    open,
    onOpenChange: onOpen,
    placement: 'bottom-end',
    middleware: [offset(10), shift({ padding: 12 })],
    whileElementsMounted: autoUpdate,
  });
  const { getReferenceProps, getFloatingProps } = useInteractions([
    useClick(context),
    // Đang ghi dở thì bấm ra ngoài không làm mất công
    useDismiss(context, { enabled: state.at !== 'working' }),
    useRole(context, { role: 'dialog' }),
  ]);

  // Phim đã sửa thì tệp vừa xuất không còn đúng nữa
  useEffect(() => {
    job.current?.abort();
    setState({ at: 'ready' });
  }, [film]);
  const url = state.at === 'done' ? state.url : undefined;
  useEffect(() => () => (url ? URL.revokeObjectURL(url) : undefined), [url]);

  async function start() {
    seek(clock.get());
    const control = new AbortController();
    job.current = control;
    setState({ at: 'working' });
    try {
      const blob = await exportFilm({
        film,
        library,
        short,
        canvas,
        signal: control.signal,
        onProgress: (share) => bar.current?.style.setProperty('--xong', String(share)),
      });
      if (control.signal.aborted) return;
      setState({ at: 'done', url: URL.createObjectURL(blob), bytes: blob.size });
    } catch (error) {
      if (!control.signal.aborted) setState({ at: 'failed', why: (error as Error).message });
    }
  }

  const [w, h] = film.ratio.split(':').map(Number);
  const size = [w, h].map((side) => Math.round((short * side) / Math.min(w, h))).join(' × ');

  return (
    <>
      <button ref={refs.setReference} type="button" className="nut nut--den" {...getReferenceProps()}>
        Xuất<span> video</span>
      </button>
      {open && (
        <FloatingFocusManager context={context} modal={false} initialFocus={refs.floating}>
          <div
            ref={refs.setFloating}
            className="xuat"
            style={floatingStyles}
            aria-label="Xuất video"
            {...getFloatingProps()}
          >
            {state.at === 'done' ? (
              <>
                <Receipt kind="till" label="Phim đã xuất xong">
                  <p className="xuat__ten">{film.title}</p>
                  <dl className="xuat__dong">
                    <div>
                      <dt>{shots.length} cảnh</dt>
                      <dd>{minutes(total)}</dd>
                    </div>
                    <div>
                      <dt>MP4</dt>
                      <dd>{size}</dd>
                    </div>
                    <div>
                      <dt>Dung lượng</dt>
                      <dd>{comma(state.bytes / 1e6)} MB</dd>
                    </div>
                    <div>
                      <dt>Tổng cộng</dt>
                      <dd>0 ₫</dd>
                    </div>
                  </dl>
                </Receipt>
                <a className="nut nut--den" href={state.url} download={`${film.title || 'Phim'}.mp4`}>
                  Tải về
                </a>
                <button type="button" className="nut" onClick={() => setState({ at: 'ready' })}>
                  Xuất cỡ khác
                </button>
              </>
            ) : (
              <>
                <h2>{state.at === 'working' ? 'Đang ghi phim' : 'Xuất video'}</h2>
                {state.at === 'working' ? (
                  <>
                    <div
                      ref={(frame) => frame?.append(canvas)}
                      className="xuat__khung"
                      style={{ aspectRatio: `${w} / ${h}` }}
                    />
                    <i className="xuat__thanh" ref={bar} role="progressbar" aria-label="Đã ghi được" />
                    <button
                      type="button"
                      className="nut"
                      onClick={() => {
                        job.current!.abort();
                        setState({ at: 'ready' });
                      }}
                    >
                      Thôi
                    </button>
                  </>
                ) : (
                  <>
                    <Segmented name="co-xuat" options={SIZES} value={short} onChange={setShort} />
                    <p className="meo">
                      MP4, {size}, {FPS} hình mỗi giây. Phim được ghi ngay trong trình duyệt, không gửi đi đâu.
                    </p>
                    {state.at === 'failed' && <p role="alert">Chưa xuất được. {state.why}.</p>}
                    <button type="button" className="nut nut--den" disabled={!total} onClick={start}>
                      Xuất {minutes(total)} phim
                    </button>
                  </>
                )}
              </>
            )}
          </div>
        </FloatingFocusManager>
      )}
    </>
  );
}
