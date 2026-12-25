import { RestrictToVerticalAxis } from '@dnd-kit/abstract/modifiers';
import { DragDropProvider } from '@dnd-kit/react';
import { isSortable, useSortable } from '@dnd-kit/react/sortable';
import { useEffect, useRef, type KeyboardEvent } from 'react';
import { useTime } from './clock';
import { minutes, useEditor } from './editor';
import { indexAt, moveScene, patch, type Shot } from './film';
import { Grip } from './icons';

/** Cả bộ phim viết thành lời, mỗi câu là một cảnh. */
export function Script({ onCut }: { onCut: (id: string, caret: number) => void }) {
  const { film, shots, clock, linked, edit } = useEditor();
  const index = useTime(clock, (time) => indexAt(shots, time));
  return (
    <DragDropProvider
      onDragEnd={({ canceled, operation: { source } }) => {
        if (canceled || !isSortable(source) || source.initialIndex === source.index) return;
        edit(moveScene(film, source.initialIndex, source.index, linked));
      }}
    >
      <ol className="loi">
        {shots.map((shot, i) => (
          <Line key={shot.scene.id} shot={shot} index={i} active={i === index} onCut={onCut} />
        ))}
      </ol>
    </DragDropProvider>
  );
}

type LineProps = { shot: Shot; index: number; active: boolean; onCut: (id: string, caret: number) => void };

function Line({ shot, index, active, onCut }: LineProps) {
  const { film, library, playing, seek, select, edit } = useEditor();
  const { id, text, source, from } = shot.scene;
  const { thumbs, step = 1, src } = library.get(source)!;
  const row = useRef<HTMLLIElement>(null);
  const locked = film.tracks.some((one) => one.kind === 'film' && one.locked);
  const { ref, handleRef, isDragging } = useSortable({
    id,
    index,
    disabled: locked,
    modifiers: [RestrictToVerticalAxis],
  });

  // Phim đang chạy thì câu đang đọc phải luôn nằm trong tầm mắt. Chỉ cuộn danh sách, scrollIntoView cuộn luôn cả trang.
  const follow = playing && active;
  useEffect(() => {
    if (!follow) return;
    const { offsetTop: top, offsetHeight: height } = row.current!;
    const list = row.current!.closest('.ngan__cuon')!;
    list.scrollTop = Math.min(Math.max(list.scrollTop, top + height - list.clientHeight), top);
  }, [follow]);

  function go() {
    seek(shot.start);
    select(id);
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    // Bộ gõ tiếng Việt dùng Enter để chốt chữ đang gõ dở, lúc đó không được cắt
    if (event.key !== 'Enter' || event.nativeEvent.isComposing || event.keyCode === 229) return;
    event.preventDefault();
    onCut(id, event.currentTarget.selectionStart);
  }

  return (
    <li
      ref={(el) => {
        row.current = el;
        ref(el);
      }}
      className="cau"
      data-on={active}
      data-dragging={isDragging || undefined}
    >
      <button
        type="button"
        className="cau__hinh"
        aria-label={`Tới cảnh ${index + 1}, ${minutes(shot.start)}`}
        onClick={go}
      >
        <i
          style={
            thumbs
              ? {
                  backgroundImage: `url("${thumbs}")`,
                  backgroundPositionX: -64 * Math.floor(from / step),
                  backgroundSize: 'auto 36px',
                }
              : { backgroundImage: `url("${src}")`, backgroundSize: 'cover' }
          }
        />
        <span>{minutes(shot.start)}</span>
      </button>
      {/* Bản sao vô hình trong ::after đẩy ô chữ cao lên theo câu */}
      <div className="cau__chu" data-text={text || 'Cảnh không lời'}>
        <textarea
          id={`loi-${id}`}
          rows={1}
          value={text}
          placeholder="Cảnh không lời"
          aria-label={`Lời cảnh ${index + 1}`}
          onChange={(event) => edit(patch(film, id, { text: event.target.value.replaceAll('\n', ' ') }), `loi:${id}`)}
          onKeyDown={onKeyDown}
          onFocus={() => active || go()}
        />
      </div>
      <button
        ref={handleRef}
        type="button"
        className="cau__tay"
        hidden={locked}
        aria-label={`Đổi chỗ cảnh ${index + 1}`}
      >
        <Grip />
      </button>
    </li>
  );
}
