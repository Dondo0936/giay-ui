import '@fontsource/momo-signature/400.css';
import './agent.css';
import { FloatingDelayGroup, FloatingTree } from '@floating-ui/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { Toaster, toast } from 'sonner';
import { Apps } from './Apps';
import { Call } from './Call';
import { ChatHead, Talk, textOf } from './Chat';
import { Composer, nameOf } from './Composer';
import { ComputerView } from './Computer';
import { DocView, GroupForm, KeysView, MaskForm, RoutineForm } from './Forms';
import { botOf, newId, patchBot, set, useBot, useHoi, type Attached, type Bot, type Doc } from './hoi';
import { Palette } from './Palette';
import { begin, isBusy, pause, stop } from './play';
import { PopupContext, type Popup } from './popups';
import { Roster } from './Roster';
import { Side } from './Side';

const wide = () => matchMedia('(min-width: 1080px)').matches;

export function AgentPage() {
  const open = useHoi((now) => now.open);
  const bot = useBot(open)!;
  const needs = useHoi((now) => now.bots.filter((one) => one.mood === 'wait').length);
  const [popup, setPopup] = useState<Popup | null>(null);
  const [searching, setSearching] = useState(false);
  const [panel, setPanel] = useState(wide);
  const view = useHoi((now) => now.view);
  const [call, setCall] = useState<{ bot: string; mini: boolean } | null>(null);
  const callee = useBot(call?.bot ?? '');
  const close = useCallback(() => {
    setPopup(null);
    // Nút đã mở hộp có thể không còn, như phiếu vừa đóng dấu. Khi đó tiêu điểm về khung chat.
    requestAnimationFrame(() => {
      if (document.activeElement === document.body) {
        document.querySelector<HTMLElement>('.khung')?.focus({ preventScroll: true });
      }
    });
  }, []);

  useEffect(begin, []);
  useEffect(() => {
    document.title = needs ? `(${needs}) Hội trợ lý` : 'Hội trợ lý';
  }, [needs]);

  // Xóa trợ lý đang gọi thì cuộc gọi cũng hết
  useEffect(() => {
    if (!callee) setCall(null);
  }, [callee]);

  // Esc dừng việc đang làm, trừ khi có thứ gì đang mở cần Esc để đóng. Nghe ở chặng đầu để xem trước khi nó kịp đóng.
  useEffect(() => {
    const onEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.isComposing) return;
      if (document.querySelector('.hop, .tim, .thuc-don, .the-nho, .chon-nhanh, .ghi')) return;
      // Ô tìm còn chữ thì Esc là để xóa chữ
      const box = event.target;
      if (box instanceof HTMLInputElement && box.type === 'search' && box.value) return;
      // Màn hẹp thì ngăn bên là tấm trượt nằm đè lên, Esc đóng nó trước
      if (panel && !wide()) setPanel(false);
      else if (isBusy(bot)) stop(bot.id);
    };
    addEventListener('keydown', onEscape, true);
    return () => removeEventListener('keydown', onEscape, true);
  }, [bot, panel]);

  // Đang có hộp thoại hay cuộc gọi mở to thì phím tắt của trang nghỉ
  const covered = !!popup || (!!call && !call.mini);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (covered) return;
      const typing = (event.target as Element).closest?.('input, textarea, [contenteditable]');
      const key = event.key.toLowerCase();
      if ((event.metaKey || event.ctrlKey) && key === 'k') {
        event.preventDefault();
        setSearching((now) => !now);
      } else if (searching) {
        return;
      } else if ((event.metaKey || event.ctrlKey) && key === 'b') {
        event.preventDefault();
        setPanel((now) => !now);
      } else if (event.altKey && (key === 'arrowup' || key === 'arrowdown')) {
        event.preventDefault();
        const list = [...document.querySelectorAll<HTMLElement>('.ds__ca, .hang__nut')];
        const at = list.findIndex((one) => one.ariaCurrent === 'true');
        list[(at + (key === 'arrowdown' ? 1 : -1) + list.length) % list.length]?.click();
      } else if (key === '?' && !typing) {
        setPopup({ kind: 'keys' });
      }
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [covered, searching]);

  const startCall = (id: string) => {
    if (callee && callee.id !== id) toast(`Bạn đang gọi ${callee.name}. Gác máy rồi gọi tiếp nhé.`);
    else setCall({ bot: id, mini: false });
  };

  return (
    <PopupContext value={setPopup}>
      <FloatingTree>
        <FloatingDelayGroup delay={{ open: 450, close: 80 }} timeoutMs={300}>
          <div className="hoi" data-view={view} data-panel={panel || undefined}>
            <Roster onSearch={() => setSearching(true)} />
            <Pane
              key={bot.id}
              bot={bot}
              panel={panel}
              onBack={() => set((now) => ({ ...now, view: 'list' }))}
              onPanel={() => setPanel(!panel)}
              onCall={() => startCall(bot.id)}
              onComputer={() => setPopup({ kind: 'computer', bot: bot.id })}
            />
            {panel && (
              <>
                <div className="man" onClick={() => setPanel(false)} />
                <Side key={bot.id} bot={bot} onClose={() => setPanel(false)} />
              </>
            )}
          </div>
          {popup && <Popups popup={popup} onClose={close} />}
          {call && callee && (
            <Call
              key={call.bot}
              id={call.bot}
              mini={call.mini}
              onMini={(mini) => setCall({ ...call, mini })}
              onEnd={() => setCall(null)}
            />
          )}
          <Palette open={searching} onOpen={setSearching} />
          {/*
            Bấm thông báo xong thì trả tiêu điểm lại ngay, tránh việc thư viện kéo con trỏ về chỗ cũ khi người dùng đã chuyển sang ô khác.
          */}
          <div
            onClick={() => {
              const at = document.activeElement;
              if (at instanceof HTMLElement && at.closest('[data-sonner-toaster]')) at.blur();
            }}
          >
            <Toaster
              position="top-center"
              containerAriaLabel="Thông báo"
              offset={{ top: call?.mini ? 136 : 72 }}
              mobileOffset={{ top: call?.mini ? 136 : 68 }}
              toastOptions={{ className: 'bao' }}
            />
          </div>
        </FloatingDelayGroup>
      </FloatingTree>
    </PopupContext>
  );
}

