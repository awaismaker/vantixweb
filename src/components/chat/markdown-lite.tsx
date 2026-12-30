import type { ReactNode } from 'react';

type Block =
  | { type: 'heading'; level: 1 | 2 | 3; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'list'; ordered: boolean; items: string[] };

function parseBlocks(content: string): Block[] {
  const lines = content.split('\n');
  const blocks: Block[] = [];
  let paragraph: string[] = [];
  let list: { ordered: boolean; items: string[] } | null = null;

  const flushParagraph = () => {
    if (paragraph.length) {
      blocks.push({ type: 'paragraph', text: paragraph.join(' ') });
      paragraph = [];
    }
  };
  const flushList = () => {
    if (list) {
      blocks.push({ type: 'list', ordered: list.ordered, items: list.items });
      list = null;
    }
  };

  for (const raw of lines) {
    const line = raw.trim();

    if (!line) {
      flushParagraph();
      flushList();
      continue;
    }

    const heading = /^(#{1,3})\s+(.*)/.exec(line);
    if (heading) {
      flushParagraph();
      flushList();
      blocks.push({ type: 'heading', level: heading[1].length as 1 | 2 | 3, text: heading[2] });
      continue;
    }

    const bullet = /^[-*]\s+(.*)/.exec(line);
    if (bullet) {
      flushParagraph();
      if (!list || list.ordered) {
        flushList();
        list = { ordered: false, items: [] };
      }
      list.items.push(bullet[1]);
      continue;
    }

    const numbered = /^\d+[.)]\s+(.*)/.exec(line);
    if (numbered) {
      flushParagraph();
      if (!list || !list.ordered) {
        flushList();
        list = { ordered: true, items: [] };
      }
      list.items.push(numbered[1]);
      continue;
    }

    flushList();
    paragraph.push(line);
  }

  flushParagraph();
  flushList();
  return blocks;
}

/** Renders `**bold**` spans inline. Everything else is a plain string passed as React children - never innerHTML - so it is auto-escaped like any other text node regardless of what the model outputs. */
function renderInline(text: string, keyPrefix: string): ReactNode[] {
  return text
    .split(/(\*\*[^*\n]+\*\*)/g)
    .filter(Boolean)
    .map((part, i) => {
      if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
        return (
          <strong key={`${keyPrefix}-${i}`} className="font-semibold text-bone">
            {part.slice(2, -2)}
          </strong>
        );
      }
      return <span key={`${keyPrefix}-${i}`}>{part}</span>;
    });
}

const HEADING_CLASSES: Record<1 | 2 | 3, string> = {
  1: 'text-[1.05rem] font-semibold text-bone',
  2: 'text-[1rem] font-semibold text-bone',
  3: 'text-[0.9375rem] font-semibold text-bone',
};

/**
 * Turns a small, safe subset of Markdown - headings, bullet/numbered lists,
 * **bold**, paragraphs - into React elements for assistant messages. Deliberately
 * does not touch innerHTML, so there is no sanitisation to get wrong: whatever
 * the model outputs stays a plain string handed to React as children.
 */
export function renderMarkdownLite(content: string): ReactNode {
  const blocks = parseBlocks(content);
  if (blocks.length === 0) return null;

  return (
    <div className="flex flex-col gap-2.5">
      {blocks.map((block, i) => {
        const key = `block-${i}`;
        if (block.type === 'heading') {
          return (
            <p key={key} className={HEADING_CLASSES[block.level]}>
              {renderInline(block.text, key)}
            </p>
          );
        }
        if (block.type === 'list') {
          const items = block.items.map((item, j) => <li key={`${key}-${j}`}>{renderInline(item, `${key}-${j}`)}</li>);
          return block.ordered ? (
            <ol key={key} className="list-decimal space-y-1 pl-5">
              {items}
            </ol>
          ) : (
            <ul key={key} className="list-disc space-y-1 pl-5">
              {items}
            </ul>
          );
        }
        return <p key={key}>{renderInline(block.text, key)}</p>;
      })}
    </div>
  );
}
