/** Heading text -> anchor id. Shared by the rendered headings, the table of contents and site search. */
export const slugify = (text) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');
