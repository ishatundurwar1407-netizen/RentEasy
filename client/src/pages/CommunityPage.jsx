import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  MessageSquare,
  Heart,
  Flag,
  Plus,
  Search,
  MapPin,
  GraduationCap,
  Send,
  Lightbulb,
  ThumbsUp,
  HelpCircle,
  Sparkles,
  ExternalLink,
  ShieldCheck,
  Award,
  Trash2,
  Pin,
  ChevronDown,
  ChevronUp,
  X,
} from 'lucide-react';
import communityService from '../services/communityService';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import Modal from '../components/common/Modal';
import Button from '../components/common/Button';
import EmptyState from '../components/common/EmptyState';
import showToast from '../components/common/Toast';

const CATEGORIES = [
  { id: 'all', label: 'All Posts', icon: Sparkles },
  { id: 'tips', label: 'Tips', icon: Lightbulb },
  { id: 'recommendations', label: 'Recommendations', icon: ThumbsUp },
  { id: 'questions', label: 'Questions', icon: HelpCircle },
];

const CATEGORY_STYLE = {
  tips: 'bg-blue-50 text-brand-blue dark:bg-blue-950/60 dark:text-blue-300 border-blue-200 dark:border-blue-900',
  recommendations:
    'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900',
  questions:
    'bg-orange-50 text-brand-orange dark:bg-orange-950/60 dark:text-orange-300 border-orange-200 dark:border-orange-900',
};

const DEFAULT_AREAS = [
  'Alandi',
  'Kelgaon Road',
  'Markal Road',
  'Alandi Bus Stand',
  'Indrayani Ghat',
  'Dighi / Charholi',
  'Moshi',
];

const DEFAULT_COLLEGES = [
  'MITAOE, Alandi',
  'MIT Academy of Engineering (MITAOE), Alandi',
  'Alandi Campus',
  'Pimpri / Chinchwad Colleges',
];

