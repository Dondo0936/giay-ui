import { isBinary, toLines } from './diff';
import { commit, unsaved } from './git';
import { runTests } from './sandbox';
import { jobOf, write, type Files, type Job } from './tho';

/* Dòng lệnh nhỏ chạy trên các tệp của việc đang mở. Thợ và bạn dùng chung. */

export type Result = { ok: boolean; out: string };

const HELP = `ls [thư mục]        liệt kê tệp
cat <tệp>           xem một tệp
grep <chữ>          tìm trong mọi tệp
rm [-r] <đường dẫn> xóa tệp hoặc thư mục
pnpm test           chạy test
git status | diff | log | branch
git commit -m "..." lưu lại
clear               xóa màn hình`;

const fail = (out: string): Result => ({ ok: false, out });
const fine = (out = ''): Result => ({ ok: true, out });

const LETTER = { new: 'A', gone: 'D', edit: 'M' };

export async function shell(id: string, line: string): Promise<Result> {
  const job = jobOf(id)!;
  const words = [...line.matchAll(/"([^"]*)"|'([^']*)'|(\S+)/g)].map((one) => one[1] ?? one[2] ?? one[3]);
  const [name = '', ...args] = words;
  const paths = args.filter((one) => !one.startsWith('-')).map((one) => one.replace(/^\.\//, '').replace(/\/$/, ''));

  switch (name) {
    case '':
      return fine();
    case 'help':
      return fine(HELP);
    case 'pwd':
      return fine(`~/${job.project}`);
    case 'ls': {
      const root = paths[0] && paths[0] !== '.' ? `${paths[0]}/` : '';
      const inside = Object.keys(job.now).filter((path) => path.startsWith(root));
      if (!inside.length) return fail(`ls: ${paths[0]}: No such file or directory`);
      const names = inside.map((path) => path.slice(root.length).replace(/\/.*/, '/'));
      return fine([...new Set(names)].sort().join('\n'));
    }
    case 'cat': {
      const text = job.now[paths[0]];
      if (text === undefined) return fail(`cat: ${paths[0] ?? ''}: No such file or directory`);
      return fine(isBinary(text) ? `${paths[0]}: tệp ảnh, ${text.slice(1)} KB` : text.trimEnd());
    }
    case 'grep': {
      if (!paths[0]) return fail('usage: grep <chữ>');
      const found = search(job.now, paths[0]);
      return { ok: found.length > 0, out: found.join('\n') };
    }
    case 'rm': {
      const gone = Object.keys(job.now).filter((path) => paths.some((one) => path === one || path.startsWith(`${one}/`)));
      if (!gone.length) return fail(`rm: ${paths[0] ?? ''}: No such file or directory`);
      if (!gone.every((path) => paths.includes(path)) && !args.some((one) => /^-\w*r/.test(one))) {
        return fail(`rm: ${paths[0]}: is a directory`);
      }
      write(id, Object.fromEntries(gone.map((path) => [path, undefined])));
      return fine();
    }
    case 'pnpm':
    case 'npm': {
      if (args.at(-1) !== 'test') return fail(`${name}: ở đây chỉ chạy được "${name} test"`);
      if (!Object.keys(job.now).some((path) => path.endsWith('.test.js'))) return fail('Dự án này chưa có test.');
      const { passed, failed } = await runTests(job.now);
      const lines = [
        ...passed.map((one) => `đạt   ${one}`),
        ...failed.flatMap((one) => [`hỏng  ${one.name}`, `      ${one.why}`]),
        '',
        failed.length ? `${failed.length} test hỏng, ${passed.length} đạt` : `${passed.length} test đạt`,
      ];
      return { ok: !failed.length, out: lines.join('\n') };
    }
    case 'git':
      return git(job, args, paths);
    default:
      return fail(`zsh: command not found: ${name}`);
  }
}

export function search(files: Files, words: string) {
  return Object.entries(files).flatMap(([path, text]) =>
    isBinary(text)
      ? []
      : toLines(text).flatMap((line, i) => (line.includes(words) ? `${path}:${i + 1}: ${line.trim()}` : [])),
  );
}

function git(job: Job, args: string[], paths: string[]): Result {
  switch (args[0]) {
    case 'status': {
      const files = unsaved(job);
      const list = files.map((one) => `  ${LETTER[one.state]}  ${one.path}`);
      return fine([`On branch ${job.branch}`, ...(list.length ? list : ['nothing to commit'])].join('\n'));
    }
    case 'diff': {
      const files = unsaved(job);
      return fine(
        files
          .flatMap((one) => [
            `${LETTER[one.state]}  ${one.path}`,
            ...one.patches.flatMap((patch) => [
              `@@ ${patch.now + 1} @@`,
              ...patch.dels.map((row) => `-${row.text}`),
              ...patch.adds.map((row) => `+${row.text}`),
            ]),
          ])
          .join('\n'),
      );
    }
    case 'log':
      return fine(job.commits.length ? job.commits.map((one) => `${one.id} ${one.text}`).join('\n') : 'Chưa có commit nào');
    case 'branch':
      return fine(`* ${job.branch}\n  main`);
    case 'commit': {
      if (!args.some((one) => /^-\w*m$/.test(one)) || !paths[1]) return fail('usage: git commit -m "nội dung"');
      const made = commit(job.id, paths[1]);
      return made ? fine(made) : fail('nothing to commit');
    }
    default:
      return fail(`git: '${args[0] ?? ''}' is not a git command`);
  }
}
