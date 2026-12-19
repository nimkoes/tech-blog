// `**용어**(정의)` 처럼 굵은 글씨 바로 뒤에 붙은 소괄호를 span.term-note 로 감싸 본문과 구분한다.
type HastNode = {
  type?: string;
  tagName?: string;
  value?: string;
  properties?: Record<string, unknown>;
  children?: HastNode[];
};

const SKIPPED_TAGS = new Set(['code', 'pre', 'script', 'style']);

// 괄호 짝은 바로 아래 텍스트 노드에서만 센다. 코드나 링크 안의 괄호는 세지 않는다.
function findClose(children: HastNode[], from: number) {
  let depth = 0;
  for (let index = from; index < children.length; index += 1) {
    const child = children[index];
    if (child.type !== 'text') continue;
    const text = child.value || '';
    for (let offset = 0; offset < text.length; offset += 1) {
      if (text[offset] === '(') depth += 1;
      else if (text[offset] === ')' && --depth === 0) return { index, offset };
    }
  }
  return null;
}

function wrapTermNotes(node: HastNode) {
  const children = node.children;
  if (!children || SKIPPED_TAGS.has(node.tagName || '')) return;

  for (let index = 0; index < children.length; index += 1) {
    const child = children[index];
    const next = children[index + 1];
    if (child.tagName !== 'strong' || next?.type !== 'text' || !next.value?.startsWith('(')) {
      wrapTermNotes(child);
      continue;
    }

    const close = findClose(children, index + 1);
    if (!close) continue;

    const last = children[close.index];
    const lastText = last.value || '';
    const inner = [...children.slice(index + 1, close.index), { type: 'text', value: lastText.slice(0, close.offset + 1) }];
    const rest = lastText.slice(close.offset + 1);
    const span: HastNode = {
      type: 'element',
      tagName: 'span',
      properties: { className: ['term-note'] },
      children: inner,
    };

    children.splice(index + 1, close.index - index, span, ...(rest ? [{ type: 'text', value: rest }] : []));
    wrapTermNotes(child);
    index += 1;
  }
}

export function rehypeTermNotes() {
  return (tree: HastNode) => wrapTermNotes(tree);
}
