import { Reply } from 'lucide-react';
import { MessageList } from '../components/MessageList.tsx';
import { Author, Avatar, Composer, now, PageHeader } from '../components/parts.tsx';
import { me, type Message } from '../sample/data.ts';

export function ChannelPage({ messages, onSend }: { messages: Message[]; onSend: (message: Message) => void }) {
  return (
    <div className="chat">
      <PageHeader title="#gen1-chat" note="Open channel. Admins can read and moderate it." />
      <MessageList count={messages.length} label="Messages in gen1-chat">
        {messages.map((message, i) => {
          const same = messages[i - 1]?.author.name === message.author.name && !message.replyTo;
          return (
            <article key={message.id} className={same ? 'message same' : 'message'}>
              {!same && <Avatar name={message.author.name} />}
              <div>
                {!same && <Author person={message.author} time={message.time} />}
                {message.replyTo && <p className="reply"><Reply aria-label="Reply to" /><span>{message.replyTo}</span></p>}
                <p className="text">{message.text}</p>
              </div>
            </article>
          );
        })}
      </MessageList>
      <Composer label="Message #gen1-chat" onSend={(text) => onSend({ id: crypto.randomUUID(), author: { name: me.name }, time: now(), text })} />
    </div>
  );
}
