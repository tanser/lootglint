import type { PageId } from '../tools';

/** A notched tablet with a glint: the logo, also used as the site icon. */
export const Logo = () => (
  <svg className="logo" viewBox="0 0 32 32" aria-hidden="true">
    <path d="M5 3h15l7 7v19H5z" fill="#dfe8dc" />
    <path d="M20 3l7 7h-7z" fill="#8fb0a6" />
    <path d="M15 9l2.2 6.3 6.3 2.2-6.3 2.2L15 26l-2.2-6.3-6.3-2.2 6.3-2.2z" fill="#ff5a36" />
  </svg>
);

const shapes: Partial<Record<PageId, React.ReactNode>> = {
  home: <path d="M4 11l8-7 8 7v9h-6v-6h-4v6H4z" />,
  tablets: (
    <>
      <path d="M5 3h10l4 4v14H5z" />
      <path d="M8.5 11h7M8.5 15h5" />
    </>
  ),
  waystones: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7l2 5-2 5-2-5z" />
    </>
  ),
  check: (
    <>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="M15.5 15.5L21 21M8 10.5l2 2 3-4" />
    </>
  ),
  craft: <path d="M4 5h16v3h-6v4l4 6v2H6v-2l4-6V8H7a3 3 0 0 1-3-3z" />,
};

export const Icon = ({ id }: { id: PageId }) => (
  <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
    {shapes[id]}
  </svg>
);
