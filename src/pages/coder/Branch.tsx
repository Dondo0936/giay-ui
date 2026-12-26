import { useState } from 'react';
import { Tool } from '../agent/popups';
import { Counts } from './Changes';
import { focusOnce, useDesk } from './desk';
import { commit, isSaved, mergePull, openPull, unsaved } from './git';
import * as Icon from './icons';
import { Ring } from './List';
import { send } from './play';
import { diffAll, sumOf, type Job } from './tho';

/** Thanh nhánh, ngay trên ô nhắn. Luôn chỉ có một nút nên bấm tiếp: commit, tạo PR, rồi merge. */
export function Branch({ job }: { job: Job }) {
  const { show } = useDesk();
  const [writing, setWriting] = useState(false);
  const files = diffAll(job.id, job.main, job.now);
  const saved = isSaved(job);
  if (!files.length && saved) return null;
  if (writing && !saved) return <Commit job={job} count={unsaved(job).length} onClose={() => setWriting(false)} />;

  const { add, del } = sumOf(files);
  const busy = job.state === 'busy';
  const { number, state, report } = job.pull ?? {};
  const passed = report?.passed.length ?? 0;
  const failed = report?.failed.length ?? 0;
  const bad = saved && (state === 'failed' || state === 'conflict');
  return (
    <div className="t-nhanh">
      {state === 'merged' ? <Icon.Merged /> : <Icon.Pull />}
      <p>
        <code>main</code> ← <code>{job.branch}</code>
      </p>
      <button type="button" className="t-nhanh__dem" onClick={() => show('changes')}>
        {add + del > 0 ? <Counts add={add} del={del} /> : `${files.length} tệp`}
      </button>
      {number && (
        <p
          className="t-nhanh__pr"
          role="status"
          data-bad={bad || undefined}
          title={report?.failed.map((one) => one.name).join('\n') || undefined}
        >
          PR {number}
          {saved && state === 'checking' && (
            <>
              , đang chạy test <Ring />
            </>
          )}
          {saved && state === 'passed' && (passed ? `, ${passed} test đạt` : ', dự án không có test')}
          {saved && state === 'failed' && `, hỏng ${failed} test`}
          {saved && state === 'conflict' && ', xung đột với main'}
          {saved && state === 'merged' && ', đã merge'}
        </p>
      )}
      {!saved ? (
        <button type="button" className="nut" disabled={busy} onClick={() => setWriting(true)}>
          Commit
        </button>
      ) : !state ? (
        <button type="button" className="nut" onClick={() => openPull(job.id)}>
          Tạo PR
        </button>
      ) : state === 'passed' ? (
        <button type="button" className="nut" onClick={() => mergePull(job.id)}>
          Merge
        </button>
      ) : state === 'failed' ? (
        <button type="button" className="nut" disabled={busy} onClick={() => send(job.id, 'Sửa test đang hỏng')}>
          Nhờ Thợ sửa
        </button>
      ) : (
        state === 'conflict' && (
          <button type="button" className="nut" onClick={() => mergePull(job.id, true)}>
            Merge, lấy bản này
          </button>
        )
      )}
    </div>
  );
}

function Commit({ job, count, onClose }: { job: Job; count: number; onClose: () => void }) {
  const [text, setText] = useState(job.commits.length ? job.turns.at(-1)?.text || 'Sửa theo nhận xét' : job.title);
  return (
    <form
      className="t-nhanh"
      onSubmit={(event) => {
        event.preventDefault();
        commit(job.id, text.trim());
        onClose();
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && !event.nativeEvent.isComposing) onClose();
      }}
    >
      <input
        ref={focusOnce}
        value={text}
        aria-label="Nội dung commit"
        placeholder="Nội dung commit"
        onChange={(event) => setText(event.target.value)}
      />
      <button type="submit" className="nut nut--den" disabled={job.state === 'busy' || !text.trim()}>
        Commit {count} tệp
      </button>
      <Tool label="Bỏ" keys="Esc" icon={<Icon.Close />} onClick={onClose} />
    </form>
  );
}
