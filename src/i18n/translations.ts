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
    searchPlaceholder: string;
    quickSearchLabel: string;
    searchShortcut: string;
    openSearch: string;
    mainNavLabel: string;
    mobileNavLabel: string;
    mobileMenuTitle: string;
    savedCountSuffix: string;
    skipToContent: string;
    switchToOtherLocale: string;
    switchLocaleTitle: string;
    toggleTheme: string;
    lightMode: string;
    darkMode: string;
    switchToLight: string;
    switchToDark: string;
    palette: string;
    choosePalette: string;
    language: string;
    menu: string;
    openMenu: string;
    closeMenu: string;
    close: string;
    homeAriaLabel: string;
  };
  hero: {
    title: string;
    subtitle: string;
    metaEssays: string;
    metaInteractive: string;
    metaBilingual: string;
    metaAriaLabel: string;
    labsHeading: string;
    startReading: string;
    exploreIndex: string;
  };
  sections: {
    featuredTitle: string;
    featuredMeta: string;
    indexTitle: string;
    indexUnit: string;
    emptyPublishedTitle: string;
  };
  filters: {
    sectionLabel: string;
    searchPlaceholder: string;
    searchAriaLabel: string;
    clearSearch: string;
    allTags: string;
    tagsGroupLabel: string;
    interactiveOnly: string;
    sortLabel: string;
    sortAriaLabel: string;
    sortNewest: string;
    sortUpdated: string;
    sortLiked: string;
    sortLikedUnavailable: string;
    reset: string;
    showingPrefix: string;
    showingOf: string;
    showingUnit: string;
    andActiveNote: string;
    filterHint: string;
    unknownTagPrefix: string;
    removeUnknownTag: string;
    emptyTitle: string;
    emptyBody: string;
  };
  article: {
    backToAtlas: string;
    featured: string;
    interactive: string;
    published: string;
    publishedShort: string;
    updated: string;
    minRead: string;
    minShort: string;
    fallbackNotice: string;
    fallbackChipTitle: string;
    tocTitle: string;
    relatedTitle: string;
    like: string;
    liked: string;
    likeSyncError: string;
    bookmark: string;
    bookmarked: string;
    bookmarkEssay: string;
    removeBookmark: string;
    bookmarkSavedToast: string;
    bookmarkRemovedToast: string;
    viewBookmarks: string;
    filterByTag: string;
    removeTagFilter: string;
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
    dialogLabel: string;
    inputLabel: string;
    placeholder: string;
    clearSearch: string;
    close: string;
    tagsHeading: string;
    articlesHeading: string;
    emptyCatalog: string;
    noResults: string;
    hintFooter: string;
    interactiveTitle: string;
  };
  footer: {
    tagline: string;
    navigationHeading: string;
    indexHeading: string;
    allEssaysLink: string;
    interactiveLink: string;
    copyright: string;
    colophon: string;
  };
}

