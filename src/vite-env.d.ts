/// <reference types="vite/client" />

declare module '*.mdx' {
  import type { ComponentType } from 'react';
  import type { ArticleFrontmatter } from './types/article';

  export const frontmatter: ArticleFrontmatter;
  const MDXComponent: ComponentType<Record<string, unknown>>;
  export default MDXComponent;
}

declare module 'virtual:draft-articles' {
  export interface DraftMdxModule {
    default: import('react').ComponentType<Record<string, unknown>>;
    frontmatter?: import('./types/article').ArticleFrontmatter;
  }

  export const draftMdxModules: Record<string, DraftMdxModule>;
}
