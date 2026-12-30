import type { Locale } from '../types/article';

export const TAG_LABELS: Record<string, Record<Locale, string>> = {
  algorithms: {
    en: 'Algorithms',
    vi: 'Thuật toán',
  },
  graphs: {
    en: 'Graphs',
    vi: 'Đồ thị',
  },
  systems: {
    en: 'Systems',
    vi: 'Hệ thống',
  },
  'distributed-systems': {
    en: 'Distributed Systems',
    vi: 'Hệ thống phân tán',
  },
  'data-structures': {
    en: 'Data Structures',
    vi: 'Cấu trúc dữ liệu',
  },
  'computer-architecture': {
    en: 'Computer Architecture',
    vi: 'Kiến trúc máy tính',
  },
  networking: {
    en: 'Networking',
    vi: 'Mạng máy tính',
  },
  performance: {
    en: 'Performance',
    vi: 'Hiệu năng',
  },
  pathfinding: {
    en: 'Pathfinding',
    vi: 'Tìm đường',
  },
  theory: {
    en: 'Theory',
    vi: 'Lý thuyết',
  },
  visualization: {
    en: 'Visualization',
    vi: 'Trực quan hóa',
  },
  history: {
    en: 'History',
    vi: 'Lịch sử',
  },
  'computer-science': {
    en: 'Computer Science',
    vi: 'Khoa học máy tính',
  },
  compilers: {
    en: 'Compilers',
    vi: 'Trình biên dịch',
  },
  'programming-languages': {
    en: 'Programming Languages',
    vi: 'Ngôn ngữ lập trình',
  },
  'number-representation': {
    en: 'Number Representation',
    vi: 'Biểu diễn số',
  },
};

export interface Translations {
  site: {
    name: string;
    tagline: string;
    description: string;
  };
  nav: {
    atlas: string;
    bookmarks: string;
    about: string;
    search: string;
    searchShortcut: string;
    toggleTheme: string;
    lightMode: string;
    darkMode: string;
    palette: string;
    language: string;
    menu: string;
    close: string;
  };
  hero: {
    eyebrow: string;
    title: string;
    subtitle: string;
    statEssays: string;
    statTags: string;
    statInteractive: string;
  };
  filters: {
    searchPlaceholder: string;
    clearSearch: string;
    allTags: string;
    interactiveOnly: string;
    sortLabel: string;
    sortNewest: string;
    sortUpdated: string;
    sortLiked: string;
    reset: string;
    showingCount: string;
    emptyTitle: string;
    emptyBody: string;
  };
  article: {
    backToAtlas: string;
    featured: string;
    interactive: string;
    published: string;
    updated: string;
    minRead: string;
    fallbackNotice: string;
    tocTitle: string;
    relatedTitle: string;
    like: string;
    liked: string;
    bookmark: string;
    bookmarked: string;
    share: string;
    copyLink: string;
    copied: string;
    nativeShare: string;
    copyMarkdown: string;
    shareToX: string;
    shareToLinkedIn: string;
    shareToFacebook: string;
    codeCopy: string;
    codeCopied: string;
  };
  bookmarks: {
    title: string;
    subtitle: string;
    clearAll: string;
    remove: string;
    emptyTitle: string;
    emptyBody: string;
    browseAtlas: string;
  };
  about: {
    title: string;
    subtitle: string;
  };
  notFound: {
    code: string;
    title: string;
    body: string;
    backHome: string;
  };
  searchModal: {
    placeholder: string;
    tagsHeading: string;
    articlesHeading: string;
    noResults: string;
    hintNavigate: string;
    hintClose: string;
  };
  footer: {
    copyright: string;
    builtWith: string;
    colophon: string;
  };
}

