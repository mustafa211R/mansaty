import {
  CheckCircle2,
  Compass,
  FolderKanban,
  Home,
  Lock,
  MapPin,
  Menu,
  PlusCircle,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { OwnerAuthModal } from './components/OwnerAuthModal';
import { OwnerStudioModal } from './components/OwnerStudioModal';
import { PrintReportView } from './components/PrintReportView';
import { ProjectCard } from './components/ProjectCard';
import { ProjectDetailModal } from './components/ProjectDetailModal';
import { WhatsAppIcon } from './components/WhatsAppIcon';
import { ar, getProjectTypeLabel, WHATSAPP_REQUEST_URL } from './i18n';
import { PROJECT_TYPES, ProjectPost, UserReaction } from './types';
import {
  computeSmartAnalytics,
  computeSmartScore,
  computeSmartSearchScore,
  loadInterestProfile,
  recordSmartInteraction,
} from './utils/smartTracking';

const REACTIONS_STORAGE_KEY = 'talib_gallery_reactions_v1';

function extractPostIdFromLocation(): string | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const queryId = params.get('post');
  if (queryId) return queryId;
  const match = window.location.pathname.match(/^\/gallery\/post\/([^/]+)\/?$/);
  return match ? decodeURIComponent(match[1]) : null;
}

