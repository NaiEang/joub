import { useEffect, useState } from 'react';
import { Link } from './components/Link.tsx';
import { Sidebar } from './components/Sidebar.tsx';
import { ChannelPage } from './pages/ChannelPage.tsx';
import { PostsPage } from './pages/PostsPage.tsx';
import { PrivateChatPage } from './pages/PrivateChatPage.tsx';
import { Setup } from './pages/Setup.tsx';
import { usePath } from './router.ts';
import * as sample from './sample/data.ts';

const has = <T extends object>(object: T, key: string): key is Extract<keyof T, string> => Object.hasOwn(object, key);

export function App() {
  const path = usePath();
  return path === '/setup' ? <Setup /> : <Campus path={path} />;
}

/** Everything a student sees after login. The content lives here so it stays when you change page. */
function Campus({ path }: { path: string }) {
  const [posts, setPosts] = useState(sample.posts);
  const [gen1, setGen1] = useState(sample.gen1Messages);
  const [chats, setChats] = useState(sample.privateMessages);
  const [checked, setChecked] = useState<Partial<Record<sample.FriendId, boolean>>>({});
  const [unread, setUnread] = useState<Partial<Record<string, number>>>(sample.unread);

  const id = path.replace(/^\/(chat\/)?/, '');
  useEffect(() => { setUnread((counts) => (counts[id] ? { ...counts, [id]: 0 } : counts)); }, [id]);

  const page = () => {
    // On a laptop "/" shows the feed. On a phone it shows the list (see style.css).
    const channel = path === '/' ? 'feed' : id;
    if (path.startsWith('/chat/') && has(sample.friends, id)) {
      return (
        <PrivateChatPage
          key={id} friend={id} messages={chats[id]} checked={!!checked[id]}
          onCheck={() => setChecked({ ...checked, [id]: true })}
          onSend={(message) => setChats((all) => ({ ...all, [id]: [...all[id], message] }))}
        />
      );
    }
    if (path === '/gen1-chat') return <ChannelPage messages={gen1} onSend={(message) => setGen1((all) => [...all, message])} />;
    if (path === `/${channel}` || path === '/') {
      if (has(sample.postChannels, channel)) {
        return <PostsPage key={channel} {...sample.postChannels[channel]} posts={posts[channel]} onChange={(next) => setPosts({ ...posts, [channel]: next })} />;
      }
    }
    return <div className="missing"><h1>This page does not exist</h1><Link href="/">Go to the feed</Link></div>;
  };

  return (
    <div className="app" data-list={path === '/' || undefined}>
      <Sidebar path={path === '/' ? '/feed' : path} unread={unread} />
      <main>{page()}</main>
    </div>
  );
}
