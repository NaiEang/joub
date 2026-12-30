import type { HealthReport } from '@joub/shared';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { checkApi } from '../api.ts';
import { testEncryption, type EncryptionTest } from '../encryption-test.ts';
import './setup.css';

type Api = HealthReport | null | 'checking';

/** Checks that a laptop is set up correctly. Open it at /setup. */
export function Setup() {
  const [api, setApi] = useState<Api>('checking');
  const [text, setText] = useState('Exam notes at 7?');
  const [result, setResult] = useState<EncryptionTest | null>(null);
  const [error, setError] = useState('');

  const check = useCallback(async () => {
    setApi('checking');
    setApi(await checkApi());
  }, []);
  useEffect(() => { void check(); }, [check]);

  const send = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    try {
      setResult(await testEncryption(text));
    } catch {
      setResult(null);
      setError('The message could not be locked. Write 1 to 500 characters and try again.');
    }
  };

  return (
    <div className="setup">
      <aside>
        <h1>Joub</h1>
        <p>Project setup</p>
      </aside>
      <main>
        <section>
          <div className="row">
            <h2>Cloudflare API</h2>
            <button type="button" className="quiet" onClick={() => void check()}>Check again</button>
          </div>
          <ApiStatus api={api} />
        </section>
        <section>
          <h2>Locked test message</h2>
          <p>Dara sends Sreyleak a message. Both test users run in this browser tab.</p>
          <form onSubmit={(e) => void send(e)}>
            <input aria-label="Message" value={text} maxLength={500} onChange={(e) => setText(e.target.value)} />
            <button type="submit">Lock and send</button>
          </form>
          {error && <p role="alert" className="bad">{error}</p>}
          {result && (
            <dl>
              <dt>Dara writes</dt><dd>{result.sent}</dd>
              <dt>The server would see</dt><dd className="locked">{result.serverSees}</dd>
              <dt>Sreyleak reads</dt><dd>{result.received}</dd>
              <dt>Safety code</dt><dd className="code">{result.safetyCode}</dd>
            </dl>
          )}
        </section>
      </main>
    </div>
  );
}

function ApiStatus({ api }: { api: Api }) {
  if (api === 'checking') return <p>Checking…</p>;
  if (!api) return <p className="bad">The API is not running. Start it with <code>npm run dev:api</code>.</p>;
  const parts = [['Database', api.checks.database], ['File storage', api.checks.files], ['Live chat', api.checks.liveChat]] as const;
  return <ul>{parts.map(([name, ok]) => <li key={name} className={ok ? 'good' : 'bad'}>{name}: {ok ? 'working' : 'not working'}</li>)}</ul>;
}