const formatRelativeTime = (dateStr) => {
  if (!dateStr) return '';
  const diffMs = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

const getListingThumb = (listing) => {
  const first = listing?.images?.[0];
  if (typeof first === 'string' && first) return first;
  if (first?.url) return first.url;
  return 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=300&q=80';
};

const CommunityPage = () => {
  const { user, isAuthenticated, isAdmin } = useAuth();
  const navigate = useNavigate();

  // Filters
  const [category, setCategory] = useState('all');
  const [area, setArea] = useState('all');
  const [college, setCollege] = useState('all');
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [sort, setSort] = useState('latest');
  const [recommendedOnly, setRecommendedOnly] = useState(false);

  // Feed data
  const [posts, setPosts] = useState([]);
  const [facets, setFacets] = useState({ areas: DEFAULT_AREAS, colleges: DEFAULT_COLLEGES });
  const [loading, setLoading] = useState(true);

  // Expanded comments & comment drafts
  const [expandedComments, setExpandedComments] = useState({});
  const [commentDrafts, setCommentDrafts] = useState({});
  const [commentBusyId, setCommentBusyId] = useState(null);

  // Create Post modal
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [listingsOptions, setListingsOptions] = useState([]);
  const [creating, setCreating] = useState(false);
  const [postForm, setPostForm] = useState({
    title: '',
    content: '',
    category: 'tips',
    area: 'Alandi',
    college: 'MITAOE, Alandi',
    tags: '',
    recommendedListing: '',
  });

  // Report modal
  const [reportTarget, setReportTarget] = useState(null);
  const [reportReason, setReportReason] = useState('');
  const [reporting, setReporting] = useState(false);

  // Debounce search
  useEffect(() => {
    const t = setTimeout(() => setSearchQuery(searchInput.trim()), 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const fetchPosts = useCallback(async () => {
    setLoading(true);
    try {
      const params = { sort, limit: 30 };
      if (category !== 'all') params.category = category;
      if (area !== 'all') params.area = area;
      if (college !== 'all') params.college = college;
      if (searchQuery) params.q = searchQuery;
      if (recommendedOnly) params.recommendedOnly = 'true';

      const data = await communityService.getPosts(params);
      setPosts(data?.posts || []);

      const mergedAreas = [...new Set([...DEFAULT_AREAS, ...(data?.facets?.areas || [])])];
      const mergedColleges = [...new Set([...DEFAULT_COLLEGES, ...(data?.facets?.colleges || [])])];
      setFacets({ areas: mergedAreas, colleges: mergedColleges });
    } catch (err) {
      showToast.error(err.message || 'Could not load community posts.');
    } finally {
      setLoading(false);
    }
  }, [category, area, college, searchQuery, sort, recommendedOnly]);

  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

  // Load listings when opening Create Post modal for "Recommend a provider" picker
  useEffect(() => {
    if (!isCreateOpen || listingsOptions.length > 0) return;
    api
      .get('/listings?limit=50&sort=rating_desc')
      .then((res) => {
        setListingsOptions(res?.data?.listings || []);
      })
      .catch(() => {});
  }, [isCreateOpen, listingsOptions.length]);

  const requireLogin = (actionText) => {
    if (!isAuthenticated) {
      showToast.error(`Please sign in to ${actionText}.`);
      navigate('/login');
      return false;
    }
    return true;
  };

  const handleOpenCreate = () => {
    if (!requireLogin('create a community post')) return;
    setPostForm((prev) => ({
      ...prev,
      college: user?.college || 'MITAOE, Alandi',
    }));
    setIsCreateOpen(true);
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    if (!postForm.title.trim() || !postForm.content.trim()) {
      showToast.error('Please enter both a title and post content.');
      return;
    }
    setCreating(true);
    try {
      const data = await communityService.createPost({
        title: postForm.title.trim(),
        content: postForm.content.trim(),
        category: postForm.category,
        area: postForm.area,
        college: postForm.college,
        tags: postForm.tags,
        recommendedListing: postForm.recommendedListing || null,
      });
      setPosts((prev) => [data.post, ...prev]);
      setIsCreateOpen(false);
      setPostForm({
        title: '',
        content: '',
        category: 'tips',
        area: 'Alandi',
        college: user?.college || 'MITAOE, Alandi',
        tags: '',
        recommendedListing: '',
      });
      showToast.success('Your post is live in the community!');
    } catch (err) {
      showToast.error(err.message || 'Could not publish post.');
    } finally {
      setCreating(false);
    }
  };

  const handleToggleLike = async (postId) => {
    if (!requireLogin('like posts')) return;
    try {
      const res = await communityService.toggleLike(postId);
      setPosts((prev) =>
        prev.map((p) =>
          p._id === postId
            ? { ...p, isLiked: res.isLiked, likeCount: res.likeCount }
            : p
        )
      );
    } catch (err) {
      showToast.error(err.message || 'Could not update like.');
    }
  };

  const handleAddComment = async (e, postId) => {
    e.preventDefault();
    if (!requireLogin('comment on posts')) return;
    const text = (commentDrafts[postId] || '').trim();
    if (text.length < 2) {
      showToast.error('Write a short comment first.');
      return;
    }
    setCommentBusyId(postId);
    try {
      const res = await communityService.addComment(postId, text);
      setPosts((prev) =>
        prev.map((p) =>
          p._id === postId
            ? { ...p, comments: res.comments, commentCount: res.commentCount }
            : p
        )
      );
      setCommentDrafts((prev) => ({ ...prev, [postId]: '' }));
      setExpandedComments((prev) => ({ ...prev, [postId]: true }));
      showToast.success('Comment posted!');
    } catch (err) {
      showToast.error(err.message || 'Could not add comment.');
    } finally {
      setCommentBusyId(null);
    }
  };

  const handleReportSubmit = async (e) => {
    e.preventDefault();
    if (!reportTarget) return;
    if (reportReason.trim().length < 5) {
      showToast.error('Please enter a brief reason (at least 5 characters).');
      return;
    }
    setReporting(true);
    try {
      const res = await communityService.reportPost(reportTarget._id, reportReason.trim());
      showToast.success('Post reported. Thank you for keeping the community safe.');
      if (res?.isHidden) {
        setPosts((prev) => prev.filter((p) => p._id !== reportTarget._id));
      }
      setReportTarget(null);
      setReportReason('');
    } catch (err) {
      showToast.error(err.message || 'Could not submit report.');
    } finally {
      setReporting(false);
    }
  };

  const handleDeletePost = async (postId) => {
    try {
      await communityService.deletePost(postId);
      setPosts((prev) => prev.filter((p) => p._id !== postId));
      showToast.success('Post deleted.');
    } catch (err) {
      showToast.error(err.message || 'Could not delete post.');
    }
  };

  const resetFilters = () => {
    setCategory('all');
    setArea('all');
    setCollege('all');
    setSearchInput('');
    setSearchQuery('');
    setSort('latest');
    setRecommendedOnly(false);
  };

  const currentUserId = user?.id || user?._id;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      {/* Hero Banner */}
      <div className="rounded-3xl bg-gradient-to-br from-brand-blue via-blue-700 to-indigo-800 text-white p-6 sm:p-10 shadow-soft flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-xs font-bold backdrop-blur-xs">
            <GraduationCap className="w-3.5 h-3.5 text-brand-orange" />
            <span>MITAOE Alandi Student Community</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight">
            Campus Tips, Reviews & Housing Q&amp;A
          </h1>
          <p className="text-sm text-blue-100 leading-relaxed">
            Share honest mess tips, ask seniors about Alandi neighborhoods, or tag a verified provider you recommend to fellow students.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
          <Button
            variant="accent"
            size="md"
            icon={Plus}
            onClick={handleOpenCreate}
          >
            {isAuthenticated ? 'New Post' : 'Sign In to Post'}
          </Button>
          <Link
            to="/ambassador"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold transition-colors"
          >
            <Award className="w-4 h-4 text-amber-300" />
            <span>Join Ambassadors</span>
          </Link>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 shadow-soft space-y-4">
        {/* Category Pills */}
        <div className="flex flex-wrap items-center gap-2">
          {CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition-all ${
                  active
                    ? 'bg-brand-blue text-white border-brand-blue shadow-xs'
                    : 'bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-brand-blue/40'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{cat.label}</span>
              </button>
            );
          })}

          <label className="ml-auto inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-xs font-bold text-emerald-700 dark:text-emerald-300 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={recommendedOnly}
              onChange={(e) => setRecommendedOnly(e.target.checked)}
              className="accent-emerald-600 rounded"
            />
            <span>Recommend a Provider only</span>
          </label>
        </div>

        {/* Search + Area + College + Sort */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
          <div className="relative lg:col-span-5">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search tips, mess reviews, tags..."
              className="w-full pl-10 pr-8 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-blue"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput('')}
                className="absolute right-3 top-3 text-slate-400 hover:text-slate-600"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="lg:col-span-3">
            <select
              value={area}
              onChange={(e) => setArea(e.target.value)}
              aria-label="Filter by area"
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-blue"
            >
              <option value="all">All Areas</option>
              {facets.areas.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              value={college}
              onChange={(e) => setCollege(e.target.value)}
              aria-label="Filter by college"
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-blue"
            >
              <option value="all">All Colleges</option>
              {facets.colleges.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              aria-label="Sort posts"
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-blue"
            >
              <option value="latest">Latest First</option>
              <option value="popular">Most Liked</option>
              <option value="most_commented">Most Discussed</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Content Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Feed Column */}
        <div className="lg:col-span-8 space-y-5">
          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-48 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 animate-pulse"
                />
              ))}
            </div>
          ) : posts.length === 0 ? (
            <EmptyState
              icon={MessageSquare}
              title="No community posts match your filters"
              description="Try clearing your filters or be the first to start a discussion for Alandi students."
              actionLabel={isAuthenticated ? 'Write First Post' : 'Reset Filters'}
              onAction={isAuthenticated ? handleOpenCreate : resetFilters}
            />
          ) : (
            posts.map((post) => {
              const isExpanded = Boolean(expandedComments[post._id]);
              const isOwner =
                currentUserId &&
                post.author &&
                (post.author._id === currentUserId || post.author.id === currentUserId);
              const canDelete = isOwner || isAdmin;
              const catKey = post.category || 'tips';

              return (
                <article
                  key={post._id}
                  className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-soft space-y-4"
                >
                  {/* Author & Meta Row */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-2xl bg-brand-blue text-white flex items-center justify-center font-bold text-sm overflow-hidden shrink-0">
                        {post.author?.avatar ? (
                          <img
                            src={post.author.avatar}
                            alt={post.author.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          (post.author?.name || 'S').charAt(0).toUpperCase()
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-sm font-bold text-slate-900 dark:text-white truncate">
                            {post.author?.name || 'MITAOE Student'}
                          </span>
                          {post.author?.isAmbassador && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-[10px] font-bold">
                              <Award className="w-3 h-3" />
                              Ambassador
                            </span>
                          )}
                          {post.isPinned && (
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/60 text-brand-blue text-[10px] font-bold">
                              <Pin className="w-3 h-3" />
                              Pinned
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5 flex-wrap">
                          <span>{formatRelativeTime(post.createdAt)}</span>
                          <span>&bull;</span>
                          <span className="inline-flex items-center gap-0.5">
                            <MapPin className="w-3 h-3 text-brand-orange" />
                            {post.area || 'Alandi'}
                          </span>
                          {post.college && (
                            <>
                              <span>&bull;</span>
                              <span className="truncate max-w-[180px]">{post.college}</span>
                            </>
                          )}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border shrink-0 ${
                        CATEGORY_STYLE[catKey] || CATEGORY_STYLE.tips
                      }`}
                    >
                      {catKey}
                    </span>
                  </div>

                  {/* Title & Body */}
                  <div className="space-y-2">
                    <h2 className="text-lg font-extrabold text-slate-900 dark:text-white leading-snug">
                      {post.title}
                    </h2>
                    <p className="text-sm text-slate-600 dark:text-slate-300 whitespace-pre-line leading-relaxed">
                      {post.content}
                    </p>
                  </div>

                  {/* Recommend a Provider Tag Linking to Listing */}
                  {post.recommendedListing && (
                    <Link
                      to={`/listings/${post.recommendedListing._id}`}
                      className="flex items-center gap-3 p-3 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 hover:border-emerald-400 transition-all group"
                    >
                      <img
                        src={getListingThumb(post.recommendedListing)}
                        alt={post.recommendedListing.title}
                        className="w-14 h-14 rounded-xl object-cover shrink-0 bg-slate-100"
                      />
                      <div className="flex-1 min-w-0">
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                          <ThumbsUp className="w-3 h-3" />
                          Recommend a Provider
                        </span>
                        <p className="text-sm font-bold text-slate-900 dark:text-white truncate group-hover:text-brand-blue transition-colors">
                          {post.recommendedListing.title}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-2">
                          <span className="capitalize">{post.recommendedListing.category}</span>
                          <span>&bull;</span>
                          <span>
                            ₹{Number(post.recommendedListing.price || 0).toLocaleString('en-IN')}/
                            {post.recommendedListing.priceUnit || 'mo'}
                          </span>
                          {post.recommendedListing.verificationStatus === 'verified' && (
                            <span className="inline-flex items-center gap-0.5 text-brand-blue font-semibold">
                              <ShieldCheck className="w-3 h-3" /> Verified
                            </span>
                          )}
                        </p>
                      </div>
                      <ExternalLink className="w-4 h-4 text-emerald-700 dark:text-emerald-300 shrink-0" />
                    </Link>
                  )}

                  {/* Tags */}
                  {post.tags?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {post.tags.map((tag) => (
                        <span
                          key={tag}
                          className="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[11px] font-semibold"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Action Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleToggleLike(post._id)}
                        aria-label={post.isLiked ? 'Unlike post' : 'Like post'}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                          post.isLiked
                            ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-rose-50 hover:text-rose-600'
                        }`}
                      >
                        <Heart className={`w-3.5 h-3.5 ${post.isLiked ? 'fill-current' : ''}`} />
                        <span>{post.likeCount || 0}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setExpandedComments((prev) => ({
                            ...prev,
                            [post._id]: !prev[post._id],
                          }))
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-blue-50 hover:text-brand-blue text-xs font-bold transition-colors"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>{post.commentCount ?? post.comments?.length ?? 0}</span>
                        {isExpanded ? (
                          <ChevronUp className="w-3 h-3" />
                        ) : (
                          <ChevronDown className="w-3 h-3" />
                        )}
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          if (!requireLogin('report a post')) return;
                          setReportTarget(post);
                          setReportReason('');
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold text-slate-500 hover:text-brand-red hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                      >
                        <Flag className="w-3.5 h-3.5" />
                        <span>Report</span>
                      </button>
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => handleDeletePost(post._id)}
                          aria-label="Delete post"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold text-slate-500 hover:text-brand-red hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Comments Drawer */}
                  {isExpanded && (
                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
                      {(post.comments || []).length === 0 ? (
                        <p className="text-xs text-slate-400">
                          No comments yet. Be the first to reply!
                        </p>
                      ) : (
                        <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                          {post.comments.map((c, idx) => (
                            <div
                              key={c._id || idx}
                              className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 space-y-1"
                            >
                              <div className="flex items-center justify-between gap-2 text-[11px]">
                                <span className="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1">
                                  {c.author?.name || 'Student'}
                                  {c.author?.isAmbassador && (
                                    <Award className="w-3 h-3 text-amber-500" />
                                  )}
                                </span>
                                <span className="text-slate-400">
                                  {formatRelativeTime(c.createdAt)}
                                </span>
                              </div>
                              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                                {c.text}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}

                      <form
                        onSubmit={(e) => handleAddComment(e, post._id)}
                        className="flex gap-2"
                      >
                        <input
                          type="text"
                          value={commentDrafts[post._id] || ''}
                          onChange={(e) =>
                            setCommentDrafts((prev) => ({
                              ...prev,
                              [post._id]: e.target.value,
                            }))
                          }
                          placeholder={
                            isAuthenticated
                              ? 'Add a helpful reply...'
                              : 'Sign in to add a comment...'
                          }
                          className="flex-1 px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue"
                        />
                        <Button
                          variant="primary"
                          size="sm"
                          type="submit"
                          icon={Send}
                          isLoading={commentBusyId === post._id}
                        >
                          Reply
                        </Button>
                      </form>
                    </div>
                  )}
                </article>
              );
            })
          )}
        </div>

        {/* Sidebar Guidelines & Shortcuts */}
        <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-24">
          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-soft space-y-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-brand-blue" />
              Community Guidelines
            </h3>
            <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              <li>&bull; Keep reviews honest and helpful for incoming MITAOE students.</li>
              <li>&bull; Use the <strong>Recommend a provider</strong> picker to link verified stays or messes.</li>
              <li>&bull; Never share personal phone numbers, OTPs, or payment details publicly.</li>
              <li>&bull; Flag spam or misleading promotions using the Report button.</li>
            </ul>
          </div>

          <div className="rounded-3xl bg-orange-50 dark:bg-orange-950/30 border border-orange-200 dark:border-orange-900/60 p-5 space-y-3">
            <div className="flex items-center gap-2 text-brand-orange">
              <Award className="w-5 h-5" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Become a Campus Ambassador
              </h3>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Help juniors settle in Alandi, earn referral rewards, and get the Ambassador badge on all your community posts.
            </p>
            <Link
              to="/ambassador"
              className="inline-flex items-center justify-center w-full py-2.5 rounded-xl bg-brand-orange hover:bg-brand-orangeHover text-white text-xs font-bold transition-colors"
            >
              Apply Now
            </Link>
          </div>
        </aside>
      </div>

      {/* Create Post Modal */}
      <Modal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="Create a Community Post"
        subtitle="Share a tip, ask a question, or recommend a provider near your campus"
        size="lg"
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Post Type
              </label>
              <select
                value={postForm.category}
                onChange={(e) => setPostForm((p) => ({ ...p, category: e.target.value }))}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-white"
              >
                <option value="tips">Tip</option>
                <option value="recommendations">Recommendation</option>
                <option value="questions">Question</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Area
              </label>
              <select
                value={postForm.area}
                onChange={(e) => setPostForm((p) => ({ ...p, area: e.target.value }))}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-white"
              >
                {DEFAULT_AREAS.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                College
              </label>
              <input
                type="text"
                value={postForm.college}
                onChange={(e) => setPostForm((p) => ({ ...p, college: e.target.value }))}
                placeholder="MITAOE, Alandi"
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Title *
            </label>
            <input
              type="text"
              required
              minLength={5}
              maxLength={160}
              value={postForm.title}
              onChange={(e) => setPostForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="e.g. Best veg mess near MITAOE Gate 2 under ₹3,000?"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Details *
            </label>
            <textarea
              required
              rows={4}
              minLength={15}
              value={postForm.content}
              onChange={(e) => setPostForm((p) => ({ ...p, content: e.target.value }))}
              placeholder="Share your experience, tips, pricing details, or question..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-blue"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Recommend a Provider (optional listing link)
              </label>
              <select
                value={postForm.recommendedListing}
                onChange={(e) =>
                  setPostForm((p) => ({ ...p, recommendedListing: e.target.value }))
                }
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
              >
                <option value="">None</option>
                {listingsOptions.map((l) => (
                  <option key={l._id} value={l._id}>
                    {l.title} ({l.category.toUpperCase()} · ₹{l.price})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Tags (comma separated)
              </label>
              <input
                type="text"
                value={postForm.tags}
                onChange={(e) => setPostForm((p) => ({ ...p, tags: e.target.value }))}
                placeholder="mess, wifi, budget-friendly"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" size="sm" type="button" onClick={() => setIsCreateOpen(false)}>
              Cancel
            </Button>
            <Button variant="accent" size="sm" type="submit" icon={Send} isLoading={creating}>
              Publish Post
            </Button>
          </div>
        </form>
      </Modal>

      {/* Report Post Modal */}
      <Modal
        isOpen={Boolean(reportTarget)}
        onClose={() => setReportTarget(null)}
        title="Report Community Post"
        subtitle={reportTarget?.title}
        size="sm"
      >
        <form onSubmit={handleReportSubmit} className="space-y-4">
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Let our moderation team know why this post violates community guidelines. Posts with repeated reports are automatically hidden for review.
          </p>
          <textarea
            rows={3}
            required
            minLength={5}
            value={reportReason}
            onChange={(e) => setReportReason(e.target.value)}
            placeholder="e.g. Spam promotion, abusive language, misleading pricing..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-red/30"
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" size="sm" type="button" onClick={() => setReportTarget(null)}>
              Cancel
            </Button>
            <Button variant="danger" size="sm" type="submit" icon={Flag} isLoading={reporting}>
              Submit Report
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default CommunityPage;