function Popups({ popup, onClose }: { popup: Popup; onClose: () => void }) {
  switch (popup.kind) {
    case 'apps':
      return <Apps start={popup.app} ask={popup.ask} onClose={onClose} />;
    case 'mask':
      return <MaskForm id={popup.bot} onClose={onClose} />;
    case 'group':
      return <GroupForm onClose={onClose} />;
    case 'routine':
      return <RoutineForm bot={botOf(popup.bot)!} routine={popup.routine} onClose={onClose} />;
    case 'doc':
      return <DocView doc={popup.doc} onClose={onClose} />;
    case 'computer':
      return <ComputerView id={popup.bot} mode={popup.mode} onClose={onClose} />;
    case 'keys':
      return <KeysView onClose={onClose} />;
  }
}

type PaneProps = {
  bot: Bot;
  panel: boolean;
  onBack: () => void;
  onPanel: () => void;
  onCall: () => void;
  onComputer: () => void;
};

const MAX = 20 * 2 ** 20;
const NONE: Attached[] = [];

/** Khung chat của một trợ lý. Thả tệp vào đâu trong khung cũng được. */
function Pane({ bot, panel, onBack, onPanel, onCall, onComputer }: PaneProps) {
  const input = useRef<HTMLTextAreaElement>(null);
  const files = bot.attached ?? NONE;
  const setFiles = (change: (files: Attached[]) => Attached[]) =>
    patchBot(bot.id, ({ attached = NONE }) => ({ attached: change(attached) }));
  const setReply = (quote: Bot['quote']) => patchBot(bot.id, { quote });

  const add = (list: File[]) => {
    for (const file of list) {
      if (file.size > MAX) {
        toast(`${file.name} lớn hơn 20 MB nên chưa đính kèm được.`);
        continue;
      }
      const id = newId('tep');
      const kind: Doc['kind'] = file.type.startsWith('image/')
        ? 'image'
        : /\.csv$/i.test(file.name)
          ? 'table'
          : 'other';
      setFiles((all) => [...all, { id, name: file.name, kind, at: Date.now(), content: '', ready: false }]);
      void (async () => {
        const [text] = await Promise.all([file.text(), pause(700)]);
        // Trong lúc đọc mà bạn đã bỏ tệp thì thôi
        if (!botOf(bot.id)?.attached?.some((one) => one.id === id)) return;
        const content = kind === 'table' ? text : URL.createObjectURL(file);
        setFiles((all) => all.map((one) => (one.id === id ? { ...one, content, ready: true } : one)));
      })().catch(() => {
        setFiles((all) => all.filter((one) => one.id !== id));
        toast(`Không đọc được ${file.name}. Bạn thử lại hoặc chọn tệp khác.`);
      });
    }
  };
  const drop = useDropzone({
    noClick: true,
    noKeyboard: true,
    onDrop: (list) => {
      add(list);
      input.current?.focus();
    },
  });

  useEffect(() => {
    if (wide()) input.current?.focus({ preventScroll: true });
  }, []);

  return (
    <main {...drop.getRootProps({ className: 'khung' })} tabIndex={-1}>
      <input {...drop.getInputProps({ 'aria-label': 'Chọn tệp để gửi' })} />
      <ChatHead bot={bot} panel={panel} onBack={onBack} onCall={onCall} onPanel={onPanel} onComputer={onComputer} />
      <Talk
        bot={bot}
        onReply={(message) => {
          const text = textOf(message).replaceAll('**', '').slice(0, 140) || 'Tấm phiếu ở trên';
          setReply({ from: nameOf(message.from), text });
          input.current?.focus();
        }}
      />
      <Composer
        bot={bot}
        input={input}
        reply={bot.quote}
        onReply={setReply}
        files={files}
        onFiles={setFiles}
        onAttach={drop.open}
        onPaste={add}
        onCall={onCall}
      />
      {drop.isDragActive && (
        <div className="tha">
          <p>{`Thả vào đây để gửi cho ${bot.name}`}</p>
        </div>
      )}
    </main>
  );
}
