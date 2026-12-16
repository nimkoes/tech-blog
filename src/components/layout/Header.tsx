import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import styles from './Header.module.scss';
import SearchSidebar from './SearchSidebar';
import CategorySidebar from './CategorySidebar';
import { useTheme } from '~/context/ThemeContext';
import { useBookmarks } from '~/context/BookmarkContext';
import { Bookmark, Compass, Search, Sun, Moon } from 'lucide-react';

export default function Header() {
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isCategoryOpen, setIsCategoryOpen] = useState(false);
  const [showHeaderMission, setShowHeaderMission] = useState(false);
  const { theme, toggleTheme } = useTheme();
  const {
    bookmarks,
    isHydrated: areBookmarksHydrated,
    isManagerOpen,
    openManager,
    closeManager,
  } = useBookmarks();
  const searchButtonRef = useRef<HTMLButtonElement>(null);
  const categoryButtonRef = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();

  const handleSearchClick = () => {
    closeManager();
    setIsCategoryOpen(false);
    setIsSearchOpen(true);
  };

  const handleSearchClose = () => {
    setIsSearchOpen(false);
    searchButtonRef.current?.focus();
  };

  const handleCategoryOpen = () => {
    closeManager();
    setIsSearchOpen(false);
    setIsCategoryOpen(true);
  };

  const handleBookmarkOpen = () => {
    setIsSearchOpen(false);
    setIsCategoryOpen(false);
    openManager();
  };

  const handleCategoryClose = () => {
    setIsCategoryOpen(false);
    categoryButtonRef.current?.focus();
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const isCommandK = (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k';
      if (!isCommandK) return;
      event.preventDefault();
      closeManager();
      setIsCategoryOpen(false);
      setIsSearchOpen(true);
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [closeManager]);

  useEffect(() => {
    const isHome = pathname === '/';
    if (!isHome) {
      setShowHeaderMission(false);
      return;
    }

    const target = document.getElementById('home-intro-anchor');
    if (!target) {
      setShowHeaderMission(false);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        setShowHeaderMission(!entry.isIntersecting);
      },
      {
        threshold: 0.12,
        rootMargin: '-56px 0px 0px 0px',
      }
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, [pathname]);

  return (
    <>
      <header className={styles.header}>
        <div className={styles.container}>
          <div className={styles.left}>
            <Link href="/" className={styles.logo}>
              nimkoes tech
            </Link>
            <a
              href="https://github.com/nimkoes"
              target="_blank"
              rel="noopener noreferrer"
              className={styles.githubLink}
            >
              github
            </a>
          </div>
          <p
            className={`${styles.missionInHeader} ${showHeaderMission ? styles.missionVisible : ''}`}
            aria-hidden={!showHeaderMission}
          >
            <span className={styles.missionText}>I work diligently to become lazy ☕</span>
          </p>
          <div className={styles.buttons}>
            <button
              type="button"
              className={styles.bookmarkButton}
              onClick={handleBookmarkOpen}
              aria-label={`북마크 열기${areBookmarksHydrated ? `, ${bookmarks.length}개 저장됨` : ''}`}
              aria-haspopup="dialog"
              aria-expanded={isManagerOpen}
              aria-controls="bookmark-manager"
            >
              <Bookmark size={16} fill={bookmarks.length > 0 ? 'currentColor' : 'none'} aria-hidden="true" />
              <span className={styles.bookmarkLabel}>북마크</span>
              {areBookmarksHydrated && bookmarks.length > 0 && (
                <span className={styles.bookmarkCount} aria-hidden="true">{bookmarks.length}</span>
              )}
            </button>
            <button
              type="button"
              className={styles.exploreButton}
              ref={categoryButtonRef}
              onClick={handleCategoryOpen}
              aria-label="탐색 패널 열기"
              aria-expanded={isCategoryOpen}
              aria-controls="category-sidebar"
            >
              <Compass size={16} />
              <span className={styles.exploreLabel}>탐색</span>
            </button>
            <button
              type="button"
              className={styles.searchButton}
              ref={searchButtonRef}
              onClick={handleSearchClick}
              aria-label="검색 열기"
              aria-expanded={isSearchOpen}
              aria-controls="search-sidebar"
            >
              <Search size={16} />
              <span className={styles.searchLabel}>글 검색</span>
              <span className={styles.shortcut}>⌘K / Ctrl+K</span>
            </button>
            {theme && (
              <button
                type="button"
                className={styles.themeToggle}
                aria-label={theme === 'dark' ? '밝은 화면으로 전환' : '어두운 화면으로 전환'}
                onClick={toggleTheme}
              >
                {theme === 'dark' ? (
                  <Moon size={22} />
                ) : (
                  <Sun size={22} />
                )}
              </button>
            )}
          </div>
        </div>
      </header>
      <SearchSidebar isOpen={isSearchOpen} onClose={handleSearchClose} />
      <CategorySidebar isOpen={isCategoryOpen} onClose={handleCategoryClose} />
    </>
  );
}
