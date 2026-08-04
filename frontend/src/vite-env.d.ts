/// <reference types="vite/client" />

// Fallback declarations in case the `vite/client` types above aren't being
// picked up (wrong tsconfig "types" array, or vite not in node_modules types).
// Safe to keep even if vite/client already covers these — duplicates are ignored.

declare module '*.png' {
  const src: string;
  export default src;
}
declare module '*.jpg' {
  const src: string;
  export default src;
}
declare module '*.jpeg' {
  const src: string;
  export default src;
}
declare module '*.gif' {
  const src: string;
  export default src;
}
declare module '*.webp' {
  const src: string;
  export default src;
}
declare module '*.svg' {
  const src: string;
  export default src;
}

declare module '*.css';
declare module '*.module.css' {
  const classes: { readonly [key: string]: string };
  export default classes;
}
