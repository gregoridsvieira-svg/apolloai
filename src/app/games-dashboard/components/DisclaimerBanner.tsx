import React from 'react';
import { AlertTriangle } from 'lucide-react';

export default function DisclaimerBanner() {
  return (
    <div
      className="mx-4 mb-3 rounded-xl px-3 py-2.5 flex items-start gap-2.5"
      style={{
        background: 'rgba(245, 158, 11, 0.06)',
        border: '1px solid rgba(245, 158, 11, 0.15)',
      }}
    >
      <AlertTriangle
        size={13}
        className="flex-shrink-0 mt-0.5"
        style={{ color: 'hsl(38, 92%, 55%)' }}
      />
      <p className="text-xs leading-relaxed" style={{ color: 'hsl(215, 20%, 50%)' }}>
        Lottery outcomes are random. Statistical analysis does not guarantee wins. Apollo AI is for
        entertainment and informational purposes only.{' '}
        <a
          href="https://www.ncpgambling.org"
          target="_blank"
          rel="noopener noreferrer"
          className="underline underline-offset-2"
          style={{ color: 'hsl(38, 92%, 60%)' }}
        >
          1-800-GAMBLER
        </a>
      </p>
    </div>
  );
}