import { useState } from 'react';
import { Choice, Composer } from './Composer';
import { createJob } from './play';
import { READY } from './script';
import { useTho, type Mode, type Model, type Pin } from './tho';

/** Trang tạo việc: chọn dự án rồi nhắn. */
export function NewJob() {
  const projects = useTho((now) => now.projects);
  const [project, setProject] = useState(Object.keys(projects)[0]);
  const [mode, setMode] = useState<Mode>('plan');
  const [model, setModel] = useState<Model>('master');
  const [pins, setPins] = useState<Pin[]>([]);
  const start = (text: string) => createJob(text, { project, mode, model, pins });
  const ready = READY.filter((one) => one.project === project);

  return (
    <div className="t-moi">
      <div className="t-moi__o">
        <Choice
          label="Dự án"
          options={Object.fromEntries(Object.entries(projects).map(([id, { name }]) => [id, name]))}
          value={project}
          onChange={setProject}
        />
      </div>
      <Composer
        id="moi"
        project={project}
        files={projects[project].files}
        mode={mode}
        model={model}
        pins={pins}
        placeholder="Bạn cần làm gì?"
        onMode={setMode}
        onModel={setModel}
        onPins={setPins}
        onSend={start}
      />
      {ready.length > 0 && (
        <ul>
          {ready.map((one) => (
            <li key={one.name}>
              <button type="button" onClick={() => start(one.text)}>
                {one.text}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
