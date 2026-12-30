import { ArrowLeft, FileText } from 'lucide-react';
import { useState, type FormEvent, type ReactNode } from 'react';
import type { FileInfo, Person } from '../sample/data.ts';
import { Link } from './Link.tsx';

export const now = () => new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

export function Avatar({ name }: { name: string }) {
  const letters = name.split(' ').map((word) => word[0]).slice(0, 2).join('');
  return <span className="avatar" aria-hidden="true">{letters}</span>;
}

export function Author({ person, time }: { person: Person; time: string }) {
  return (
    <p className="author">
      <strong>{person.name}</strong>
      {person.tag && <span className="tag">{person.tag}</span>}
      <span className="time">{time}</span>
    </p>
  );
}

export function FileCard({ file }: { file: FileInfo }) {
  return (
    <div className="file">
      <FileText aria-hidden="true" />
      <p><strong>{file.name}</strong><small>{file.detail}</small></p>
    </div>
  );
}

/** Top of every page. The back arrow shows only on a phone. */
export function PageHeader({ title, note, before, children }: { title: ReactNode; note: ReactNode; before?: ReactNode; children?: ReactNode }) {
  return (
    <header className="page-header">
      <Link href="/" className="back" aria-label="Back to the list"><ArrowLeft aria-hidden="true" /></Link>
      {before}
      <div><h1>{title}</h1><p>{note}</p></div>
      {children}
    </header>
  );
}

export function Composer({ label, onSend }: { label: string; onSend: (text: string) => void | Promise<void> }) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const message = text.trim();
    if (!message || busy) return;
    setBusy(true);
    setFailed(false);
    try {
      await onSend(message);
      setText('');
    } catch {
      setFailed(true); // keep the text so nothing is lost
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="composer" onSubmit={(event) => void submit(event)}>
      {failed && <p role="alert">Your message was not sent. Try again.</p>}
      <div className="field">
        <input aria-label={label} placeholder={label} value={text} maxLength={2000} autoComplete="off" onChange={(event) => setText(event.target.value)} />
        <button className="primary" disabled={!text.trim() || busy}>Send</button>
      </div>
    </form>
  );
}
