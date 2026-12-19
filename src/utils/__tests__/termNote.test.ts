import { describe, expect, it } from 'vitest';
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import { rehypeTermNotes } from '~/utils/termNote';

type Node = { type?: string; tagName?: string; value?: string; children?: Node[] };

function render(markdown: string) {
  const processor = unified().use(remarkParse).use(remarkRehype).use(rehypeTermNotes);
  const tree = processor.runSync(processor.parse(markdown)) as Node;
  const html = (node: Node): string => {
    if (node.type === 'text') return node.value || '';
    const inner = (node.children || []).map(html).join('');
    if (node.type !== 'element' || node.tagName === 'p') return inner;
    return node.tagName === 'span' ? `[${inner}]` : `<${node.tagName}>${inner}</${node.tagName}>`;
  };
  return html(tree);
}

describe('rehypeTermNotes', () => {
  it('굵은 글씨 바로 뒤 소괄호를 감싼다', () => {
    expect(render('**임베딩**(embedding: 글을 숫자로 바꾼 것)은 뜻을 담는다.')).toBe(
      '<strong>임베딩</strong>[(embedding: 글을 숫자로 바꾼 것)]은 뜻을 담는다.'
    );
  });

  it('안쪽 괄호와 코드가 있어도 짝이 맞는 괄호까지 감싼다', () => {
    expect(render('**벡터**(숫자 목록(배열). `f(x)` 값)가 있다.')).toBe(
      '<strong>벡터</strong>[(숫자 목록(배열). <code>f(x)</code> 값)]가 있다.'
    );
  });

  it('굵은 글씨와 떨어진 소괄호와 닫히지 않은 소괄호는 두지 않는다', () => {
    expect(render('**A** (띄어 씀) 내적(곱의 합)')).toBe('<strong>A</strong> (띄어 씀) 내적(곱의 합)');
    expect(render('**B**(닫지 않음')).toBe('<strong>B</strong>(닫지 않음');
  });

  it('한 문단의 여러 용어를 모두 감싼다', () => {
    expect(render('**A**(가)와 **B**(나)')).toBe('<strong>A</strong>[(가)]와 <strong>B</strong>[(나)]');
  });
});
