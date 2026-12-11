const paths = {
  back: <path d="m15 4-8 8 8 8" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  door: <path d="M5 21V10a7 7 0 0 1 14 0v11Z" />,
  group: <><circle cx="9" cy="8" r="3" /><path d="M2 21v-2a7 5 0 0 1 14 0v2m1-16a3 3 0 0 1 0 6m1 3a5 5 0 0 1 4 5v2" /></>,
  chat: <path d="M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-5 4V6a2 2 0 0 1 1-2Z" />,
  person: <><circle cx="12" cy="7" r="4" /><path d="M3 22a9 7 0 0 1 18 0" /></>,
  filter: <><path d="M3 6h9m5 0h4M3 18h4m5 0h9" /><circle cx="14" cy="6" r="2.5" /><circle cx="9" cy="18" r="2.5" /></>,
  bookmark: <path d="M6 3h12v18l-6-5-6 5Z" />,
  check: <path d="m5 12 4 4L19 6" />,
  knock: <><path d="M4 7a8 8 0 0 1 0 10m5-13a12 12 0 0 1 0 16" /><circle cx="18" cy="12" r="3" fill="currentColor" /></>,
  send: <path d="M21 3 3 10l7 3 3 8Zm-11 10 5-5" />,
  eye: <><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z" /><circle cx="12" cy="12" r="3" /></>,
  eyeOff: <><path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8" /><path d="M9.9 4.2A10.9 10.9 0 0 1 12 4c6.4 0 10 8 10 8a17.7 17.7 0 0 1-4.2 5.2M6.6 6.6C4 8.4 2 12 2 12s3.6 7 10 7c1.6 0 3-.4 4.3-1" /></>,
  mail: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></>,
  alert: <><circle cx="12" cy="12" r="9" /><path d="M12 8v4m0 4h.01" /></>,
  lock: <><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></>,
  refresh: <><path d="M3 12a9 9 0 0 1 15.4-6.4L21 8" /><path d="M21 3v5h-5" /><path d="M21 12a9 9 0 0 1-15.4 6.4L3 16" /><path d="M3 21v-5h5" /></>,
}

export type IconName = keyof typeof paths

export default function Icon({ name }: { name: IconName }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[name]}
    </svg>
  )
}
