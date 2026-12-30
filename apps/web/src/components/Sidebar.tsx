import { CircleHelp, Hash, Lock, Megaphone, Newspaper, type LucideIcon } from 'lucide-react';
import { friends, me, type FriendId } from '../sample/data.ts';
import { Link } from './Link.tsx';
import { Avatar } from './parts.tsx';

interface Item { href: string; label: string; icon: LucideIcon; id: string }

const groups: { title: string; items: Item[] }[] = [
  {
    title: 'Campus', items: [
      { href: '/announcements', id: 'announcements', label: 'announcements', icon: Megaphone },
      { href: '/feed', id: 'feed', label: 'feed', icon: Newspaper },
      { href: '/ask-seniors', id: 'ask-seniors', label: 'ask-seniors', icon: CircleHelp },
    ],
  },
  { title: 'Gen 1', items: [{ href: '/gen1-chat', id: 'gen1-chat', label: 'gen1-chat', icon: Hash }] },
  {
    title: 'Private chats',
    items: (Object.keys(friends) as FriendId[]).map((id) => ({ href: `/chat/${id}`, id, label: friends[id].name, icon: Lock })),
  },
];

export function Sidebar({ path, unread }: { path: string; unread: Partial<Record<string, number>> }) {
  return (
    <aside className="sidebar">
      <p className="brand"><span aria-hidden="true">J</span>Joub</p>
      <nav aria-label="Channels and chats">
        {groups.map((group) => (
          <section key={group.title}>
            <h2>{group.title}</h2>
            <ul>
              {group.items.map(({ href, id, label, icon: Icon }) => (
                <li key={id}>
                  <Link href={href} aria-current={path === href ? 'page' : undefined}>
                    <Icon aria-hidden="true" className={Icon === Lock ? 'lock' : undefined} />
                    <span>{label}</span>
                    {!!unread[id] && <span className="count"><span className="sr-only">, unread: </span>{unread[id]}</span>}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </nav>
      <div className="me">
        <Avatar name={me.name} />
        <p><strong>{me.name}</strong><small>{me.group} · Sample data</small></p>
      </div>
    </aside>
  );
}
