import { Ellipsis, Flag, MessageSquare } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Author, Avatar, Composer, FileCard, now, PageHeader } from '../components/parts.tsx';
import { me, type Post } from '../sample/data.ts';

interface Props { title: string; note: string; hint: string | null; posts: Post[]; onChange: (posts: Post[]) => void }

export function PostsPage({ title, note, hint, posts, onChange }: Props) {
  const [draft, setDraft] = useState('');

  const publish = (event: FormEvent) => {
    event.preventDefault();
    if (!draft.trim()) return;
    onChange([{ id: crypto.randomUUID(), author: { name: me.name }, time: `Today at ${now()}`, text: draft.trim(), comments: [] }, ...posts]);
    setDraft('');
  };

  return (
    <div className="scroll">
      <div className="reading">
        <PageHeader title={title} note={note} />
        {hint && (
          <form className="new-post" onSubmit={publish}>
            <textarea aria-label="New post" rows={2} placeholder={hint} value={draft} maxLength={5000} onChange={(event) => setDraft(event.target.value)} />
            <button className="primary" disabled={!draft.trim()}>Post update</button>
          </form>
        )}
        {posts.map((post) => (
          <PostView key={post.id} post={post} canReply={hint !== null} onChange={(next) => onChange(posts.map((p) => (p.id === next.id ? next : p)))} />
        ))}
      </div>
    </div>
  );
}

function PostView({ post, canReply, onChange }: { post: Post; canReply: boolean; onChange: (post: Post) => void }) {
  const [open, setOpen] = useState(false);
  const [reported, setReported] = useState(false);
  const count = post.comments.length;
  // A senior's answer is what people look for, so it shows before you open the comments.
  const shown = open ? post.comments : post.comments.filter((comment) => comment.author.tag === 'Senior');

  return (
    <article className="post">
      <Avatar name={post.author.name} />
      <div>
        <Author person={post.author} time={post.time} />
        <p className="text">{post.text}</p>
        {post.file && <FileCard file={post.file} />}
        {shown.length > 0 && (
          <ul className="comments">
            {shown.map((comment) => <li key={comment.id}><Author person={comment.author} time={comment.time} /><p className="text">{comment.text}</p></li>)}
          </ul>
        )}
        {(canReply || count > 0) && (
          <button className="quiet" aria-expanded={open} onClick={() => setOpen(!open)}>
            <MessageSquare aria-hidden="true" />{count === 0 ? 'Comment' : `${count} ${count === 1 ? 'comment' : 'comments'}`}
          </button>
        )}
        {open && canReply && (
          <Composer label="Write a comment" onSend={(text) => onChange({ ...post, comments: [...post.comments, { id: crypto.randomUUID(), author: { name: me.name }, time: now(), text }] })} />
        )}
        {reported && <p role="status" className="note">Reported. A moderator will check this post.</p>}
      </div>
      {!reported && post.author.name !== me.name && (
        <details className="menu" onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false; }}>
          <summary aria-label={`More options for the post by ${post.author.name}`}><Ellipsis aria-hidden="true" /></summary>
          <button onClick={() => setReported(true)}><Flag aria-hidden="true" />Report</button>
        </details>
      )}
    </article>
  );
}
