import { isBinary, merge } from './diff';
import { runTests } from './sandbox';
import { changesTo, diffAll, get, jobOf, patchJob, pause, sameFiles, set, sumOf, type Job } from './tho';

/* Từ commit tới merge. Nút bấm và terminal dùng chung. */

let pulls = 11;

export const isSaved = (job: Job) => sameFiles(job.head, job.now);
export const unsaved = (job: Job) => diffAll(`${job.id} chưa lưu`, job.head, job.now);

/** Lưu mọi thay đổi vào nhánh. */
export function commit(id: string, text: string) {
  const job = jobOf(id)!;
  if (isSaved(job)) return;
  const files = unsaved(job);
  const { add, del } = sumOf(files);
  const hash = Math.random().toString(16).slice(2, 9);
  const merged = job.pull?.state === 'merged';
  patchJob(id, {
    head: job.now,
    commits: [{ id: hash, text, at: Date.now() }, ...job.commits],
    // PR cũ đã vào main rồi thì từ đây tính là thay đổi mới, cần một PR mới
    main: merged ? job.head : job.main,
    // Đẩy thêm lên PR đang mở thì phải chạy test lại
    pull: job.pull && !merged ? { ...job.pull, state: 'checking', report: undefined } : undefined,
  });
  if (job.pull && !merged) void check(id);
  return `[${job.branch} ${hash}] ${text}\n ${files.length} files changed, ${add} insertions(+), ${del} deletions(-)`;
}

export function openPull(id: string) {
  patchJob(id, { pull: { number: ++pulls, state: 'checking' } });
  void check(id);
}

/** Chạy test thật trên bản đã commit. */
async function check(id: string) {
  const { head } = jobOf(id)!;
  const hasTests = Object.keys(head).some((path) => path.endsWith('.test.js'));
  const [report] = await Promise.all([hasTests ? runTests(head) : { passed: [], failed: [] }, pause(2600)]);
  const job = jobOf(id);
  if (!job || job.head !== head || job.pull?.state !== 'checking') return;
  patchJob(id, { pull: { ...job.pull, state: report.failed.length ? 'failed' : 'passed', report } });
}

/** Gộp vào main. force là đúng những dòng hai bên cùng sửa thì lấy bản của việc này, còn lại vẫn giữ của cả hai. */
export function mergePull(id: string, force = false) {
  const job = jobOf(id)!;
  const { name, files } = get().projects[job.project];
  const next = { ...files };
  for (const [path, text] of Object.entries(changesTo(job.main, job.head))) {
    const base = job.main[path];
    const theirs = files[path];
    const both =
      theirs === base || theirs === text
        ? { text }
        : [base, theirs, text].some((one) => one === undefined || isBinary(one))
          ? force && { text }
          : mergeText(base, theirs, text!, force);
    if (!both) {
      patchJob(id, { pull: { ...job.pull!, state: 'conflict' } });
      return;
    }
    if (both.text === undefined) delete next[path];
    else next[path] = both.text;
  }
  set((now) => ({ ...now, projects: { ...now.projects, [job.project]: { name, files: next } } }));
  patchJob(id, { pull: { ...job.pull!, state: 'merged' } });
}

function mergeText(base: string, theirs: string, ours: string, force: boolean) {
  const text = merge(base, theirs, ours, force);
  return text === undefined ? undefined : { text };
}