export default function App() {
  const [posts, setPosts] = useState<ProjectPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCity, setSelectedCity] = useState<string>('ALL');
  const [selectedType, setSelectedType] = useState<string>('ALL');
  const [selectedSchool, setSelectedSchool] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<'smart' | 'newest' | 'popular' | 'viewed'>('smart');

  const [activePost, setActivePost] = useState<ProjectPost | null>(null);
  const [printPost, setPrintPost] = useState<ProjectPost | null>(null);
  const [toastMessage, setToastMessage] = useState<string>('');
  const [interestProfile, setInterestProfile] = useState(() => loadInterestProfile());
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const [reactions, setReactions] = useState<Record<string, UserReaction>>(() => {
    try {
      const raw = localStorage.getItem(REACTIONS_STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  // Never persist verification token across sessions; every publish request requires verification
  const [ownerToken, setOwnerToken] = useState<string>('');
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [studioModalOpen, setStudioModalOpen] = useState(false);

  useEffect(() => {
    document.documentElement.lang = 'ar';
    document.documentElement.dir = 'rtl';
  }, []);

  // Prevent background page scrollbar while any overlay modal/drawer is open (eliminates double scrollbars)
  useEffect(() => {
    const hasOverlay = Boolean(activePost || authModalOpen || studioModalOpen || mobileMenuOpen);
    document.body.style.overflow = hasOverlay ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [activePost, authModalOpen, studioModalOpen, mobileMenuOpen]);

  // Keep client-side page title & social meta tags synchronized with the opened post
  useEffect(() => {
    const baseTitle = `${ar.brand} | ${ar.shortBrand}`;
    const setMeta = (selector: string, content: string) => {
      const el = document.querySelector<HTMLMetaElement>(selector);
      if (el) el.setAttribute('content', content);
    };

    if (activePost) {
      const fullTitle = `${activePost.title} — ${baseTitle}`;
      const desc = `${activePost.summary} | ${getProjectTypeLabel(activePost.projectType)}${
        activePost.school ? ` · ${activePost.school}` : ''
      } · ${activePost.city}`;
      const imgUrl = `${window.location.origin}/gallery/og-image/${encodeURIComponent(activePost.id)}.jpg`;
      document.title = fullTitle;
      setMeta('meta[name="description"]', desc);
      setMeta('meta[property="og:title"]', activePost.title);
      setMeta('meta[property="og:description"]', desc);
      setMeta('meta[property="og:image"]', imgUrl);
      setMeta('meta[name="twitter:title"]', activePost.title);
      setMeta('meta[name="twitter:description"]', desc);
      setMeta('meta[name="twitter:image"]', imgUrl);
    } else {
      document.title = baseTitle;
      setMeta('meta[name="description"]', ar.heroSubtitle);
      setMeta('meta[property="og:title"]', baseTitle);
      setMeta('meta[property="og:description"]', ar.heroSubtitle);
      setMeta('meta[property="og:image"]', `${window.location.origin}${import.meta.env.BASE_URL}assets/aistudio/logo_28bb74ab.jfif`);
      setMeta('meta[name="twitter:title"]', baseTitle);
      setMeta('meta[name="twitter:description"]', ar.heroSubtitle);
      setMeta('meta[name="twitter:image"]', `${window.location.origin}${import.meta.env.BASE_URL}assets/aistudio/logo_28bb74ab.jfif`);
    }
  }, [activePost]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? '' : prev));
    }, 3200);
  }, []);

  // Load published posts and resolve deep link (?post=ID or /post/ID)
  useEffect(() => {
    let active = true;
    fetch('/api/posts')
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        const list: ProjectPost[] = Array.isArray(data.posts) ? data.posts : [];
        setPosts(list);
        const deepId = extractPostIdFromLocation();
        if (deepId) {
          const matched = list.find((p) => p.id === deepId);
          if (matched) setActivePost(matched);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onPopState = () => {
      const deepId = extractPostIdFromLocation();
      if (!deepId) {
        setActivePost(null);
      } else {
        const matched = posts.find((p) => p.id === deepId) || null;
        setActivePost(matched);
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [posts]);

  const openPostDetail = useCallback((post: ProjectPost) => {
    setActivePost(post);
    const nextUrl = `/gallery/post/${encodeURIComponent(post.id)}`;
    if (window.location.pathname !== nextUrl) {
      window.history.pushState({ postId: post.id }, '', nextUrl);
    }

    const updatedProfile = recordSmartInteraction(post, 1);
    setInterestProfile(updatedProfile);
    fetch(`/api/posts/${encodeURIComponent(post.id)}/view`, { method: 'POST' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.post) {
          setPosts((prev) => prev.map((p) => (p.id === post.id ? data.post : p)));
          setActivePost((prev) => (prev && prev.id === post.id ? data.post : prev));
        }
      })
      .catch(() => {});
  }, []);

  const closePostDetail = useCallback(() => {
    setActivePost(null);
    if (window.location.search || window.location.pathname.startsWith('/gallery/post/')) {
      window.history.pushState({}, '', '/gallery/');
    }
  }, []);

  const cities = useMemo(() => {
    const set = new Set<string>();
    for (const p of posts) {
      if (p.city) set.add(p.city.trim());
    }
    return Array.from(set);
  }, [posts]);

  const schools = useMemo(() => {
    const set = new Set<string>();
    for (const p of posts) {
      if (p.school) set.add(p.school.trim());
    }
    return Array.from(set);
  }, [posts]);

  const totalLikes = useMemo(() => posts.reduce((acc, p) => acc + p.likes, 0), [posts]);
  const smartAnalytics = useMemo(() => computeSmartAnalytics(posts), [posts]);

  const filteredPosts = useMemo(() => {
    const hasQuery = searchQuery.trim().length > 0;
    const scored = posts
      .filter((post) => {
        if (selectedCity !== 'ALL' && post.city.trim() !== selectedCity) return false;
        if (selectedType !== 'ALL' && (post.projectType || 'general') !== selectedType) return false;
        if (selectedSchool !== 'ALL' && (post.school || '').trim() !== selectedSchool) return false;
        return true;
      })
      .map((post) => ({
        post,
        searchScore: hasQuery ? computeSmartSearchScore(post, searchQuery) : 1,
      }))
      .filter((item) => item.searchScore > 0);

    if (hasQuery) {
      scored.sort((a, b) => b.searchScore - a.searchScore);
      return scored.map((item) => item.post);
    }

    const list = scored.map((item) => item.post);
    if (sortBy === 'popular') {
      return [...list].sort((a, b) => b.likes - a.likes);
    }
    if (sortBy === 'viewed') {
      return [...list].sort((a, b) => Number(b.views || 0) - Number(a.views || 0));
    }
    if (sortBy === 'newest') {
      return [...list].sort((a, b) =>
        (b.publicationDate || b.createdAt).localeCompare(a.publicationDate || a.createdAt)
      );
    }
    return [...list].sort(
      (a, b) => computeSmartScore(b, interestProfile) - computeSmartScore(a, interestProfile)
    );
  }, [posts, searchQuery, selectedCity, selectedType, selectedSchool, sortBy, interestProfile]);

  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    selectedCity !== 'ALL' ||
    selectedType !== 'ALL' ||
    selectedSchool !== 'ALL';

  const resetAllFilters = () => {
    setSearchQuery('');
    setSelectedCity('ALL');
    setSelectedType('ALL');
    setSelectedSchool('ALL');
  };

  const handleReact = async (postId: string, nextType: 'like' | 'dislike') => {
    const targetPost = posts.find((p) => p.id === postId);
    const current = reactions[postId] || null;
    let likeDelta = 0;
    let dislikeDelta = 0;
    let nextReaction: UserReaction = null;

    if (current === nextType) {
      nextReaction = null;
      if (nextType === 'like') likeDelta = -1;
      else dislikeDelta = -1;
    } else {
      nextReaction = nextType;
      if (nextType === 'like') {
        likeDelta = 1;
        if (current === 'dislike') dislikeDelta = -1;
      } else {
        dislikeDelta = 1;
        if (current === 'like') likeDelta = -1;
      }
    }

    const updatedReactions = { ...reactions, [postId]: nextReaction };
    setReactions(updatedReactions);
    try {
      localStorage.setItem(REACTIONS_STORAGE_KEY, JSON.stringify(updatedReactions));
    } catch {
      // ignore
    }

    if (targetPost) {
      const interestWeight = nextReaction === 'like' ? 3 : nextReaction === 'dislike' ? -1 : 0;
      if (interestWeight !== 0) {
        setInterestProfile(recordSmartInteraction(targetPost, interestWeight));
      }
    }

    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? {
              ...p,
              likes: Math.max(0, p.likes + likeDelta),
              dislikes: Math.max(0, p.dislikes + dislikeDelta),
            }
          : p
      )
    );
    setActivePost((prev) =>
      prev && prev.id === postId
        ? {
            ...prev,
            likes: Math.max(0, prev.likes + likeDelta),
            dislikes: Math.max(0, prev.dislikes + dislikeDelta),
          }
        : prev
    );

    try {
      const res = await fetch(`/api/posts/${encodeURIComponent(postId)}/react`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ likeDelta, dislikeDelta }),
      });
      const data = await res.json();
      if (res.ok && data.post) {
        setPosts((prev) => prev.map((p) => (p.id === postId ? data.post : p)));
        setActivePost((prev) => (prev && prev.id === postId ? data.post : prev));
      }
    } catch {
      // keep optimistic state
    }
  };

  const handleShare = async (post: ProjectPost) => {
    const shareUrl = post.postUrl || `${window.location.origin}/gallery/post/${encodeURIComponent(post.id)}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: post.title,
          text: post.summary,
          url: shareUrl,
        });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast(ar.copiedToast);
    } catch {
      showToast(shareUrl);
    }
  };

  const handlePrint = (post: ProjectPost) => {
    setPrintPost(post);
    document.body.style.overflow = '';
    setTimeout(() => {
      window.print();
    }, 260);
  };

  const handleDeletePost = async (postId: string) => {
    if (!ownerToken) {
      setAuthModalOpen(true);
      return;
    }
    const res = await fetch(`/api/posts/${encodeURIComponent(postId)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    if (res.ok) {
      setPosts((prev) => prev.filter((p) => p.id !== postId));
      closePostDetail();
      showToast('تم حذف المشروع من المعرض.');
    }
  };

  // Always ask for verification code whenever clicking Publish
  const handlePublishClick = () => {
    setMobileMenuOpen(false);
    setOwnerToken('');
    setAuthModalOpen(true);
  };

  const handleOwnerVerified = (token: string) => {
    setOwnerToken(token);
    setAuthModalOpen(false);
    setTimeout(() => {
      setStudioModalOpen(true);
    }, 120);
  };

  return (
    <>
      <div
        id="app-shell"
        className="min-h-screen flex flex-col bg-[#f6f3ec] text-[#1d1d1f] pb-[calc(4.25rem+env(safe-area-inset-bottom))] md:pb-0"
      >
        {/* Top Bar (Facebook-style compact 52px mobile / 56px desktop) */}
        <header className="sticky top-0 z-40 bg-[#0b1f3a] text-white border-b-2 border-[#c9a227]/45">
          <div className="max-w-[1160px] mx-auto h-[52px] md:h-14 px-3.5 sm:px-6 flex items-center justify-between gap-3 sm:gap-8">
            {/* Zone 1: Brand Logo + Title */}
            <a
              href="/gallery/"
              onClick={(e) => {
                e.preventDefault();
                resetAllFilters();
                closePostDetail();
              }}
              className="flex items-center gap-2.5 font-extrabold text-sm sm:text-lg text-white whitespace-nowrap shrink-0"
            >
              <img
                src={`${import.meta.env.BASE_URL}assets/aistudio/logo_28bb74ab.jfif`}
                alt={ar.brand}
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-full border-[1.5px] border-[#c9a227] bg-white object-contain p-0.5 shrink-0"
              />
              <span>{ar.brand}</span>
            </a>

            {/* Zone 2: Desktop Clean Single-Line Nav */}
            <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-white/85">
              <a
                href="#feed"
                onClick={(e) => {
                  e.preventDefault();
                  resetAllFilters();
                }}
                className="hover:text-[#c9a227] transition-colors whitespace-nowrap shrink-0"
              >
                {ar.navFeed}
              </a>
              <a
                href="#city-filter-bar"
                onClick={(e) => {
                  e.preventDefault();
                  document.getElementById('city-filter-bar')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="hover:text-[#c9a227] transition-colors whitespace-nowrap shrink-0"
              >
                {ar.navCategories}
              </a>
              <a
                href={WHATSAPP_REQUEST_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#c9a227] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <WhatsAppIcon className="w-4 h-4 text-[#4ade80]" />
                <span>{ar.requestPublishBtn}</span>
              </a>
            </nav>

            {/* Zone 3: Primary Owner Publish Action */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handlePublishClick}
                className="min-h-[38px] px-3 sm:px-4 py-1.5 rounded-xl bg-[#c9a227] hover:bg-[#d8b136] text-[#0b1f3a] font-extrabold text-xs sm:text-sm inline-flex items-center gap-1.5 transition-transform active:scale-95 whitespace-nowrap shrink-0"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>{ar.publishBtn}</span>
              </button>
            </div>
          </div>
        </header>

        {/* Compact Editorial Hero Band */}
        <section className="bg-gradient-to-br from-[#0b1f3a] to-[#132f55] text-white px-4 sm:px-6 py-5 sm:py-7 border-b border-[#c9a227]/25">
          <div className="max-w-[1160px] mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="max-w-2xl">
              <h1
                style={{ textWrap: 'balance' }}
                className="text-lg sm:text-2xl font-extrabold text-white leading-snug mb-1"
              >
                {ar.heroTitle}
              </h1>
              <p className="text-xs sm:text-sm text-white/80 leading-relaxed">{ar.heroSubtitle}</p>
            </div>

            <div className="flex items-center gap-6 text-xs sm:text-sm shrink-0 border-t md:border-t-0 pt-3 md:pt-0 border-white/15">
              <div>
                <div className="text-white/65 text-[11px]">{ar.totalProjects}</div>
                <div className="text-base sm:text-xl font-extrabold text-[#c9a227] tabular-nums">
                  {posts.length}
                </div>
              </div>
              <div className="h-7 w-px bg-white/15" />
              <div>
                <div className="text-white/65 text-[11px]">{ar.activeCities}</div>
                <div className="text-base sm:text-xl font-extrabold text-white tabular-nums">
                  {cities.length}
                </div>
              </div>
              <div className="h-7 w-px bg-white/15" />
              <div>
                <div className="text-white/65 text-[11px]">{ar.totalLikes}</div>
                <div className="text-base sm:text-xl font-extrabold text-white tabular-nums">
                  {totalLikes}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Main Content Workspace */}
        <main id="feed" className="flex-1 w-full max-w-[1160px] mx-auto sm:px-6 py-4 sm:py-6">
          <div className="flex flex-col lg:flex-row items-start gap-6">
            {/* Primary Facebook-style Browsable Feed Column */}
            <div className="w-full flex-1 min-w-0 space-y-3.5 sm:space-y-5">
              {/* Facebook-style Composer / Request to Publish Strip */}
              <div className="bg-white sm:rounded-2xl border-y sm:border border-[#0b1f3a]/10 p-3.5 sm:p-4 shadow-[0_1px_10px_rgba(11,31,58,0.03)] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={`${import.meta.env.BASE_URL}assets/aistudio/logo_28bb74ab.jfif`}
                    alt={ar.brand}
                    className="w-10 h-10 rounded-full border border-[#c9a227] object-contain bg-white p-0.5 shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-bold text-[#0b1f3a] truncate">
                      هل لديك مشروع طلابي وترغب بعرضه في {ar.shortBrand}؟
                    </div>
                    <div className="text-[11px] text-[#636369] truncate">
                      {ar.developerCredit}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href={WHATSAPP_REQUEST_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 sm:flex-initial min-h-[44px] px-4 py-2 rounded-xl bg-[#15803d] hover:bg-[#166534] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                  >
                    <WhatsAppIcon className="w-4 h-4 shrink-0" />
                    <span>{ar.requestPublishBtn}</span>
                  </a>
                  <button
                    type="button"
                    onClick={handlePublishClick}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-[#f6f3ec] hover:bg-[#ede7d9] text-[#0b1f3a] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    <PlusCircle className="w-4 h-4 text-[#a88212]" />
                    <span>{ar.publishBtn}</span>
                  </button>
                </div>
              </div>

              {/* Smart Search, Filters & Sorting */}
              <div
                id="city-filter-bar"
                className="bg-white sm:rounded-2xl border-y sm:border border-[#0b1f3a]/10 p-3.5 sm:p-4 shadow-[0_1px_10px_rgba(11,31,58,0.03)] space-y-3"
              >
                <div className="relative">
                  <Search className="w-4 h-4 text-[#636369] absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
                  <input
                    ref={searchInputRef}
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={ar.searchPlaceholder}
                    className="w-full ps-10 pe-4 py-3 rounded-xl border border-[#0b1f3a]/12 bg-[#faf8f3] text-xs sm:text-sm text-[#0b1f3a] placeholder:text-[#636369] focus:outline-none focus:ring-2 focus:ring-[#c9a227] focus:bg-white"
                  />
                </div>

                {/* Smart Suggestions when data exists */}
                {smartAnalytics.suggestedSearchTerms.length > 0 && (
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                    <span className="text-[11px] font-bold text-[#636369] shrink-0">
                      {ar.navSearch}:
                    </span>
                    {smartAnalytics.suggestedSearchTerms.map((term) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => setSearchQuery(term)}
                        className="px-2.5 py-1 rounded-lg bg-[#faf8f3] hover:bg-[#ede7d9] border border-[#0b1f3a]/10 text-[11px] font-semibold text-[#0b1f3a] whitespace-nowrap shrink-0"
                      >
                        {term}
                      </button>
                    ))}
                  </div>
                )}

                {/* Filter Dropdowns + Sort Bar */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <select
                    value={selectedType}
                    onChange={(e) => setSelectedType(e.target.value)}
                    aria-label={ar.projectTypeLabel}
                    className="min-h-[42px] px-2.5 py-2 rounded-xl border border-[#0b1f3a]/12 bg-[#faf8f3] text-xs font-semibold text-[#0b1f3a] focus:outline-none focus:ring-2 focus:ring-[#c9a227]"
                  >
                    <option value="ALL">{ar.allTypes}</option>
                    {PROJECT_TYPES.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </select>

                  <select
                    value={selectedCity}
                    onChange={(e) => setSelectedCity(e.target.value)}
                    aria-label={ar.fieldCity}
                    className="min-h-[42px] px-2.5 py-2 rounded-xl border border-[#0b1f3a]/12 bg-[#faf8f3] text-xs font-semibold text-[#0b1f3a] focus:outline-none focus:ring-2 focus:ring-[#c9a227]"
                  >
                    <option value="ALL">{ar.allCities}</option>
                    {cities.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>

                  <select
                    value={selectedSchool}
                    onChange={(e) => setSelectedSchool(e.target.value)}
                    aria-label={ar.schoolLabel}
                    className="min-h-[42px] px-2.5 py-2 rounded-xl border border-[#0b1f3a]/12 bg-[#faf8f3] text-xs font-semibold text-[#0b1f3a] focus:outline-none focus:ring-2 focus:ring-[#c9a227]"
                  >
                    <option value="ALL">{ar.allSchools}</option>
                    {schools.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>

                  <select
                    value={sortBy}
                    onChange={(e) =>
                      setSortBy(e.target.value as 'smart' | 'newest' | 'popular' | 'viewed')
                    }
                    aria-label="ترتيب المشاريع"
                    className="min-h-[42px] px-2.5 py-2 rounded-xl border border-[#0b1f3a]/15 bg-[#0b1f3a] text-white text-xs font-bold focus:outline-none focus:ring-2 focus:ring-[#c9a227]"
                  >
                    <option value="smart">{ar.sortSmart}</option>
                    <option value="newest">{ar.sortNewest}</option>
                    <option value="popular">{ar.sortPopular}</option>
                    <option value="viewed">{ar.sortViewed}</option>
                  </select>
                </div>

                {hasActiveFilters && (
                  <div className="flex items-center justify-between text-xs pt-1">
                    <span className="text-[#636369] tabular-nums">
                      {ar.resultsCount}: <strong className="text-[#0b1f3a]">{filteredPosts.length}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={resetAllFilters}
                      className="text-[#a88212] font-bold hover:underline"
                    >
                      {ar.resetFilters}
                    </button>
                  </div>
                )}
              </div>

              {/* Project Stream */}
              {loading ? (
                <div className="space-y-4">
                  {[1, 2].map((n) => (
                    <div
                      key={n}
                      className="bg-white sm:rounded-2xl border-y sm:border border-[#0b1f3a]/10 p-5 space-y-4 animate-pulse"
                    >
                      <div className="flex justify-between">
                        <div className="h-9 w-36 bg-[#f6f3ec] rounded-full" />
                        <div className="h-9 w-36 bg-[#f6f3ec] rounded-full" />
                      </div>
                      <div className="h-6 w-2/3 bg-[#f6f3ec] rounded-lg" />
                      <div className="h-52 w-full bg-[#f6f3ec] rounded-xl" />
                    </div>
                  ))}
                </div>
              ) : posts.length === 0 ? (
                <div className="bg-white sm:rounded-2xl border-y sm:border border-[#0b1f3a]/10 p-8 sm:p-10 text-center space-y-4">
                  <Sparkles className="w-7 h-7 text-[#c9a227] mx-auto" />
                  <h2 className="text-base font-bold text-[#0b1f3a]">{ar.emptyTitle}</h2>
                  <p className="text-xs sm:text-sm text-[#636369] max-w-md mx-auto leading-relaxed">
                    {ar.emptySubtitle}
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                    <a
                      href={WHATSAPP_REQUEST_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[44px] px-5 py-2 rounded-xl bg-[#15803d] hover:bg-[#166534] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2"
                    >
                      <WhatsAppIcon className="w-4 h-4" />
                      <span>{ar.requestPublishBtn}</span>
                    </a>
                    <button
                      type="button"
                      onClick={handlePublishClick}
                      className="min-h-[44px] px-5 py-2 rounded-xl bg-[#0b1f3a] hover:bg-[#132f55] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2"
                    >
                      <Lock className="w-4 h-4 text-[#c9a227]" />
                      <span>{ar.publishBtn}</span>
                    </button>
                  </div>
                </div>
              ) : filteredPosts.length === 0 ? (
                <div className="bg-white sm:rounded-2xl border-y sm:border border-[#0b1f3a]/10 p-10 text-center space-y-3">
                  <Sparkles className="w-7 h-7 text-[#c9a227] mx-auto" />
                  <h2 className="text-base font-bold text-[#0b1f3a]">{ar.emptyFilterTitle}</h2>
                  <p className="text-xs sm:text-sm text-[#636369]">{ar.emptyFilterSubtitle}</p>
                  <button
                    type="button"
                    onClick={resetAllFilters}
                    className="min-h-[42px] px-4 py-2 rounded-xl bg-[#0b1f3a] text-white text-xs font-bold"
                  >
                    {ar.resetFilters}
                  </button>
                </div>
              ) : (
                <div className="space-y-3.5 sm:space-y-5">
                  {filteredPosts.map((post, idx) => (
                    <ProjectCard
                      key={post.id}
                      post={post}
                      index={idx}
                      reaction={reactions[post.id] || null}
                      onReact={handleReact}
                      onShare={handleShare}
                      onOpenDetail={openPostDetail}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Desktop Sticky Archive, Smart Tracking & WhatsApp Request Rail */}
            <aside className="hidden lg:block w-[310px] shrink-0 sticky top-20 space-y-5">
              <div className="bg-white rounded-2xl border border-[#0b1f3a]/10 p-5 shadow-[0_2px_14px_rgba(11,31,58,0.04)] space-y-4">
                <div className="flex items-center gap-3">
                  <img
                    src={`${import.meta.env.BASE_URL}assets/aistudio/logo_28bb74ab.jfif`}
                    alt={ar.brand}
                    className="w-11 h-11 rounded-full border-2 border-[#c9a227] object-contain bg-white p-0.5 shrink-0"
                  />
                  <div>
                    <h2 className="text-sm font-extrabold text-[#0b1f3a]">{ar.archiveTitle}</h2>
                    <p className="text-xs text-[#636369]">{ar.brand}</p>
                  </div>
                </div>

                <div className="border-t border-[#0b1f3a]/8 pt-3 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[#636369]">{ar.totalProjects}</span>
                    <span className="font-bold text-[#0b1f3a] tabular-nums">{posts.length}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#636369]">{ar.activeCities}</span>
                    <span className="font-bold text-[#0b1f3a] tabular-nums">{cities.length}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#636369]">{ar.totalLikes}</span>
                    <span className="font-bold text-[#0b1f3a] tabular-nums">{totalLikes}</span>
                  </div>
                </div>

                {smartAnalytics.topTypes.length > 0 && (
                  <div className="border-t border-[#0b1f3a]/8 pt-3.5 space-y-2">
                    <div className="text-xs font-bold text-[#0b1f3a]">{ar.topTopicsTitle}</div>
                    <div className="space-y-1.5">
                      {smartAnalytics.topTypes.slice(0, 4).map((item) => (
                        <button
                          key={item.projectType}
                          type="button"
                          onClick={() =>
                            setSelectedType((prev) =>
                              prev === item.projectType ? 'ALL' : item.projectType
                            )
                          }
                          className={`w-full flex items-center justify-between text-xs py-1.5 px-2.5 rounded-lg transition-colors ${
                            selectedType === item.projectType
                              ? 'bg-[#0b1f3a] text-white'
                              : 'hover:bg-[#f6f3ec] text-[#0b1f3a]'
                          }`}
                        >
                          <span className="truncate font-medium">
                            {getProjectTypeLabel(item.projectType)}
                          </span>
                          <span className="tabular-nums opacity-75 shrink-0">
                            {item.likes} {ar.like}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {cities.length > 0 && (
                  <div className="border-t border-[#0b1f3a]/8 pt-3.5">
                    <div className="text-xs font-bold text-[#0b1f3a] mb-2">
                      {ar.citiesFilterTitle}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => setSelectedCity('ALL')}
                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                          selectedCity === 'ALL'
                            ? 'bg-[#0b1f3a] text-white'
                            : 'bg-[#f6f3ec] text-[#0b1f3a] hover:bg-[#ebe5d6]'
                        }`}
                      >
                        {ar.allCities}
                      </button>
                      {cities.map((c) => (
                        <button
                          key={`rail-${c}`}
                          type="button"
                          onClick={() => setSelectedCity(c)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                            selectedCity === c
                              ? 'bg-[#0b1f3a] text-white'
                              : 'bg-[#f6f3ec] text-[#0b1f3a] hover:bg-[#ebe5d6]'
                          }`}
                        >
                          {c}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Request & Publish Card */}
              <div className="bg-white rounded-2xl border border-[#0b1f3a]/10 p-5 shadow-[0_2px_14px_rgba(11,31,58,0.04)] space-y-3">
                <h2 className="text-sm font-extrabold text-[#0b1f3a]">{ar.ownerCardTitle}</h2>
                <p className="text-xs text-[#636369] leading-relaxed">{ar.ownerCardDesc}</p>
                <a
                  href={WHATSAPP_REQUEST_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full min-h-[42px] px-4 py-2 rounded-xl bg-[#15803d] hover:bg-[#166534] text-white text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <WhatsAppIcon className="w-4 h-4" />
                  <span>{ar.requestPublishBtn}</span>
                </a>
                <button
                  type="button"
                  onClick={handlePublishClick}
                  className="w-full min-h-[42px] px-4 py-2 rounded-xl bg-[#0b1f3a] hover:bg-[#132f55] text-white text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <Lock className="w-4 h-4 text-[#c9a227]" />
                  <span>{ar.ownerUnlockBtn}</span>
                </button>
                <div className="pt-2 border-t border-[#0b1f3a]/8 text-[11px] text-[#636369] text-center font-semibold">
                  {ar.developerCredit}
                </div>
              </div>
            </aside>
          </div>
        </main>

        {/* Quiet Footer */}
        <footer className="border-t border-[#0b1f3a]/8 py-5 px-4 text-center text-xs text-[#636369] space-y-1">
          <div className="font-semibold text-[#0b1f3a]">
            © {new Date().getFullYear()} {ar.brand} ({ar.shortBrand})
          </div>
          <div>{ar.developerCredit}</div>
        </footer>
      </div>

      {/* Facebook-style Mobile Bottom Navigation Bar (56px high, md:hidden) */}
      <nav
        aria-label="التنقل السريع"
        className="no-print md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#0b1f3a]/12 pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-4 h-[56px]">
          <button
            type="button"
            onClick={() => {
              resetAllFilters();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex flex-col items-center justify-center gap-0.5 text-[#0b1f3a] active:scale-95"
          >
            <Home className="w-5 h-5 text-[#a88212]" />
            <span className="text-[10.5px] font-bold">{ar.shortBrand}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              document.getElementById('city-filter-bar')?.scrollIntoView({ behavior: 'smooth' });
              setTimeout(() => searchInputRef.current?.focus(), 250);
            }}
            className="flex flex-col items-center justify-center gap-0.5 text-[#0b1f3a] active:scale-95"
          >
            <Search className="w-5 h-5" />
            <span className="text-[10.5px] font-semibold">{ar.navSearch}</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="flex flex-col items-center justify-center gap-0.5 text-[#0b1f3a] active:scale-95"
          >
            <Menu className="w-5 h-5" />
            <span className="text-[10.5px] font-semibold">{ar.navCategories}</span>
          </button>

          <a
            href={WHATSAPP_REQUEST_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-col items-center justify-center gap-0.5 text-[#15803d] active:scale-95"
          >
            <WhatsAppIcon className="w-5 h-5" />
            <span className="text-[10.5px] font-bold">{ar.navRequest}</span>
          </a>
        </div>
      </nav>

      {/* Facebook-style Mobile Menu Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => setMobileMenuOpen(false)}
            className="no-print fixed inset-0 z-50 bg-[#071528]/65 backdrop-blur-xs md:hidden overflow-hidden"
            role="dialog"
            aria-modal="true"
            aria-label={ar.menuTitle}
          >
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="fixed top-0 bottom-0 right-0 w-[84vw] max-w-[320px] bg-white shadow-2xl flex flex-col pb-[env(safe-area-inset-bottom)]"
            >
              <div className="bg-[#0b1f3a] text-white px-4 py-4 border-b-2 border-[#c9a227] flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <img
                    src={`${import.meta.env.BASE_URL}assets/aistudio/logo_28bb74ab.jfif`}
                    alt={ar.brand}
                    className="w-8 h-8 rounded-full border border-[#c9a227] bg-white p-0.5"
                  />
                  <span className="font-bold text-sm">{ar.brand}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label={ar.close}
                  className="w-9 h-9 rounded-lg bg-white/10 flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-5">
                {/* Actions */}
                <div className="space-y-2">
                  <a
                    href={WHATSAPP_REQUEST_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#15803d] text-white text-xs font-bold flex items-center justify-center gap-2"
                  >
                    <WhatsAppIcon className="w-4 h-4" />
                    <span>{ar.requestPublishBtn}</span>
                  </a>
                  <button
                    type="button"
                    onClick={handlePublishClick}
                    className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#0b1f3a] text-white text-xs font-bold flex items-center justify-center gap-2"
                  >
                    <Lock className="w-4 h-4 text-[#c9a227]" />
                    <span>{ar.publishBtn}</span>
                  </button>
                </div>

                {/* Project Types */}
                <div className="space-y-2 border-t border-[#0b1f3a]/10 pt-4">
                  <div className="text-xs font-bold text-[#0b1f3a] flex items-center gap-1.5">
                    <FolderKanban className="w-4 h-4 text-[#a88212]" />
                    <span>{ar.typesFilterTitle}</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedType('ALL');
                        setMobileMenuOpen(false);
                      }}
                      className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold ${
                        selectedType === 'ALL'
                          ? 'bg-[#0b1f3a] text-white'
                          : 'bg-[#f6f3ec] text-[#0b1f3a]'
                      }`}
                    >
                      {ar.allTypes}
                    </button>
                    {PROJECT_TYPES.map((item) => (
                      <button
                        key={item.value}
                        type="button"
                        onClick={() => {
                          setSelectedType(item.value);
                          setMobileMenuOpen(false);
                        }}
                        className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold ${
                          selectedType === item.value
                            ? 'bg-[#0b1f3a] text-white'
                            : 'bg-[#f6f3ec] text-[#0b1f3a]'
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Cities */}
                {cities.length > 0 && (
                  <div className="space-y-2 border-t border-[#0b1f3a]/10 pt-4">
                    <div className="text-xs font-bold text-[#0b1f3a] flex items-center gap-1.5">
                      <Compass className="w-4 h-4 text-[#a88212]" />
                      <span>{ar.citiesFilterTitle}</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedCity('ALL');
                          setMobileMenuOpen(false);
                        }}
                        className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold ${
                          selectedCity === 'ALL'
                            ? 'bg-[#0b1f3a] text-white'
                            : 'bg-[#f6f3ec] text-[#0b1f3a]'
                        }`}
                      >
                        {ar.allCities}
                      </button>
                      {cities.map((c) => (
                        <button
                          key={`mob-${c}`}
                          type="button"
                          onClick={() => {
                            setSelectedCity(c);
                            setMobileMenuOpen(false);
                          }}
                          className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold inline-flex items-center gap-1 ${
                            selectedCity === c
                              ? 'bg-[#0b1f3a] text-white'
                              : 'bg-[#f6f3ec] text-[#0b1f3a]'
                          }`}
                        >
                          <MapPin className="w-3 h-3 text-[#c9a227]" />
                          <span>{c}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="p-4 border-t border-[#0b1f3a]/10 text-center text-xs font-semibold text-[#636369]">
                {ar.developerCredit}
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Project Detail Pop-up Window */}
      <ProjectDetailModal
        post={activePost}
        allPosts={posts}
        reaction={activePost ? reactions[activePost.id] || null : null}
        isOwner={Boolean(ownerToken)}
        onClose={closePostDetail}
        onSelectPost={openPostDetail}
        onReact={handleReact}
        onShare={handleShare}
        onPrint={handlePrint}
        onDelete={handleDeletePost}
      />

      {/* Owner Verification Modal */}
      <OwnerAuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onVerified={handleOwnerVerified}
      />

      {/* Verified Owner Publish & Smart Tracking Studio */}
      <OwnerStudioModal
        open={studioModalOpen}
        ownerToken={ownerToken}
        posts={posts}
        onClose={() => {
          setStudioModalOpen(false);
          setOwnerToken('');
        }}
        onPublished={(newPost, msg) => {
          setPosts((prev) => [newPost, ...prev.filter((p) => p.id !== newPost.id)]);
          setStudioModalOpen(false);
          // Clear token so next publish request requires verification again
          setOwnerToken('');
          showToast(msg);
          setTimeout(() => {
            openPostDetail(newPost);
          }, 220);
        }}
        onPulledPosts={(synced) => {
          setPosts(synced);
        }}
      />

      {/* Print-Only Official Report View */}
      <PrintReportView post={printPost || activePost} />

      {/* Toast Notification */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.18 }}
            className="no-print fixed bottom-20 md:bottom-6 inset-x-4 sm:inset-x-auto sm:end-6 z-50 flex justify-center sm:justify-end pointer-events-none"
          >
            <div className="bg-[#0b1f3a] text-white px-4 py-2.5 rounded-xl shadow-lg border border-[#c9a227]/50 text-xs sm:text-sm font-semibold inline-flex items-center gap-2 pointer-events-auto">
              <CheckCircle2 className="w-4 h-4 text-[#c9a227] shrink-0" />
              <span>{toastMessage}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
