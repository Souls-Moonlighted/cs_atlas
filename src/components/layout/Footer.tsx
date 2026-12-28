import { Link } from 'react-router-dom';
import { useLocale } from '../../i18n/LocaleContext';
import { ALL_ARTICLES } from '../../lib/articles';
import { BrandMark } from './Header';

export function Footer() {
  const { locale } = useLocale();
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div className="footer-brand">
          <Link to="/" className="footer-brand-link">
            <BrandMark />
            <span className="brand-wordmark">CS Atlas</span>
          </Link>
          <p className="footer-tagline">
            {locale === 'vi'
              ? 'Trang viết cá nhân về khoa học máy tính — chia sẻ các bài viết đa chủ đề kèm mô phỏng tương tác song ngữ Anh–Việt.'
              : 'A personal computer science blog sharing multi-topic essays and bilingual interactive visualizations.'}
          </p>
        </div>

        <div className="footer-links-group">
          <div className="footer-col">
            <span className="footer-col-label">
              {locale === 'vi' ? 'Điều hướng' : 'Navigation'}
            </span>
            <Link to="/" className="footer-link">Atlas</Link>
            <Link to="/bookmarks" className="footer-link">
              {locale === 'vi' ? 'Đã lưu' : 'Bookmarks'}
            </Link>
            <Link to="/about" className="footer-link">
              {locale === 'vi' ? 'Giới thiệu' : 'About'}
            </Link>
          </div>

          <div className="footer-col">
            <span className="footer-col-label">
              {locale === 'vi' ? 'Mục lục' : 'Index'}
            </span>
            <span className="footer-stat">
              {ALL_ARTICLES.length} {locale === 'vi' ? 'bài viết' : 'articles'}
            </span>
            <span className="footer-stat">EN / VI</span>
            <span className="footer-stat">
              {locale === 'vi' ? 'Mô phỏng tương tác' : 'Interactive demos'}
            </span>
          </div>
        </div>
      </div>

      <div className="container footer-bottom">
        <span className="footer-copy">
          © {year} CS Atlas. {locale === 'vi' ? 'Viết và minh họa độc lập.' : 'Written and illustrated independently.'}
        </span>
        <span className="footer-coords" aria-hidden="true">
          CS ATLAS · ED. {year}
        </span>
      </div>
    </footer>
  );
}
