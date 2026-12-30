import { CircleCheck, Lock, TriangleAlert } from 'lucide-react';
import { useEffect, useState } from 'react';
import { MessageList } from '../components/MessageList.tsx';
import { Avatar, Composer, FileCard, now, PageHeader } from '../components/parts.tsx';
import { VerifyDialog } from '../components/VerifyDialog.tsx';
import { friends, type FriendId, type PrivateMessage } from '../sample/data.ts';
import { openSampleChat } from '../sample/private-chat.ts';

interface Props { friend: FriendId; messages: PrivateMessage[]; checked: boolean; onCheck: () => void; onSend: (message: PrivateMessage) => void }

export function PrivateChatPage({ friend, messages, checked, onCheck, onSend }: Props) {
  const { name, fullName, codeChanged } = friends[friend];
  const [verifying, setVerifying] = useState(false);
  const [code, setCode] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!verifying) return;
    let current = true;
    setFailed(false);
    openSampleChat(friend).then((chat) => { if (current) setCode(chat.safetyCode); }, () => { if (current) setFailed(true); });
    return () => { current = false; };
  }, [friend, verifying]);

  const send = async (text: string) => {
    await (await openSampleChat(friend)).send(text); // shown only after it was really locked and opened
    onSend({ id: crypto.randomUUID(), mine: true, time: now(), text });
  };

  return (
    <div className="chat">
      <PageHeader
        before={<Avatar name={fullName} />}
        title={<>{name}<Lock aria-hidden="true" className="lock" /></>}
        note={<>End-to-end encrypted <button className="link" onClick={() => setVerifying(true)}>{checked ? <><CircleCheck aria-hidden="true" />Verified</> : 'Verify'}</button></>}
      />
      <MessageList count={messages.length} label={`Messages with ${name}`}>
        {messages.map((message) => (
          <article key={message.id} className={message.mine ? 'bubble mine' : 'bubble'}>
            <span className="sr-only">{message.mine ? 'You' : name}: </span>
            {message.text && <p className="text">{message.text}</p>}
            {message.file && <FileCard file={message.file} />}
            <span className="time">{message.time}</span>
          </article>
        ))}
      </MessageList>
      {codeChanged && !checked && (
        <div className="warning" role="alert">
          <TriangleAlert aria-hidden="true" />
          <p><strong>{name}'s safety code changed.</strong> Check it again before you share anything private.</p>
          <button className="link" onClick={() => setVerifying(true)}>Verify</button>
        </div>
      )}
      <Composer label={`Message ${name}`} onSend={send} />
      {verifying && (
        <VerifyDialog name={name} code={code} failed={failed} checked={checked} onClose={() => setVerifying(false)} onCheck={() => { onCheck(); setVerifying(false); }} />
      )}
    </div>
  );
}
