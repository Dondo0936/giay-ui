import { useEffect, useRef, useState } from 'react';
import { get, length, newId, patchBot, useBot, type Mood } from './hoi';
import * as Icon from './icons';
import { isNight, Sky } from './Computer';
import { Mask } from './Mask';
import { pause, post } from './play';
import { Dialog, Tool } from './popups';
import { callFor, type Phrase } from './script';

type Phase = 'connect' | 'talk' | 'listen' | 'failed';
type Said = { me: boolean; text: string };

const LABEL: Record<Phase, string> = {
  connect: 'Đang nối máy',
  talk: 'Đang nói',
  listen: 'Đang nghe bạn',
  failed: 'Không gọi được',
};
const FACE: Record<Phase, Mood> = { connect: 'think', talk: 'idle', listen: 'wait', failed: 'sleep' };

/** Cuộc gọi. Bản mẫu không mở micro và không phát tiếng: bạn chạm vào câu muốn nói. */
export function Call({
  id,
  mini,
  onMini,
  onEnd,
}: {
  id: string;
  mini: boolean;
  onMini: (mini: boolean) => void;
  onEnd: () => void;
}) {
  const bot = useBot(id);
  const [phase, setPhase] = useState<Phase>('connect');
  const [caption, setCaption] = useState('');
  const [said, setSaid] = useState<Said[]>([]);
  const [muted, setMuted] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [script] = useState(() => bot && callFor(bot));
  const [used, setUsed] = useState<string[]>([]);
  const control = useRef<AbortController>(null);
  const lines = useRef<Said[]>([]);
  const since = useRef(0);
  const answering = useRef(false);

  const add = (line: Said) => {
    lines.current = [...lines.current, line];
    setSaid(lines.current);
  };
  const speak = async (text: string, signal: AbortSignal, listenAfter = true) => {
    setPhase('talk');
    const words = text.split(' ');
    for (let i = 1; i <= words.length; i++) {
      setCaption(words.slice(0, i).join(' '));
      await pause(/[.,?]$/.test(words[i - 1]) ? 330 : 170, signal);
    }
    add({ me: false, text });
    if (listenAfter) {
      answering.current = false;
      setPhase('listen');
    }
  };
  const dial = () => {
    control.current?.abort();
    const { signal } = (control.current = new AbortController());
    answering.current = false;
    setPhase('connect');
    void (async () => {
      await pause(1700, signal);
      if (!get().online) {
        setPhase('failed');
        return;
      }
      since.current = Date.now();
      await speak(script!.hello, signal);
    })().catch(() => {});
  };

  useEffect(() => {
    dial();
    return () => control.current?.abort();
    // Mỗi cuộc gọi chỉ quay số một lần
  }, []);
  useEffect(() => {
    const timer = setInterval(() => since.current && setSeconds((Date.now() - since.current) / 1000), 500);
    return () => clearInterval(timer);
  }, []);

  const hangUp = () => {
    control.current?.abort();
    if (since.current && bot)
      post(id, { kind: 'call', id: newId('goi'), seconds: (Date.now() - since.current) / 1000, lines: lines.current });
    onEnd();
  };
  const answer = (phrase: Phrase) => {
    if (answering.current || phase !== 'listen') return;
    answering.current = true;
    const { signal } = control.current!;
    setPhase('talk');
    add({ me: true, text: phrase.text });
    setUsed((all) => [...all, phrase.text]);
    setCaption('');
    void (async () => {
      await pause(500, signal);
      const { routine } = phrase;
      if (routine) patchBot(id, ({ routines }) => ({ routines: [...routines, { ...routine, id: newId('viec') }] }));
      await speak(phrase.reply, signal, !phrase.end);
      if (!phrase.end) return;
      await pause(700, signal);
      hangUp();
    })().catch(() => {});
  };

  if (!bot || !script) return null;
  const buttons = (
    <>
      <Tool
        label={muted ? 'Bật tiếng của bạn' : 'Tắt tiếng của bạn'}
        className="goi__nut"
        icon={muted ? <Icon.MicOff /> : <Icon.Mic />}
        pressed={muted}
        onClick={() => setMuted(!muted)}
      />
      <Tool label="Gác máy" className="goi__nut goi__nut--gac" icon={<Icon.Phone />} onClick={hangUp} />
    </>
  );

  if (mini) {
    return (
      <div className="goi-nho" role="group" aria-label={`Đang gọi ${bot.name}`}>
        <button type="button" onClick={() => onMini(false)}>
          <Mask shape={bot.shape} color={bot.color} mood={FACE[phase]} size={32} talk={phase === 'talk'} />
          <span>
            {bot.name}
            <small>{phase === 'connect' ? LABEL.connect : length(seconds)}</small>
          </span>
        </button>
        {buttons}
      </div>
    );
  }

  return (
    <Dialog
      title={`Cuộc gọi với ${bot.name}`}
      className={isNight() ? 'goi goi--dem' : 'goi'}
      bare
      onClose={() => onMini(true)}
    >
      <Sky moving />
      <header>
        <Tool
          label="Thu nhỏ"
          keys="Esc"
          side="bottom"
          className="goi__nut goi__nut--nho"
          icon={<Icon.Shrink />}
          onClick={() => onMini(true)}
        />
        <p role="status">
          <b>{bot.name}</b>
          {phase === 'talk' || phase === 'listen' ? `${LABEL[phase]}, ${length(seconds)}` : LABEL[phase]}
        </p>
        <Tool
          label={showAll ? 'Ẩn lời thoại' : 'Xem lời thoại'}
          side="bottom"
          className="goi__nut goi__nut--nho"
          icon={<Icon.STEP.write />}
          pressed={showAll}
          onClick={() => setShowAll(!showAll)}
        />
      </header>
      <div className="goi__mat" data-phase={phase}>
        <Mask shape={bot.shape} color={bot.color} mood={FACE[phase]} size={208} talk={phase === 'talk'} />
      </div>
      {showAll ? (
        <ol className="goi__het" aria-label="Lời thoại">
          {said.map((line, i) => (
            <li key={i} data-me={line.me || undefined}>
              {line.text}
            </li>
          ))}
        </ol>
      ) : (
        <p className="goi__loi" aria-live="polite">
          {phase === 'failed' ? 'Mạng đang mất. Có mạng lại thì gọi tiếp nhé.' : caption}
        </p>
      )}
      <div className="goi__cau">
        {phase === 'failed' && (
          <button type="button" className="nut nut--den" onClick={dial}>
            Gọi lại
          </button>
        )}
        {phase === 'listen' && muted && <p>Bạn đang tắt tiếng</p>}
        {phase === 'listen' &&
          !muted &&
          script.phrases
            .filter((phrase) => !used.includes(phrase.text))
            .map((phrase, i) => (
              <button
                key={phrase.text}
                type="button"
                className="nut"
                style={{ animationDelay: `${i * 70}ms` }}
                onClick={() => answer(phrase)}
              >
                {phrase.text}
              </button>
            ))}
      </div>
      <footer>{buttons}</footer>
    </Dialog>
  );
}
