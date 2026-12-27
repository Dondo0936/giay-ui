import { useMemo, useState } from 'react';
import { Counts } from './Changes';
import { isBinary, toLines } from './diff';
import * as Icon from './icons';
import { PaneHead } from './Pane';
import { diffAll, write, type Job } from './tho';

/** Thư mục chứa tệp, có dấu gạch ở cuối. Nằm ngoài cùng thì trống. */
const folderOf = (path: string) => path.slice(0, path.lastIndexOf('/') + 1);

/** Mọi tệp của việc. Sửa thẳng ở đây thì phần Thay đổi và trang xem thử đổi theo. */
export function Folder({ job, target }: { job: Job; target?: { path: string } }) {
  const paths = Object.keys(job.now).sort((a, b) => a.localeCompare(b));
  const folders = [...new Set(paths.map(folderOf))].filter(Boolean).sort();
  const [picked, setPicked] = useState<{ path: string; from?: object }>({ path: 'index.html' });
  // Có chỗ khác vừa gọi mở tệp thì theo chỗ đó
  if (target && picked.from !== target) setPicked({ path: target.path, from: target });
  const path =
    job.now[picked.path] === undefined ? (paths.find((one) => !folderOf(one)) ?? paths[0] ?? '') : picked.path;
  const text = job.now[path] ?? '';
  const changes = useMemo(() => diffAll(job.id, job.main, job.now), [job.id, job.main, job.now]);

  const list = (folder: string) => (
    <ul>
      {paths
        .filter((one) => folderOf(one) === folder)
        .map((one) => {
          const change = changes.find((file) => file.path === one);
          return (
            <li key={one}>
              <button type="button" aria-current={one === path || undefined} onClick={() => setPicked({ ...picked, path: one })}>
                <span>{one.slice(folder.length)}</span>
                {change && <Counts {...change} />}
              </button>
            </li>
          );
        })}
    </ul>
  );

  return (
    <>
      <PaneHead pane="files" title="Tệp" />
      {!paths.length ? (
        <p className="t-trong">Chưa có tệp nào</p>
      ) : (
        <div className="t-tep">
          <div className="t-tep__ds">
            {folders.map((folder) => (
              <details key={folder} open={path.startsWith(folder) || undefined}>
                <summary>
                  <Icon.Next />
                  {folder.slice(0, -1)}
                </summary>
                {list(folder)}
              </details>
            ))}
            {list('')}
          </div>
          {isBinary(text) ? (
            <p className="t-trong">Tệp ảnh, {Number(text.slice(1)).toLocaleString('vi-VN')} KB</p>
          ) : (
            <div className="t-tep__ma">
              <ol aria-hidden="true">
                {toLines(text).map((_, i) => (
                  <li key={i}>{i + 1}</li>
                ))}
              </ol>
              <textarea
                key={path}
                value={text}
                aria-label={path}
                spellCheck={false}
                wrap="off"
                rows={toLines(text).length + 1}
                onChange={(event) => write(job.id, { [path]: event.target.value })}
              />
            </div>
          )}
        </div>
      )}
    </>
  );
}
