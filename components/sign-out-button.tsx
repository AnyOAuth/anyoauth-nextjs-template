'use client';

import { useState } from 'react';
import * as anyoauth from '@anyoauth/client';

export function SignOutButton() {
  const [pending, setPending] = useState(false);

  async function signOut() {
    setPending(true);
    try {
      await anyoauth.logout('/api/auth');
    } finally {
      window.location.assign('/');
    }
  }

  return (
    <button className="btn btn-secondary btn-small" type="button" onClick={signOut} disabled={pending}>
      {pending ? 'Signing out…' : 'Sign out'}
    </button>
  );
}
