import { Check, Circle, CircleCheck, Lock } from 'lucide-react';
import { useEffect, useRef } from 'react';

interface Props { name: string; code: string | null; failed: boolean; checked: boolean; onCheck: () => void; onClose: () => void }

export function VerifyDialog({ name, code, failed, checked, onCheck, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  return (
    <dialog ref={dialog} aria-labelledby="verify-title" onCancel={(event) => { event.preventDefault(); onClose(); }}>
      <h2 id="verify-title"><Lock aria-hidden="true" className="lock" />Verify {name}</h2>
      <div className="safety-code">
        {failed ? <p role="alert">The code could not be made. Close this and try again.</p>
          : code ? <ol aria-label="Safety code">{code.split(' ').map((group, i) => <li key={i}>{group}</li>)}</ol>
            : <p>Making the code…</p>}
        <p className="state">{checked ? <><CircleCheck aria-hidden="true" />Checked</> : <><Circle aria-hidden="true" />Not checked yet</>}</p>
      </div>
      <p>Compare this code with {name} in person. If both codes match, you are really talking to {name}.</p>
      <div className="actions">
        <button className="secondary" onClick={onClose}>Close</button>
        {!checked && <button className="primary" disabled={!code} onClick={onCheck}><Check aria-hidden="true" />Mark as checked</button>}
      </div>
    </dialog>
  );
}
