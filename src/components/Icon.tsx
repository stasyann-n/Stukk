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
