// Sample content only. Week 1 replaces the channels with the API, week 2 replaces the private chats.
// All names and messages are invented.

export interface Person { name: string; tag?: 'Senior' | 'Class rep' }
export interface FileInfo { name: string; detail: string }
export interface Comment { id: string; author: Person; time: string; text: string }
export interface Post extends Comment { file?: FileInfo; comments: Comment[] }
export interface Message extends Comment { replyTo?: string }
export interface PrivateMessage { id: string; mine: boolean; time: string; text?: string; file?: FileInfo }

export type ChannelId = 'announcements' | 'feed' | 'ask-seniors' | 'gen1-chat';
export type FriendId = 'dara' | 'sreyleak';

export const me = { id: 'sophea', name: 'Sophea Nhem', group: 'Gen 1' };

export const friends: Record<FriendId, { name: string; fullName: string; codeChanged: boolean }> = {
  dara: { name: 'Dara', fullName: 'Dara Sok', codeChanged: false },
  sreyleak: { name: 'Sreyleak', fullName: 'Sreyleak Chhim', codeChanged: true },
};

export const postChannels: Record<Exclude<ChannelId, 'gen1-chat'>, { title: string; note: string; hint: string | null }> = {
  announcements: { title: 'Announcements', note: 'Only admins and class reps can post here.', hint: null },
  feed: { title: 'Campus feed', note: 'Open to all generations. Admins can read and moderate it.', hint: 'Share notes, ask a question, or post an update...' },
  'ask-seniors': { title: 'Ask seniors', note: 'Open to all generations. Admins can read and moderate it.', hint: 'Ask about courses, internships or campus life...' },
};

export const unread: Partial<Record<ChannelId | FriendId, number>> = { announcements: 2, sreyleak: 1 };

const chantha: Person = { name: 'Chantha Keo', tag: 'Class rep' };
const rattanak: Person = { name: 'Rattanak Lim', tag: 'Senior' };

export const posts: Record<keyof typeof postChannels, Post[]> = {
  announcements: [
    { id: 'a1', author: { name: 'Admin' }, time: 'Today at 08:05', text: 'The library closes at 17:00 this Friday. Please return borrowed laptops before then.', comments: [] },
    { id: 'a2', author: chantha, time: 'Yesterday at 17:20', text: 'Midterm room assignments are posted outside Room 103. Check your name before tomorrow morning.', comments: [] },
  ],
  feed: [
    {
      id: 'f1', author: { name: 'Vannak Chea' }, time: 'Today at 11:40',
      text: 'Anyone heading to the canteen around 12:15 before the lab? I also booked Study Room 2B from 14:00 to 16:00 if anyone wants to go through the SQL indexing worksheet together.',
      comments: [
        { id: 'f1a', author: { name: 'Pisey Sok' }, time: '11:44', text: 'Me. Save a seat please.' },
        { id: 'f1b', author: { name: 'Nary Touch' }, time: '11:52', text: 'I can join the study room after 14:30.' },
      ],
    },
    {
      id: 'f2', author: { name: 'Bopha Meas' }, time: 'Yesterday at 19:15',
      text: 'Cleaned up my notes from Tuesday\'s lecture and redrew the subnetting tables from the whiteboard. Posting here before Friday\'s quiz.',
      file: { name: 'Networks-notes-week-6.pdf', detail: 'PDF · 2.4 MB' },
      comments: [{ id: 'f2a', author: { name: 'Dara Sok' }, time: '19:31', text: 'The table on page 4 saved me. Thank you!' }],
    },
    {
      id: 'f3', author: { name: 'Kosal Phan' }, time: 'Yesterday at 16:05',
      text: 'For the Operating Systems lab report due Thursday, do we paste the full C source code into the appendix or just the scheduler output tables?',
      comments: [{ id: 'f3a', author: rattanak, time: 'Yesterday at 16:38', text: 'Just the output tables and your 2-page analysis. Put the .c files in the zip folder on the portal.' }],
    },
  ],
  'ask-seniors': [
    {
      id: 's1', author: { name: 'Nary Touch' }, time: 'Yesterday at 20:10',
      text: 'When should we start looking for an internship? Before or after the second semester exams?',
      comments: [{ id: 's1a', author: rattanak, time: 'Yesterday at 20:42', text: 'Before. Most companies I wrote to answered after three or four weeks, so start early.' }],
    },
  ],
};

export const gen1Messages: Message[] = [
  { id: 'm1', author: chantha, time: '09:12', text: 'Reminder: bring your student ID for the Algorithms exam tomorrow at 08:30.' },
  { id: 'm2', author: { name: 'Nary Touch' }, time: '09:15', replyTo: 'Chantha Keo: Reminder: bring your student ID for the Algorithms exam...', text: 'អរគុណ ចន្ថា! តើត្រូវការម៉ាស៊ីនគិតលេខធម្មតា ឬសរសេរតែ pseudocode ទាំងអស់?' },
  { id: 'm3', author: chantha, time: '09:18', text: 'All pseudocode and dry-run traces, no calculator needed.' },
  { id: 'm4', author: chantha, time: '09:18', text: 'Last year\'s paper is good practice. I can share my answers tonight.' },
  { id: 'm5', author: { name: 'Pisey Sok' }, time: '10:04', text: 'Study session after lunch? Library third floor is usually quiet.' },
  { id: 'm6', author: { name: 'Vannak Chea' }, time: '10:06', text: 'I am in. 13:30?' },
];

export const privateMessages: Record<FriendId, PrivateMessage[]> = {
  dara: [
    { id: 'd1', mine: false, time: '09:14', text: 'Hey Sophea, did you finish the key exchange part?' },
    { id: 'd2', mine: true, time: '09:16', text: 'Almost. Sending you my lab calculations in a second.' },
    { id: 'd3', mine: true, time: '09:22', file: { name: 'Lab4-calculations.pdf', detail: 'PDF · 1.6 MB' } },
    { id: 'd4', mine: true, time: '09:23', text: 'មើលទំព័រទី ៣។ ជួបគ្នានៅអាហារដ្ឋានម៉ោង ១២:១៥ ណា?' },
    { id: 'd5', mine: false, time: '09:25', text: 'Ok, see you there.' },
  ],
  sreyleak: [
    { id: 'l1', mine: true, time: '08:40', text: 'Did you get a new laptop?' },
    { id: 'l2', mine: false, time: '08:51', text: 'Yes, I just signed in on it. Can you send me the report draft again?' },
  ],
};
