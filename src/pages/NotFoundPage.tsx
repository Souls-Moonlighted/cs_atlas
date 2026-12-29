import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';
import { useLocale } from '../i18n/LocaleContext';
import { usePageSeo } from '../lib/seo';

export function NotFoundPage() {
  const { locale } = useLocale();

  usePageSeo({
    title: locale === 'vi' ? 'Không tìm thấy trang — CS Atlas' : 'Page Not Found — CS Atlas',
    description:
      locale === 'vi'
        ? 'Không tìm thấy trang bạn yêu cầu trên CS Atlas.'
        : 'The requested page could not be found on CS Atlas.',
    robots: 'noindex, nofollow',
    locale,
  });

  return (
    <div className="container not-found-page">
      <div className="not-found-card">
        <div className="not-found-coord" aria-hidden="true">
          <Compass size={32} strokeWidth={1.4} />
          <span>404 · NOT FOUND</span>
        </div>
        <h1 className="not-found-title">
          {locale === 'vi'
            ? 'Không tìm thấy trang này'
            : 'Page not found'}
        </h1>
        <p className="not-found-text">
          {locale === 'vi'
            ? 'Liên kết bạn truy cập có thể đã thay đổi hoặc bài viết này chưa được đăng.'
            : 'The link you followed may have changed or this article has not been published yet.'}
        </p>
        <Link to="/" className="btn btn-primary">
          <ArrowLeft size={15} strokeWidth={2} />
          <span>{locale === 'vi' ? 'Quay về trang chủ' : 'Back to Home'}</span>
        </Link>
      </div>
    </div>
  );
}
