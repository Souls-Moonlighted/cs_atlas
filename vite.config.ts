import { defineConfig, loadEnv, type PluginOption } from 'vite';
import react from '@vitejs/plugin-react';
import mdx from '@mdx-js/rollup';
import remarkFrontmatter from 'remark-frontmatter';
import remarkMdxFrontmatter from 'remark-mdx-frontmatter';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import rehypeSlug from 'rehype-slug';
import rehypeHighlight from 'rehype-highlight';

const mdxPlugin = {
  enforce: 'pre' as const,
  ...mdx({
    providerImportSource: '@mdx-js/react',
    remarkPlugins: [
      remarkGfm,
      remarkFrontmatter,
      [remarkMdxFrontmatter, { name: 'frontmatter' }],
      remarkMath,
    ],
    rehypePlugins: [
      rehypeSlug,
      rehypeKatex,
      rehypeHighlight,
    ],
  }),
} as unknown as PluginOption;

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, '.', '');
  return {
    base: env.VITE_BASE_PATH || '/',
    plugins: [mdxPlugin, react()],
    resolve: {
      alias: {
        'virtual:draft-articles':
          command === 'serve'
            ? '/src/lib/draftArticles.dev.ts'
            : '/src/lib/draftArticles.prod.ts',
      },
    },
  };
});
