/** An `import.meta.glob` result keyed by file name without its extension: { 'faqs': ..., 'armor': ... }. */
export const byId = (files) => Object.fromEntries(Object.entries(files).map(([path, v]) => [path.match(/([^/]+)\.\w+$/)[1], v]));
