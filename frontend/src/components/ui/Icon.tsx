export type IconName = 'dashboard' | 'stamp' | 'import' | 'search' | 'chevron' | 'down' | 'stampSmall' | 'plus' | 'check' | 'close' | 'empty' | 'edit' | 'delete' | 'value' | 'catalogue' | 'perforation' | 'measure' | 'quantity';

const paths: Record<IconName, string> = {
  dashboard: 'M3 3h7v7H3z M14 3h7v7h-7z M14 14h7v7h-7z M3 14h7v7H3z',
  stamp: 'M5 4h14v16H5z M9 4v3 M15 4v3 M9 17v3 M15 17v3 M5 9h3 M5 14h3 M16 9h3 M16 14h3',
  import: 'M12 15V3 M7 8l5-5 5 5 M4 14v5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5',
  search: 'm20 20-4.5-4.5 M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0Z',
  chevron: 'm9 18 6-6-6-6',
  down: 'm6 9 6 6 6-6',
  stampSmall: 'M7 3h10v18H7z M10 3v3 M14 3v3 M10 18v3 M14 18v3',
  plus: 'M12 5v14 M5 12h14',
  check: 'm5 12 4 4L19 6',
  close: 'M18 6 6 18 M6 6l12 12',
  empty: 'M4 5h16v14H4z M8 9h8 M8 13h5',
  edit: 'M12 20h9 M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z',
  delete: 'M3 6h18 M8 6V4h8v2 M19 6l-1 14H6L5 6 M10 11v5 M14 11v5',
  value: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Z M15.5 8.5c-.6-.7-1.6-1-2.7-1-1.5 0-2.6.8-2.6 1.9 0 2.8 5.6 1.2 5.6 4.2 0 1.2-1.2 2-2.9 2-1.1 0-2.2-.4-2.9-1.2 M12.8 6v12',
  catalogue: 'M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 0 4 22z M4 5.5V22 M8 7h8 M8 11h8',
  perforation: 'M4 4h3v3H4z M10.5 4h3v3h-3z M17 4h3v3h-3z M4 10.5h3v3H4z M10.5 10.5h3v3h-3z M17 10.5h3v3h-3z M4 17h3v3H4z M10.5 17h3v3h-3z M17 17h3v3h-3z',
  measure: 'M3 17 17 3l4 4L7 21z M14 6l4 4 M11 9l2 2 M8 12l4 4 M5 15l2 2',
  quantity: 'M4 7 12 3l8 4-8 4z M4 7v10l8 4 8-4V7 M12 11v10',
};

export default function Icon({ name }: { name: IconName }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]} /></svg>;
}
