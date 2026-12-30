'use client';

import { useState } from 'react';
import * as anyoauth from '@anyoauth/client';

export function LoginButtons() {
  const [pending, setPending] = useState<string | null>(null);

  function start(provider: 'google' | 'github') {
    setPending(provider);
    anyoauth.startLogin(provider, '/api/auth');
  }

  return (
    <div className="cta-row">
      <button className="btn btn-primary" type="button" onClick={() => start('google')} disabled={pending !== null}>
        {pending === 'google' ? 'Redirecting…' : 'Continue with Google'}
      </button>
      <button className="btn btn-secondary" type="button" onClick={() => start('github')} disabled={pending !== null}>
        {pending === 'github' ? 'Redirecting…' : 'Continue with GitHub'}
      </button>
    </div>
  );
}