export const translations: Record<Locale, Translations> = {
  en: {
    site: {
      name: 'CS Atlas',
      tagline: 'Computer Science Essays & Visual Guides',
      description:
        'A bilingual cartographic archive of computer science fundamentals, systems intuition, and interactive diagrams.',
    },
    nav: {
      atlas: 'Atlas',
      bookmarks: 'Bookmarks',
      about: 'About',
      search: 'Search',
      searchShortcut: '⌘K',
      toggleTheme: 'Toggle theme',
      lightMode: 'Light mode',
      darkMode: 'Dark mode',
      palette: 'Color palette',
      language: 'Language',
      menu: 'Menu',
      close: 'Close',
    },
    hero: {
      eyebrow: 'Computer Science · Bilingual EN / VI',
      title: 'Notes on computer science — from history and theory to systems.',
      subtitle:
        'Clear essays, mathematical notes, and interactive visualizations exploring algorithms, memory, networks, and distributed systems.',
      statEssays: 'Articles',
      statTags: 'Topics',
      statInteractive: 'Interactive demos',
    },
    filters: {
      searchPlaceholder: 'Search essays, concepts, or tags…',
      clearSearch: 'Clear search',
      allTags: 'Topics',
      interactiveOnly: 'Interactive only',
      sortLabel: 'Sort by',
      sortNewest: 'Newest',
      sortUpdated: 'Recently updated',
      sortLiked: 'Most liked',
      reset: 'Reset filters',
      showingCount: 'Showing',
      emptyTitle: 'No matching articles found',
      emptyBody: 'Try removing a topic filter or broadening your search query.',
    },
    article: {
      backToAtlas: 'Back to Atlas',
      featured: 'Featured',
      interactive: 'Interactive',
      published: 'Published',
      updated: 'Updated',
      minRead: 'min read',
      fallbackNotice:
        'This essay is not yet available in your selected language. Showing the available edition.',
      tocTitle: 'On this page',
      relatedTitle: 'Related essays',
      like: 'Like',
      liked: 'Liked',
      bookmark: 'Bookmark',
      bookmarked: 'Saved',
      share: 'Share',
      copyLink: 'Copy link',
      copied: 'Copied!',
      nativeShare: 'Share via device',
      copyMarkdown: 'Copy Markdown link',
      shareToX: 'Share on X',
      shareToLinkedIn: 'Share on LinkedIn',
      shareToFacebook: 'Share on Facebook',
      codeCopy: 'Copy',
      codeCopied: 'Copied!',
    },
    bookmarks: {
      title: 'Saved Reading List',
      subtitle: 'Essays bookmarked locally in this browser for later study.',
      clearAll: 'Clear all',
      remove: 'Remove bookmark',
      emptyTitle: 'Your reading list is empty',
      emptyBody: 'Bookmark any essay from the atlas to keep it within reach here.',
      browseAtlas: 'Browse the Atlas',
    },
    about: {
      title: 'About CS Atlas',
      subtitle: 'A personal site for computer science articles and interactive visualizations.',
    },
    notFound: {
      code: '404 · Not Found',
      title: 'Page not found',
      body: 'The article or route you requested could not be found.',
      backHome: 'Back to Home',
    },
    searchModal: {
      placeholder: 'Search titles, summaries, keywords, or tags…',
      tagsHeading: 'Topics',
      articlesHeading: 'Essays',
      noResults: 'No matching essays or topics.',
      hintNavigate: 'Select to open',
      hintClose: 'Esc to close',
    },
    footer: {
      copyright: 'CS Atlas',
      builtWith: 'Interactive Demos · EN / VI',
      colophon: 'Notes on algorithms, architecture & distributed systems.',
    },
  },
  vi: {
    site: {
      name: 'CS Atlas',
      tagline: 'Tiểu luận Khoa học Máy tính & Minh họa Trực quan',
      description:
        'Trang web song ngữ chia sẻ kiến thức nền tảng khoa học máy tính, tư duy hệ thống và mô phỏng tương tác.',
    },
    nav: {
      atlas: 'Atlas',
      bookmarks: 'Đã lưu',
      about: 'Giới thiệu',
      search: 'Tìm kiếm',
      searchShortcut: '⌘K',
      toggleTheme: 'Chuyển giao diện sáng/tối',
      lightMode: 'Chế độ sáng',
      darkMode: 'Chế độ tối',
      palette: 'Bảng màu',
      language: 'Ngôn ngữ',
      menu: 'Danh mục',
      close: 'Đóng',
    },
    hero: {
      eyebrow: 'Khoa học Máy tính · Song ngữ VI / EN',
      title: 'Ghi chép về khoa học máy tính — từ lịch sử, lý thuyết đến hệ thống.',
      subtitle:
        'Bài viết rõ ràng, ghi chú toán học và mô phỏng tương tác về thuật toán, bộ nhớ, mạng và hệ thống phân tán.',
      statEssays: 'Bài viết',
      statTags: 'Chủ đề',
      statInteractive: 'Mô phỏng tương tác',
    },
    filters: {
      searchPlaceholder: 'Tìm bài viết, khái niệm hoặc chủ đề…',
      clearSearch: 'Xóa tìm kiếm',
      allTags: 'Chủ đề',
      interactiveOnly: 'Chỉ bài có mô phỏng',
      sortLabel: 'Sắp xếp',
      sortNewest: 'Mới nhất',
      sortUpdated: 'Cập nhật gần đây',
      sortLiked: 'Nhiều lượt thích',
      reset: 'Đặt lại bộ lọc',
      showingCount: 'Đang hiển thị',
      emptyTitle: 'Không tìm thấy bài viết phù hợp',
      emptyBody: 'Hãy thử bỏ bớt chủ đề hoặc mở rộng từ khóa tìm kiếm.',
    },
    article: {
      backToAtlas: 'Quay lại Atlas',
      featured: 'Nổi bật',
      interactive: 'Tương tác',
      published: 'Đăng ngày',
      updated: 'Cập nhật',
      minRead: 'phút đọc',
      fallbackNotice:
        'Bài viết này chưa có phiên bản theo ngôn ngữ bạn chọn. Đang hiển thị phiên bản hiện có.',
      tocTitle: 'Mục lục bài viết',
      relatedTitle: 'Bài viết liên quan',
      like: 'Thích',
      liked: 'Đã thích',
      bookmark: 'Lưu bài',
      bookmarked: 'Đã lưu',
      share: 'Chia sẻ',
      copyLink: 'Sao chép liên kết',
      copied: 'Đã sao chép!',
      nativeShare: 'Chia sẻ qua thiết bị',
      copyMarkdown: 'Sao chép liên kết Markdown',
      shareToX: 'Chia sẻ lên X',
      shareToLinkedIn: 'Chia sẻ lên LinkedIn',
      shareToFacebook: 'Chia sẻ lên Facebook',
      codeCopy: 'Sao chép',
      codeCopied: 'Đã sao chép!',
    },
    bookmarks: {
      title: 'Danh sách Đọc đã lưu',
      subtitle: 'Các bài viết được lưu cục bộ trong trình duyệt này để đọc lại.',
      clearAll: 'Xóa tất cả',
      remove: 'Bỏ lưu bài viết',
      emptyTitle: 'Danh sách đọc đang trống',
      emptyBody: 'Hãy lưu lại các bài viết từ Atlas để dễ dàng mở lại tại đây.',
      browseAtlas: 'Khám phá Atlas',
    },
    about: {
      title: 'Giới thiệu CS Atlas',
      subtitle: 'Trang web cá nhân chia sẻ bài viết và mô phỏng về khoa học máy tính.',
    },
    notFound: {
      code: '404 · Không tìm thấy',
      title: 'Không tìm thấy trang này',
      body: 'Bài viết hoặc đường dẫn bạn yêu cầu không tồn tại trên CS Atlas.',
      backHome: 'Quay về trang chủ',
    },
    searchModal: {
      placeholder: 'Tìm tiêu đề, tóm tắt, từ khóa hoặc chủ đề…',
      tagsHeading: 'Chủ đề',
      articlesHeading: 'Bài viết',
      noResults: 'Không tìm thấy bài viết hoặc chủ đề phù hợp.',
      hintNavigate: 'Chọn để mở',
      hintClose: 'Esc để đóng',
    },
    footer: {
      copyright: 'CS Atlas',
      builtWith: 'Mô phỏng tương tác · VI / EN',
      colophon: 'Ghi chép về thuật toán, kiến trúc máy tính & hệ thống phân tán.',
    },
  },
};

export function formatTagFallback(tag: string): string {
  return tag
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export function getTagLabelForLocale(tag: string, locale: Locale): string {
  const normalized = tag.trim().toLowerCase();
  const known = TAG_LABELS[normalized];
  if (known) return known[locale];
  return formatTagFallback(tag);
}

export function formatDateForLocale(isoDate: string, locale: Locale): string {
  if (!isoDate) return '';
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate.trim());
  const date = match
    ? new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])))
    : new Date(isoDate);

  if (Number.isNaN(date.getTime())) return isoDate;

  try {
    return new Intl.DateTimeFormat(locale === 'vi' ? 'vi-VN' : 'en-US', {
      year: 'numeric',
      month: locale === 'vi' ? '2-digit' : 'short',
      day: '2-digit',
      timeZone: 'UTC',
    }).format(date);
  } catch {
    return isoDate;
  }
}
