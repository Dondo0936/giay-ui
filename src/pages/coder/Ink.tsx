import { Fragment } from 'react';
import type { Row } from './diff';

const TOKEN =
  /(\/\*.*?\*\/|\/\/.*|<!--.*?-->|^\s*\*.*)|(`[^`]*`|'[^']*'|"[^"]*")|\b(?:const|let|function|return|if|else|for|of|new)\b/g;

/** Mã chỉ một màu: chú thích nhạt đi, từ khóa đậm lên. Màu để dành cho dòng thêm và dòng bỏ. */
function inked(text: string) {
  const out = [];
  let at = 0;
  for (const found of text.matchAll(TOKEN)) {
    const [whole, comment, string] = found;
    if (string) continue;
    out.push(text.slice(at, found.index), comment ? <i key={at}>{whole}</i> : <b key={at}>{whole}</b>);
    at = found.index + whole.length;
  }
  out.push(text.slice(at));
  return out.map((one, i) => <Fragment key={i}>{one}</Fragment>);
}

export function Ink({ text, mark }: Pick<Row, 'text' | 'mark'>) {
  if (!mark) return inked(text);
  return (
    <>
      {inked(text.slice(0, mark[0]))}
      <mark>{text.slice(...mark)}</mark>
      {inked(text.slice(mark[1]))}
    </>
  );
}
