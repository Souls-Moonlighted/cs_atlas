import type { ComponentType } from 'react';
import type { ArticleFrontmatter } from '../types/article';

export interface DraftMdxModule {
  default: ComponentType<Record<string, unknown>>;
  frontmatter?: ArticleFrontmatter;
}

export const draftMdxModules = import.meta.glob<DraftMdxModule>('../content/drafts/*/*.mdx', {
  eager: true,
});
