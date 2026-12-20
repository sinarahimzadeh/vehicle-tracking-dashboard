import { useId } from 'react';

// North is the nose of the vehicle. Only the body rotates, never the ID tag.
export function CarGlyph({ color }: { color: string }) {
  const id = useId();
  return (
    <svg className="car-glyph" viewBox="-16 -24 32 48" color={color} aria-hidden="true">
      <defs>
        <linearGradient id={id + 'paint'}>
          <stop offset="0" stopColor="#00152b" stopOpacity=".56" />
          <stop offset=".13" stopColor="#041932" stopOpacity=".12" />
          <stop offset=".23" stopColor="white" stopOpacity=".48" />
          <stop offset=".5" stopColor="white" stopOpacity=".04" />
          <stop offset=".8" stopColor="#04142b" stopOpacity=".12" />
          <stop offset="1" stopColor="#03162b" stopOpacity=".65" />
        </linearGradient>
        <linearGradient id={id + 'glass'} x2=".8" y2=".6">
          <stop stopColor="#82b2d8" />
          <stop offset=".43" stopColor="#244963" />
          <stop offset=".45" stopColor="#14344d" />
          <stop offset="1" stopColor="#040e1d" />
        </linearGradient>
        <path id={id + 'body'} d="M-10.6 -13 Q-10.5 -19 -7.5 -20.1 Q0 -22.2 7.5 -20.1 Q10.5 -19 10.6 -13 L10.9 12 Q10.8 19 8.6 20 Q0 22 -8.6 20 Q-10.8 19 -10.9 12Z" />
      </defs>
      <g stroke="#07111f" strokeLinejoin="round" strokeWidth="1.5" fill="currentColor">
        <path d="M-9 -7 Q-16 -7 -14 -3.2 L-9 -4 Z M9 -7 Q16 -7 14 -3.2 L9 -4Z" />
        <use href={'#' + id + 'body'} />
      </g>
      <use href={'#' + id + 'body'} fill={`url(#${id}paint)`} />
      <path d="M-8.8 -16.3 L-6 -12.3 M8.8 -16.3 L6 -12.3" stroke="white" strokeOpacity=".55" fill="none" />
      <path d="M-8.8 -10.6 Q0 -14.4 8.8 -10.6 L6 -4 Q0 -5.3 -6 -4Z M-6.3 9 Q0 10 6.3 9 L8.3 14.3 Q0 16.8 -8.3 14.3Z"
        fill={`url(#${id}glass)`} stroke="#071a2d" />
      <path d="M-9.2 -8.4 L-7 -3.4 V8 L-9.2 12.5 Z M9.2 -8.4 L7 -3.4 V8 L9.2 12.5 Z" fill="#0b1c2a" />
      <path d="M-9.5 3.2 H-6.5 M6.5 3.2 H9.5" stroke="currentColor" />
      <rect x="-5.9" y="-3.3" width="11.8" height="11.5" rx="2.3" fill="currentColor" />
      <path d="M-5 5.5 V-1 Q-5 -2.6 -3 -2.6 H4" stroke="white" strokeOpacity=".55" fill="none" />
      <path d="M-4 -20 L-3 -18.5 H3 L4 -20 M-4 19 H4 L3 20.6 H-3" fill="#0a1a2e" />
      <path d="M-9.3 -16.7 Q-9 -19.8 -4.5 -19 L-5.3 -17.5Z M9.3 -16.7 Q9 -19.8 4.5 -19 L5.3 -17.5Z"
        fill="white" stroke="white" strokeWidth=".8" />
      <path d="M-9 16.7 L-4 17.4 V19.5 L-9 18.8Z M9 16.7 L4 17.4 V19.5 L9 18.8Z"
        fill="#ff3445" stroke="#8f0d26" strokeWidth=".7" />
    </svg>
  );
}
