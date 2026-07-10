import React, { useEffect, useRef, useState } from 'react';
import { GOOGLE_CLIENT_ID, ALLOWED_EMAIL_DOMAINS } from '../authConfig.js';

function decodeJwt(token) {
  const payload = token.split('.')[1];
  const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
  const json = decodeURIComponent(
    atob(base64)
      .split('')
      .map((c) => '%' + c.charCodeAt(0).toString(16).padStart(2, '0'))
      .join('')
  );
  return JSON.parse(json);
}

export default function LoginGate({ onSignIn }) {
  const buttonRef = useRef(null);
  const [error, setError] = useState(null);
  const [scriptReady, setScriptReady] = useState(false);

  useEffect(() => {
    if (document.getElementById('google-identity-script')) {
      setScriptReady(true);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.id = 'google-identity-script';
    script.async = true;
    script.defer = true;
    script.onload = () => setScriptReady(true);
    document.body.appendChild(script);
  }, []);

  useEffect(() => {
    if (!scriptReady || !window.google || !buttonRef.current) return;

    window.google.accounts.id.initialize({
      client_id: GOOGLE_CLIENT_ID,
      callback: (response) => {
        try {
          const profile = decodeJwt(response.credential);
          const domain = profile.email.split('@')[1];
          if (!ALLOWED_EMAIL_DOMAINS.includes(domain)) {
            setError(`${profile.email} isn't authorised for this dashboard.`);
            return;
          }
          setError(null);
          onSignIn(profile);
        } catch (e) {
          setError('Something went wrong signing in. Try again.');
        }
      },
    });

    window.google.accounts.id.renderButton(buttonRef.current, {
      theme: 'filled_blue',
      size: 'large',
      shape: 'pill',
      text: 'signin_with',
    });
  }, [scriptReady, onSignIn]);

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'var(--dc-blue-tint)',
      }}
    >
      <div
        style={{
          background: 'white',
          border: '1px solid var(--dc-border)',
          borderRadius: 'var(--dc-radius-md)',
          padding: '48px 56px',
          textAlign: 'center',
          maxWidth: 380,
        }}
      >
        <img src="/dimple-logo.svg" alt="Dimple" style={{ height: 28, marginBottom: 22 }} />
        <h1 style={{ fontFamily: 'var(--dc-font-display)', fontSize: 22, margin: '0 0 12px' }}>
          Demand Planner
        </h1>
        <p style={{ color: 'var(--dc-muted)', fontSize: 14, lineHeight: 1.5, marginBottom: 28 }}>
          Sign in with your dimplecontacts.com Google account to access stock levels,
          rate of sale, and reorder recommendations.
        </p>
        <div ref={buttonRef} style={{ display: 'flex', justifyContent: 'center' }} />
        {error && (
          <p style={{ color: 'var(--dc-red)', fontSize: 13, marginTop: 16 }}>{error}</p>
        )}
      </div>
    </div>
  );
}
