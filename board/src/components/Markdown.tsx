import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeSanitize from 'rehype-sanitize';
/** User content is sanitized (no raw HTML / scripts) — safe to render. */
export function Markdown({ children }: { children: string }) {
  return (
    <div className="prose-board">
      <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeSanitize]}
        components={{ a: (p) => <a {...p} target="_blank" rel="noopener noreferrer nofollow ugc" /> }}>
        {children}
      </ReactMarkdown>
    </div>
  );
}