export const translations: Record<Locale, Translations> = {
  en: {
    site: {
      name: 'CS Atlas',
      tagline: 'Computer Science Essays & Interactive Labs',
      description:
        'A personal bilingual publication covering computer science history, compilers, computer architecture, binary and number representation, and systems — with hardware-accurate interactive labs.',
    },
    nav: {
      atlas: 'Atlas',
      bookmarks: 'Bookmarks',
      about: 'About',
      search: 'Search',
      searchPlaceholder: 'Search…',
      quickSearchLabel: 'Quick jump',
      searchShortcut: '⌘K',
      openSearch: 'Open search',
      mainNavLabel: 'Main navigation',
      mobileNavLabel: 'Mobile navigation',
      mobileMenuTitle: 'Navigation',
      savedCountSuffix: 'saved essays',
      skipToContent: 'Skip to main content',
      switchToOtherLocale: 'Switch to Vietnamese',
      switchLocaleTitle: 'Chuyển sang tiếng Việt',
      toggleTheme: 'Toggle theme',
      lightMode: 'Light mode',
      darkMode: 'Dark mode',
      switchToLight: 'Switch to light mode',
      switchToDark: 'Switch to dark mode',
      palette: 'Color palette',
      choosePalette: 'Choose color palette',
      language: 'Language',
      menu: 'Menu',
      openMenu: 'Open menu',
      closeMenu: 'Close menu',
      close: 'Close',
      homeAriaLabel: 'CS Atlas Home',
    },
    hero: {
      title: 'Notes on computer science — from history and theory to systems.',
      subtitle:
        'A bilingual publication exploring computer science history, compilers, computer architecture, binary representation, and systems — paired with interactive labs where direct manipulation clarifies the mechanism.',
      metaEssays: 'essays',
      metaInteractive: 'interactive labs',
      metaBilingual: 'EN / VI',
      metaAriaLabel: 'Publication overview',
      labsHeading: 'Interactive Labs',
      startReading: 'Read latest essay',
      exploreIndex: 'Explore index',
    },
    sections: {
      featuredTitle: 'Featured Essays',
      featuredMeta: 'Selected',
      indexTitle: 'Atlas Index',
      indexUnit: 'essays',
      emptyPublishedTitle: 'No essays published yet',
    },
    filters: {
      sectionLabel: 'Search and filter essays',
      searchPlaceholder: 'Search essays, topics (e.g. byte)…',
      searchAriaLabel: 'Search essays',
      clearSearch: 'Clear search',
      allTags: 'Topics',
      tagsGroupLabel: 'Filter by topics',
      interactiveOnly: 'Interactive only',
      sortLabel: 'Sort by',
      sortAriaLabel: 'Sort essays by',
      sortNewest: 'Newest published',
      sortUpdated: 'Recently updated',
      sortLiked: 'Most liked',
      sortLikedUnavailable: 'Most liked (offline)',
      reset: 'Reset filters',
      showingPrefix: 'Showing',
      showingOf: 'of',
      showingUnit: 'essays',
      andActiveNote: ' (matching all selected topics)',
      filterHint: 'Selecting multiple topics narrows results (AND). Works without Vietnamese accents.',
      unknownTagPrefix: 'Unknown topic:',
      removeUnknownTag: 'Remove unknown topic filter',
      emptyTitle: 'No essays match your current filters',
      emptyBody: 'Try removing a topic filter, turning off Interactive only, or broadening your search query.',
    },
    article: {
      backToAtlas: 'Back to Atlas',
      featured: 'Featured',
      interactive: 'Interactive',
      published: 'Published',
      publishedShort: 'Published',
      updated: 'Updated',
      minRead: 'min read',
      minShort: 'min',
      fallbackNotice:
        'This essay is not yet available in your selected language. Showing the available edition.',
      fallbackChipTitle: 'Not yet translated to English',
      tocTitle: 'On this page',
      relatedTitle: 'Related essays',
      like: 'Like',
      liked: 'Liked',
      likeSyncError: 'Could not sync like right now. Change reverted.',
      bookmark: 'Bookmark',
      bookmarked: 'Saved',
      bookmarkEssay: 'Save essay',
      removeBookmark: 'Remove bookmark',
      bookmarkSavedToast: 'Saved to Bookmarks',
      bookmarkRemovedToast: 'Removed from Bookmarks',
      viewBookmarks: 'View',
      filterByTag: 'Filter by topic',
      removeTagFilter: 'Remove topic filter',
      share: 'Share',
      copyLink: 'Copy link',
      copied: 'Copied',
      nativeShare: 'Share via device',
      copyMarkdown: 'Copy Markdown link',
      shareToX: 'Share on X',
      shareToLinkedIn: 'Share on LinkedIn',
      shareToFacebook: 'Share on Facebook',
      codeCopy: 'Copy',
      codeCopied: 'Copied',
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
      subtitle: 'A personal site for computer science essays and interactive visualizations.',
    },
    notFound: {
      code: '404 · Not Found',
      title: 'Page not found',
      body: 'The essay or route you requested could not be found.',
      backHome: 'Back to Home',
    },
    searchModal: {
      dialogLabel: 'Global search',
      inputLabel: 'Search essays and topics',
      placeholder: 'Search essays, concepts, or topics…',
      clearSearch: 'Clear search',
      close: 'Close',
      tagsHeading: 'Topics',
      articlesHeading: 'Essays',
      emptyCatalog: 'No essays published yet.',
      noResults: 'No essays found matching',
      hintFooter: '↑↓ to navigate · Enter to open · ESC to close · Works without Vietnamese accents',
      interactiveTitle: 'Interactive lab',
    },
    footer: {
      tagline:
        'Independent bilingual notebook on computer science, built around primary sources and small interactive experiments.',
      navigationHeading: 'Navigation',
      indexHeading: 'Quick Links',
      allEssaysLink: 'All essays',
      interactiveLink: 'Interactive labs',
      copyright: 'Written and illustrated independently.',
      colophon: 'EN / VI · Account-free reading.',
    },
  },
  vi: {
    site: {
      name: 'CS Atlas',
      tagline: 'Bài viết Khoa học Máy tính & Mô phỏng Tương tác',
      description:
        'Ấn phẩm cá nhân song ngữ về lịch sử khoa học máy tính, trình biên dịch, kiến trúc máy tính, biểu diễn nhị phân, biểu diễn số và hệ thống — kèm mô phỏng tương tác sát đặc tả phần cứng.',
    },
    nav: {
      atlas: 'Atlas',
      bookmarks: 'Đã lưu',
      about: 'Giới thiệu',
      search: 'Tìm kiếm',
      searchPlaceholder: 'Tìm kiếm…',
      quickSearchLabel: 'Tìm nhanh',
      searchShortcut: '⌘K',
      openSearch: 'Mở tìm kiếm',
      mainNavLabel: 'Điều hướng chính',
      mobileNavLabel: 'Menu di động',
      mobileMenuTitle: 'Điều hướng',
      savedCountSuffix: 'bài đã lưu',
      skipToContent: 'Chuyển tới nội dung chính',
      switchToOtherLocale: 'Chuyển sang tiếng Anh',
      switchLocaleTitle: 'Switch to English',
      toggleTheme: 'Chuyển giao diện sáng/tối',
      lightMode: 'Nền sáng',
      darkMode: 'Nền tối',
      switchToLight: 'Chuyển sang nền sáng',
      switchToDark: 'Chuyển sang nền tối',
      palette: 'Bảng màu',
      choosePalette: 'Chọn bảng màu',
      language: 'Ngôn ngữ',
      menu: 'Menu',
      openMenu: 'Mở menu',
      closeMenu: 'Đóng menu',
      close: 'Đóng',
      homeAriaLabel: 'Trang chủ CS Atlas',
    },
    hero: {
      title: 'Ghi chép về khoa học máy tính — từ lịch sử, lý thuyết đến hệ thống.',
      subtitle:
        'Ấn phẩm song ngữ tìm hiểu lịch sử khoa học máy tính, trình biên dịch, kiến trúc máy tính, biểu diễn nhị phân và hệ thống — kèm mô phỏng tương tác giúp quan sát trực tiếp cơ chế vận hành.',
      metaEssays: 'bài viết',
      metaInteractive: 'mô phỏng tương tác',
      metaBilingual: 'EN / VI',
      metaAriaLabel: 'Tổng quan ấn phẩm',
      labsHeading: 'Mô phỏng tương tác',
      startReading: 'Đọc bài mới nhất',
      exploreIndex: 'Khám phá mục lục',
    },
    sections: {
      featuredTitle: 'Bài viết nổi bật',
      featuredMeta: 'Tuyển chọn',
      indexTitle: 'Mục lục Atlas',
      indexUnit: 'bài viết',
      emptyPublishedTitle: 'Chưa có bài viết nào',
    },
    filters: {
      sectionLabel: 'Tìm kiếm và lọc bài viết',
      searchPlaceholder: 'Tìm bài viết, chủ đề (vd: byte)…',
      searchAriaLabel: 'Tìm bài viết',
      clearSearch: 'Xóa tìm kiếm',
      allTags: 'Chủ đề',
      tagsGroupLabel: 'Lọc theo chủ đề',
      interactiveOnly: 'Chỉ bài tương tác',
      sortLabel: 'Sắp xếp',
      sortAriaLabel: 'Sắp xếp bài viết theo',
      sortNewest: 'Mới nhất',
      sortUpdated: 'Cập nhật gần đây',
      sortLiked: 'Nhiều lượt thích',
      sortLikedUnavailable: 'Nhiều lượt thích (ngoại tuyến)',
      reset: 'Đặt lại bộ lọc',
      showingPrefix: 'Hiển thị',
      showingOf: '/',
      showingUnit: 'bài viết',
      andActiveNote: ' (khớp tất cả chủ đề đã chọn)',
      filterHint: 'Chọn nhiều chủ đề để thu hẹp kết quả (AND). Hỗ trợ tìm tiếng Việt không dấu.',
      unknownTagPrefix: 'Chủ đề không tồn tại:',
      removeUnknownTag: 'Xóa bộ lọc chủ đề không hợp lệ',
      emptyTitle: 'Không có bài viết nào khớp bộ lọc',
      emptyBody: 'Thử bỏ bớt một vài chủ đề, tắt bộ lọc Chỉ bài tương tác, hoặc mở rộng từ khóa tìm kiếm.',
    },
    article: {
      backToAtlas: 'Quay lại Atlas',
      featured: 'Nổi bật',
      interactive: 'Tương tác',
      published: 'Đăng ngày',
      publishedShort: 'Đăng',
      updated: 'Cập nhật',
      minRead: 'phút đọc',
      minShort: 'phút',
      fallbackNotice:
        'Bài viết này chưa có phiên bản theo ngôn ngữ bạn chọn. Đang hiển thị phiên bản hiện có.',
      fallbackChipTitle: 'Chưa có bản dịch tiếng Việt',
      tocTitle: 'Mục lục bài viết',
      relatedTitle: 'Bài viết liên quan',
      like: 'Thích',
      liked: 'Đã thích',
      likeSyncError: 'Chưa thể đồng bộ lượt thích. Đã hoàn tác thay đổi.',
      bookmark: 'Lưu bài',
      bookmarked: 'Đã lưu',
      bookmarkEssay: 'Lưu bài viết',
      removeBookmark: 'Bỏ lưu bài viết',
      bookmarkSavedToast: 'Đã lưu vào mục Đã lưu',
      bookmarkRemovedToast: 'Đã bỏ khỏi mục Đã lưu',
      viewBookmarks: 'Xem',
      filterByTag: 'Lọc theo chủ đề',
      removeTagFilter: 'Bỏ lọc chủ đề',
      share: 'Chia sẻ',
      copyLink: 'Sao chép liên kết',
      copied: 'Đã sao chép',
      nativeShare: 'Chia sẻ qua thiết bị',
      copyMarkdown: 'Sao chép liên kết Markdown',
      shareToX: 'Chia sẻ lên X',
      shareToLinkedIn: 'Chia sẻ lên LinkedIn',
      shareToFacebook: 'Chia sẻ lên Facebook',
      codeCopy: 'Sao chép',
      codeCopied: 'Đã sao chép',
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
      subtitle: 'Trang web cá nhân chia sẻ bài viết và mô phỏng tương tác về khoa học máy tính.',
    },
    notFound: {
      code: '404 · Không tìm thấy',
      title: 'Không tìm thấy trang này',
      body: 'Bài viết hoặc đường dẫn bạn yêu cầu không tồn tại trên CS Atlas.',
      backHome: 'Quay về trang chủ',
    },
    searchModal: {
      dialogLabel: 'Tìm kiếm toàn cục',
      inputLabel: 'Tìm bài viết và chủ đề',
      placeholder: 'Tìm bài viết, khái niệm hoặc chủ đề…',
      clearSearch: 'Xóa từ khóa',
      close: 'Đóng',
      tagsHeading: 'Chủ đề',
      articlesHeading: 'Bài viết',
      emptyCatalog: 'Chưa có bài viết nào để tìm kiếm.',
      noResults: 'Không tìm thấy kết quả cho',
      hintFooter: '↑↓ di chuyển · Enter để mở · ESC để đóng · Hỗ trợ tìm không dấu',
      interactiveTitle: 'Mô phỏng tương tác',
    },
    footer: {
      tagline:
        'Sổ tay song ngữ độc lập về khoa học máy tính, dựa trên tư liệu gốc và các mô phỏng tương tác nhỏ.',
      navigationHeading: 'Điều hướng',
      indexHeading: 'Liên kết nhanh',
      allEssaysLink: 'Tất cả bài viết',
      interactiveLink: 'Mô phỏng tương tác',
      copyright: 'Viết và minh họa độc lập.',
      colophon: 'EN / VI · Đọc không cần tài khoản.',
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
