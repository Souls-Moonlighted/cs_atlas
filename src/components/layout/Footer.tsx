import { Link } from 'react-router-dom';
import { useLocale } from '../../i18n/LocaleContext';
import { BrandMark } from './Header';

export function Footer() {
  const { t } = useLocale();
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div className="footer-brand">
          <Link to="/" className="footer-brand-link">
            <BrandMark />
            <span className="brand-wordmark">CS Atlas</span>
          </Link>
          <p className="footer-tagline">{t.footer.tagline}</p>
        </div>

        <div className="footer-links-group">
          <div className="footer-col">
            <span className="footer-col-label">{t.footer.navigationHeading}</span>
            <Link to="/" className="footer-link">{t.nav.atlas}</Link>
            <Link to="/bookmarks" className="footer-link">{t.nav.bookmarks}</Link>
            <Link to="/about" className="footer-link">{t.nav.about}</Link>
          </div>

          <div className="footer-col">
            <span className="footer-col-label">{t.footer.indexHeading}</span>
            <Link to="/#catalog-heading" state={{ scrollToHash: true }} className="footer-link">
              {t.footer.allEssaysLink}
            </Link>
            <Link
              to="/?interactive=1#catalog-heading"
              state={{ scrollToHash: true }}
              className="footer-link"
            >
              {t.footer.interactiveLink}
            </Link>
          </div>
        </div>
      </div>

      <div className="container footer-bottom">
        <span className="footer-copy">
          © {year} CS Atlas. {t.footer.copyright}
        </span>
        <span className="footer-coords">{t.footer.colophon}</span>
      </div>
    </footer>
  );
}
