import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Bookmark,
  Compass,
  Search,
  Sparkles,
} from 'lucide-react';
import { useLocale } from '../i18n/LocaleContext';
import { ALL_ARTICLES } from '../lib/articles';
import { usePageSeo } from '../lib/seo';

export function AboutPage() {
  const { locale } = useLocale();
  const isVi = locale === 'vi';

  usePageSeo({
    title: isVi ? 'Giới thiệu — CS Atlas' : 'About — CS Atlas',
    description: isVi
      ? 'Trang web cá nhân chia sẻ các bài viết song ngữ về đa dạng chủ đề trong khoa học máy tính, từ lịch sử, lý thuyết đến hệ thống và mô phỏng tương tác.'
      : 'A personal blog sharing bilingual articles across diverse topics in computer science, from history and theory to systems and interactive visualizations.',
    path: '/about',
    type: 'website',
    robots: 'index, follow',
    locale,
  });
  const interactiveCount = ALL_ARTICLES.filter((a) => a.hasInteractive).length;

  const features = isVi
    ? [
        {
          icon: Sparkles,
          title: 'Minh họa & mô phỏng tương tác',
          description:
            interactiveCount === 0
              ? 'Hỗ trợ nhúng trực tiếp các mô phỏng và animation tương tác từng bước ngay trong nội dung bài viết.'
              : `${interactiveCount}/${ALL_ARTICLES.length} bài viết hiện có mô phỏng từng bước để bạn tự tay quan sát và thử nghiệm.`,
        },
        {
          icon: Search,
          title: 'Gắn tag & tìm kiếm thông minh',
          description:
            'Lọc bài theo nhiều tag cùng lúc, lọc riêng bài có mô phỏng và tìm kiếm tiếng Việt không cần dấu.',
        },
        {
          icon: Bookmark,
          title: 'Lưu bài, Thích & Chia sẻ',
          description:
            'Đánh dấu bài viết để đọc lại, thích bài viết và chia sẻ liên kết nhanh chóng.',
        },
      ]
    : [
        {
          icon: Sparkles,
          title: 'Interactive Visualizations',
          description:
            interactiveCount === 0
              ? 'Supports interactive visualizations and step-by-step animations embedded right inside articles.'
              : `${interactiveCount} of ${ALL_ARTICLES.length} articles include live, step-by-step demos you can interact with directly.`,
        },
        {
          icon: Search,
          title: 'Tag Filtering & Search',
          description:
            'Filter posts by multiple tags, narrow down to interactive articles, and search across EN/VI (including Vietnamese without diacritics).',
        },
        {
          icon: Bookmark,
          title: 'Bookmarks, Likes & Sharing',
          description:
            'Save articles to read later, like posts, and share links with one click.',
        },
      ];

  return (
    <div className="container page-shell about-page">
      <div className="page-top-bar">
        <Link to="/" className="back-link">
          <ArrowLeft size={15} strokeWidth={1.9} />
          <span>{isVi ? 'Quay lại trang chủ' : 'Back to Home'}</span>
        </Link>
      </div>

      <header className="page-header">
        <span className="page-eyebrow">
          <Compass size={13} strokeWidth={2} aria-hidden="true" />
          <span>{isVi ? 'GIỚI THIỆU' : 'ABOUT'}</span>
        </span>
        <h1 className="page-title">
          {isVi ? 'Về CS Atlas' : 'About CS Atlas'}
        </h1>
        <p className="page-subtitle">
          {isVi
            ? 'Trang web cá nhân chia sẻ các bài viết về đa dạng chủ đề trong khoa học máy tính.'
            : 'A personal blog sharing articles across diverse topics in computer science.'}
        </p>
      </header>

      <div className="about-grid">
        <article className="about-essay">
          {isVi ? (
            <>
              <p>
                <strong>CS Atlas</strong> không chỉ là nơi tôi đăng tải và lưu trữ các bài viết về
                nhiều chủ đề trong khoa học máy tính — từ lịch sử ngành, thuật toán, cấu trúc dữ
                liệu, kiến trúc máy tính, hệ thống, mạng cho đến hệ thống phân tán và lý thuyết tính
                toán — mà còn hướng tới mục tiêu giúp người đọc tìm hiểu thêm về lĩnh vực này, góp
                phần mở mang kiến thức.
              </p>
              <p>
                Mỗi bài viết cố gắng giải thích vấn đề rõ ràng, có ví dụ cụ thể và — với những chủ
                đề phù hợp — kèm theo phần minh họa hoặc mô phỏng tương tác để người đọc dễ hình
                dung cách các ý tưởng trừu tượng vận hành trong thực tế.
              </p>
              <p>
                Hiện tại, trang web chỉ hỗ trợ hai ngôn ngữ chính là <strong>tiếng Anh</strong> và{' '}
                <strong>tiếng Việt</strong> (tiếng mẹ đẻ của tôi).
              </p>
            </>
          ) : (
            <>
              <p>
                <strong>CS Atlas</strong> is not only a personal space where I publish and archive
                articles on diverse topics in computer science — from the history of the field,
                algorithms, data structures, computer architecture, systems, and networking to
                distributed systems and theory — but also a place meant to help readers learn more
                about the field and broaden their knowledge.
              </p>
              <p>
                Each post aims to explain concepts clearly with concrete examples and, wherever
                helpful, interactive visualizations or animations so abstract ideas are easier to
                picture and explore in practice.
              </p>
              <p>
                Currently, the site supports two primary languages: <strong>English</strong> and{' '}
                <strong>Vietnamese</strong> (my native language).
              </p>
            </>
          )}
        </article>

        <aside className="about-sidebar" aria-label={isVi ? 'Tính năng nổi bật' : 'Key features'}>
          <h2 className="section-heading">
            {isVi ? 'Tính năng nổi bật' : 'Key Features'}
          </h2>
          {features.map((feature) => {
            const Icon = feature.icon;
            return (
              <div key={feature.title} className="about-card">
                <div className="about-card-header">
                  <Icon size={16} strokeWidth={1.9} />
                  <h2>{feature.title}</h2>
                </div>
                <p>{feature.description}</p>
              </div>
            );
          })}
        </aside>
      </div>
    </div>
  );
}
