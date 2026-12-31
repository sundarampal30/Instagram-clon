
import React, { useEffect, useRef, useState } from "react";
import axios from "axios";
import { toast } from "sonner";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { QRCodeCanvas } from "qrcode.react";

import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Input } from "./ui/input";
import { Label } from "./ui/label";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog";

import useGetUserProfile from "@/hooks/useGetUserProfile";
import { setUserProfile } from "@/redux/authSlice";
import { MusicChip, MusicPicker } from "./MusicPlayer";

import {
  AtSign,
  BarChart3,
  Copy,
  Download,
  Heart,
  Lock,
  MessageCircle,
  Plus,
  Settings,
  Share2,
  Trash2,
  Grid3X3,
  Clapperboard,
  Bookmark,
  UserSquare2,
  MoreHorizontal,
} from "lucide-react";

const API = "http://localhost:3000/api/v1/user";

const EMPTY_EXTRAS = {
  banners: {
    threads: "",
    music: "",
    facebook: "",
    whatsapp: "",
  },
  highlights: [],
  reposts: [],
  dashboard: {
    category: "",
    goal: "",
  },
};

const TABS = [
  { id: "posts", label: "POSTS", icon: Grid3X3 },
  { id: "reels", label: "REELS", icon: Clapperboard },
  { id: "reposts", label: "REPOSTS", icon: Heart },
  { id: "tagged", label: "TAGGED", icon: UserSquare2 },
  { id: "saved", label: "SAVED", icon: Bookmark },
];

const isHttp = (url) => /^https?:\/\//i.test(url || "");

const loadExtras = (id) => {
  try {
    const saved = JSON.parse(
      localStorage.getItem(`ig_profile_${id}`)
    );

    return {
      ...EMPTY_EXTRAS,
      ...saved,
      banners: {
        ...EMPTY_EXTRAS.banners,
        ...saved?.banners,
      },
      dashboard: {
        ...EMPTY_EXTRAS.dashboard,
        ...saved?.dashboard,
      },
    };
  } catch {
    return EMPTY_EXTRAS;
  }
};

const Profile = () => {
  const { id: userId } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const qrRef = useRef(null);

  useGetUserProfile(userId);

  const { userProfile, user } = useSelector(
    (store) => store.auth
  );

  const feedPosts = useSelector(
    (store) => store.post?.posts || []
  );

  const [activeTab, setActiveTab] = useState("posts");
  const [busy, setBusy] = useState(false);
  const [extras, setExtras] = useState(EMPTY_EXTRAS);

  const [bannerOpen, setBannerOpen] = useState(false);
  const [bannerDraft, setBannerDraft] = useState(
    EMPTY_EXTRAS.banners
  );

  const [dashOpen, setDashOpen] = useState(false);
  const [dashDraft, setDashDraft] = useState(
    EMPTY_EXTRAS.dashboard
  );

  const [hlOpen, setHlOpen] = useState(false);
  const [hlTitle, setHlTitle] = useState("");
  const [hlSelected, setHlSelected] = useState([]);
  const [hlView, setHlView] = useState(null);

  const [repostOpen, setRepostOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);

  const profileId = userProfile?._id;

  useEffect(() => {
    if (profileId) {
      setExtras(loadExtras(profileId));
    }
  }, [profileId]);

  if (!userProfile || String(userProfile._id) !== String(userId)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 .md:ml-[250px]">
        <div className="text-center">
          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-gray-200 border-t-blue-600" />
          <p className="text-sm text-gray-500">
            Loading profile...
          </p>
        </div>
      </div>
    );
  }

  const isOwn = String(user?._id) === String(userProfile._id);

  const posts = userProfile.posts || [];
  const followers = userProfile.followers || [];
  const following = userProfile.following || [];
  const bookmarks = userProfile.bookmarks || [];

  const isFollowing = followers.some(
    (item) =>
      String(item?._id || item) === String(user?._id)
  );

  const isLocked =
    userProfile.isLocked && !isOwn && !isFollowing;

  const blockedByMe = userProfile.isBlockedByMe;

  const { banners, highlights, reposts, dashboard } = extras;

  const profileUrl =
    `${window.location.origin}/profile/${userProfile._id}`;

  const updateExtras = (patch) => {
    const next = {
      ...extras,
      ...patch,
    };

    setExtras(next);

    localStorage.setItem(
      `ig_profile_${profileId}`,
      JSON.stringify(next)
    );
  };

  const refreshProfile = async () => {
    try {
      const res = await axios.get(
        `${API}/${userId}/profile`,
        { withCredentials: true }
      );

      if (res.data.success) {
        dispatch(setUserProfile(res.data.user));
      }
    } catch {
      toast.error("Profile refresh nahi ho paya");
    }
  };

  // FOLLOW / UNFOLLOW

  const followHandler = async () => {
    if (!user) {
      toast.error("Please login first");
      return;
    }

    try {
      setBusy(true);

      const res = await axios.post(
        `${API}/followorunfollow/${userId}`,
        {},
        { withCredentials: true }
      );

      if (res.data.success) {
        toast.success(res.data.message);
        await refreshProfile();
      }
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Action failed"
      );
    } finally {
      setBusy(false);
    }
  };

  // BLOCK / UNBLOCK

  const blockHandler = async () => {
    try {
      setBusy(true);

      const res = await axios.post(
        `${API}/block/${userId}`,
        {},
        { withCredentials: true }
      );

      if (res.data.success) {
        toast.success(res.data.message);
        setMoreOpen(false);
        await refreshProfile();
      }
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Action failed"
      );
    } finally {
      setBusy(false);
    }
  };

  // SHARE PROFILE

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(profileUrl);
      toast.success("Profile link copied");
    } catch {
      toast.error("Copy nahi ho paya");
    }
  };

  const shareProfile = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${userProfile.username} profile`,
          text: `Check out @${userProfile.username}`,
          url: profileUrl,
        });
      } catch (error) {
        if (error.name !== "AbortError") {
          toast.error("Share nahi ho paya");
        }
      }
    } else {
      await copyLink();
    }
  };

  // DOWNLOAD QR

  const downloadQr = () => {
    const qr = qrRef.current;

    if (!qr) return;

    const canvas = document.createElement("canvas");
    const size = 400;
    const padding = 40;

    canvas.width = size + padding * 2;
    canvas.height = size + padding * 2 + 60;

    const ctx = canvas.getContext("2d");

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.drawImage(qr, padding, padding, size, size);

    ctx.fillStyle = "#000000";
    ctx.font = "bold 24px Arial";
    ctx.textAlign = "center";

    ctx.fillText(
      `@${userProfile.username}`,
      canvas.width / 2,
      size + padding + 45
    );

    const link = document.createElement("a");
    link.href = canvas.toDataURL("image/png");
    link.download = `${userProfile.username}-qr.png`;
    link.click();

    toast.success("QR downloaded");
  };

  // BANNERS

  const openBanners = () => {
    setBannerDraft({ ...banners });
    setBannerOpen(true);
  };

  const saveBanners = () => {
    const facebook = bannerDraft.facebook.trim();

    if (facebook && !isHttp(facebook)) {
      toast.error("Enter a valid Facebook URL");
      return;
    }

    updateExtras({
      banners: {
        ...bannerDraft,
        facebook,
      },
    });

    setBannerOpen(false);
    toast.success("Banners updated");
  };

  // DASHBOARD

  const openDashboard = () => {
    setDashDraft({ ...dashboard });
    setDashOpen(true);
  };

  const saveDashboard = () => {
    updateExtras({ dashboard: dashDraft });
    setDashOpen(false);
    toast.success("Dashboard saved");
  };

  // HIGHLIGHTS

  const toggleHlPost = (id) => {
    setHlSelected((prev) =>
      prev.includes(id)
        ? prev.filter((item) => item !== id)
        : [...prev, id]
    );
  };

  const createHighlight = () => {
    const images = posts
      .filter((p) => hlSelected.includes(p._id))
      .map((p) => p.image)
      .filter(Boolean);

    if (!hlTitle.trim() || images.length === 0) {
      toast.error("Select posts and enter a title");
      return;
    }

    updateExtras({
      highlights: [
        ...highlights,
        {
          id: String(Date.now()),
          title: hlTitle.trim(),
          images,
        },
      ],
    });

    setHlTitle("");
    setHlSelected([]);
    setHlOpen(false);
    toast.success("Highlight created");
  };

  const deleteHighlight = (id) => {
    updateExtras({
      highlights: highlights.filter((h) => h.id !== id),
    });

    setHlView(null);
    toast.success("Highlight deleted");
  };

  // REPOSTS

  const addRepost = (post) => {
    if (reposts.some((r) => r._id === post._id)) {
      toast.info("Already reposted");
      return;
    }

    updateExtras({
      reposts: [
        ...reposts,
        {
          _id: post._id,
          image: post.image,
        },
      ],
    });

    setRepostOpen(false);
    toast.success("Reposted");
  };

  const removeRepost = (id) => {
    updateExtras({
      reposts: reposts.filter((r) => r._id !== id),
    });

    toast.success("Repost removed");
  };

  // PROFILE DATA

  const totalLikes = posts.reduce(
    (sum, p) => sum + (p.likes?.length || 0),
    0
  );

  const totalComments = posts.reduce(
    (sum, p) => sum + (p.comments?.length || 0),
    0
  );

  const avgLikes = posts.length
    ? (totalLikes / posts.length).toFixed(1)
    : 0;

  const topPost = posts.reduce(
    (best, p) =>
      (p.likes?.length || 0) >
        (best?.likes?.length || -1)
        ? p
        : best,
    null
  );

  const taggedPosts = feedPosts.filter((p) =>
    p.caption?.toLowerCase().includes(
      `@${userProfile.username?.toLowerCase()}`
    )
  );

  const tabItems = {
    posts,
    reels: [],
    reposts,
    tagged: taggedPosts,
    saved: bookmarks,
  };

  const displayed = tabItems[activeTab] || [];

  const emptyText = {
    posts: "No posts yet",
    reels: "No reels available",
    reposts: "No reposts yet",
    tagged: "No tagged posts",
    saved: "No saved posts",
  };

  const hasBanners =
    banners.threads ||
    banners.music ||
    banners.facebook ||
    banners.whatsapp;

  const threadsHandle = (banners.threads || "")
    .replace(/^@/, "")
    .trim();

  const whatsappDigits = (banners.whatsapp || "")
    .replace(/\D/g, "");

  const chip =
    "rounded-full border border-gray-200 bg-white px-4 py-2 text-xs font-medium text-gray-700 transition hover:bg-gray-100";

  return (
    <main className="min-h-screen w-full bg-gray-50 .md:ml-[250px] md:w-[calc(100%-250px)]">

      <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-8">

        {/* PROFILE HEADER */}

        <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-8">

          <div className="grid grid-cols-1 gap-7 sm:grid-cols-[220px_1fr] lg:grid-cols-[260px_1fr]">

            {/* PROFILE IMAGE */}

            <div className="flex justify-center sm:items-start">
              <Avatar className="h-28 w-28 border-4 border-white shadow-md sm:h-36 sm:w-36">
                <AvatarImage
                  src={userProfile.profilePicture}
                  alt={userProfile.username}
                />

                <AvatarFallback className="bg-gray-100 text-3xl font-semibold">
                  {userProfile.username?.[0]?.toUpperCase() || "U"}
                </AvatarFallback>
              </Avatar>
            </div>

            {/* PROFILE DETAILS */}

            <div className="min-w-0 space-y-5">

              <div className="flex flex-wrap items-center justify-center gap-3 sm:justify-start">

                <h1 className="mr-2 text-2xl font-semibold text-gray-900">
                  {userProfile.username}
                </h1>

                {isOwn ? (
                  <>
                    <Link to="/account/edit">
                      <Button variant="secondary" size="sm">
                        Edit profile
                      </Button>
                    </Link>

                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={openDashboard}
                    >
                      <BarChart3 className="mr-1 h-4 w-4" />
                      Dashboard
                    </Button>

                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={openBanners}
                    >
                      Add banners
                    </Button>

                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => navigate("/settings")}
                    >
                      <Settings size={20} />
                    </Button>
                  </>
                ) : blockedByMe ? (
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={busy}
                    onClick={blockHandler}
                  >
                    Unblock
                  </Button>
                ) : (
                  <>
                    <Button
                      size="sm"
                      disabled={busy}
                      onClick={followHandler}
                      className={
                        isFollowing
                          ? "bg-gray-200 text-gray-900 hover:bg-gray-300"
                          : "bg-blue-600 text-white hover:bg-blue-700"
                      }
                    >
                      {isFollowing ? "Following" : "Follow"}
                    </Button>

                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => navigate("/chat")}
                    >
                      Message
                    </Button>
                  </>
                )}

                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => setShareOpen(true)}
                >
                  <Share2 className="mr-1 h-4 w-4" />
                  Share
                </Button>

                {!isOwn && (
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => setMoreOpen(!moreOpen)}
                  >
                    <MoreHorizontal />
                  </Button>
                )}

              </div>

              {/* MORE MENU */}

              {moreOpen && (
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="destructive"
                    disabled={busy}
                    onClick={blockHandler}
                  >
                    {blockedByMe ? "Unblock" : "Block"}
                  </Button>
                </div>
              )}

              {/* DESKTOP STATS */}

              <div className="hidden items-center gap-10 text-sm text-gray-800 sm:flex">
                <p><strong>{posts.length}</strong> posts</p>
                <p><strong>{followers.length}</strong> followers</p>
                <p><strong>{following.length}</strong> following</p>
              </div>

              {/* BIO */}

              <div className="space-y-2 text-center sm:text-left">

                <p className="font-semibold text-gray-900">
                  {userProfile.fullName || userProfile.username}
                </p>

                <p className="whitespace-pre-wrap text-sm text-gray-700">
                  {userProfile.bio || "Welcome to my profile"}
                </p>

                <Badge variant="secondary" className="rounded-full">
                  <AtSign className="mr-1 h-3 w-3" />
                  {userProfile.username}
                </Badge>

                {/* SOCIAL LINKS */}

                {hasBanners && (
                  <div className="flex flex-wrap justify-center gap-2 pt-2 sm:justify-start">

                    {threadsHandle && (
                      <a
                        className={chip}
                        href={`https://www.threads.net/@${encodeURIComponent(threadsHandle)}`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Threads
                      </a>
                    )}

                    {banners.music && (
                      <MusicChip track={banners.music} />
                    )}

                    {banners.facebook && (
                      <a
                        className={chip}
                        href={banners.facebook}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Facebook
                      </a>
                    )}

                    {whatsappDigits && (
                      <a
                        className={chip}
                        href={`https://wa.me/${whatsappDigits}`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        WhatsApp
                      </a>
                    )}

                  </div>
                )}

              </div>
            </div>
          </div>

          {/* MOBILE STATS */}

          <div className="mt-7 grid grid-cols-3 border-t pt-5 text-center text-sm sm:hidden">

            <div>
              <p className="font-bold text-gray-900">{posts.length}</p>
              <p className="text-gray-500">Posts</p>
            </div>

            <div>
              <p className="font-bold text-gray-900">{followers.length}</p>
              <p className="text-gray-500">Followers</p>
            </div>

            <div>
              <p className="font-bold text-gray-900">{following.length}</p>
              <p className="text-gray-500">Following</p>
            </div>

          </div>

        </section>

        {/* HIGHLIGHTS */}

        {!isLocked && (isOwn || highlights.length > 0) && (
          <section className="mt-7 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">

            <div className="flex gap-6 overflow-x-auto pb-2">

              {isOwn && (
                <button
                  className="flex shrink-0 flex-col items-center gap-2"
                  onClick={() => setHlOpen(true)}
                >
                  <div className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-dashed border-gray-300 bg-gray-50 transition hover:bg-gray-100">
                    <Plus size={30} />
                  </div>
                  <span className="text-xs font-medium">New</span>
                </button>
              )}

              {highlights.map((h) => (
                <button
                  key={h.id}
                  className="flex shrink-0 flex-col items-center gap-2"
                  onClick={() => setHlView(h)}
                >
                  <img
                    src={h.images?.[0]}
                    alt={h.title}
                    className="h-20 w-20 rounded-full border-2 border-gray-200 object-cover p-1"
                  />
                  <span className="max-w-20 truncate text-xs">
                    {h.title}
                  </span>
                </button>
              ))}

            </div>
          </section>
        )}

        {/* PRIVATE ACCOUNT */}

        <section className="mt-7 overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">

          {isLocked ? (
            <div className="flex flex-col items-center gap-3 py-24 text-center">

              <div className="rounded-full border-2 p-5">
                <Lock size={35} />
              </div>

              <h2 className="text-xl font-semibold">
                This account is private
              </h2>

              <p className="max-w-sm text-sm text-gray-500">
                Follow this account to see their photos and videos.
              </p>

              <Button
                disabled={busy}
                onClick={followHandler}
                className="mt-2 bg-blue-600 text-white hover:bg-blue-700"
              >
                Follow
              </Button>
            </div>
          ) : (
            <>
              {/* TABS */}

              <div className="flex items-center justify-around border-b border-gray-100">

                {TABS.filter(
                  (tab) => tab.id !== "saved" || isOwn
                ).map((tab) => {
                  const Icon = tab.icon;

                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`flex items-center justify-center gap-2 border-t-2 px-3 py-4 text-xs font-semibold tracking-wide transition sm:px-5 ${activeTab === tab.id
                          ? "border-gray-900 text-gray-900"
                          : "border-transparent text-gray-400 hover:text-gray-700"
                        }`}
                    >
                      <Icon size={17} />
                      <span className="hidden sm:inline">
                        {tab.label}
                      </span>
                    </button>
                  );
                })}

              </div>

              {/* REPOST BUTTON */}

              {activeTab === "reposts" && isOwn && (
                <div className="flex justify-center border-b py-4">
                  <Button
                    variant="secondary"
                    onClick={() => setRepostOpen(true)}
                  >
                    <Plus className="mr-2 h-4 w-4" />
                    Repost a post
                  </Button>
                </div>
              )}

              {/* POST GRID */}

              {displayed.length > 0 ? (
                <div className="grid grid-cols-3 gap-1 sm:gap-4 sm:p-4">

                  {displayed.map((post, index) => (
                    <div
                      key={post?._id || index}
                      className="group relative aspect-square cursor-pointer overflow-hidden rounded-sm bg-gray-100"
                    >
                      <img
                        src={post?.image}
                        alt="Post"
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      />

                      <div className="absolute inset-0 flex items-center justify-center gap-5 bg-black/50 text-white opacity-0 transition group-hover:opacity-100">

                        {activeTab === "reposts" && isOwn ? (
                          <button
                            onClick={() => removeRepost(post._id)}
                            className="flex items-center gap-1 text-sm"
                          >
                            <Trash2 size={20} />
                            Remove
                          </button>
                        ) : (
                          <>
                            <span className="flex items-center gap-2 font-semibold">
                              <Heart fill="white" size={20} />
                              {post?.likes?.length || 0}
                            </span>

                            <span className="flex items-center gap-2 font-semibold">
                              <MessageCircle fill="white" size={20} />
                              {post?.comments?.length || 0}
                            </span>
                          </>
                        )}

                      </div>
                    </div>
                  ))}

                </div>
              ) : (
                <div className="flex flex-col items-center py-20 text-center">

                  <div className="mb-4 rounded-full border-2 p-5">
                    {activeTab === "reels" ? (
                      <Clapperboard size={35} />
                    ) : (
                      <Grid3X3 size={35} />
                    )}
                  </div>

                  <h2 className="text-xl font-semibold text-gray-900">
                    {emptyText[activeTab]}
                  </h2>

                  <p className="mt-2 text-sm text-gray-500">
                    {activeTab === "posts"
                      ? "Share your first moment with everyone."
                      : "Nothing to show here yet."}
                  </p>

                  {isOwn && activeTab === "posts" && (
                    <Button
                      className="mt-5 bg-blue-600 text-white hover:bg-blue-700"
                      onClick={() => navigate("/create")}
                    >
                      Create your first post
                    </Button>
                  )}

                </div>
              )}

            </>
          )}
        </section>

      </div>

      {/* SHARE PROFILE DIALOG */}

      <Dialog open={shareOpen} onOpenChange={setShareOpen}>
        <DialogContent className="max-w-sm rounded-2xl">

          <DialogHeader>
            <DialogTitle className="text-center">
              Share profile
            </DialogTitle>
          </DialogHeader>

          <div className="flex flex-col items-center gap-3">

            <div className="rounded-xl bg-white p-3">
              <QRCodeCanvas
                ref={qrRef}
                value={profileUrl}
                size={512}
                level="M"
                bgColor="#ffffff"
                fgColor="#000000"
                style={{
                  width: 208,
                  height: 208,
                }}
              />
            </div>

            <p className="font-semibold">
              @{userProfile.username}
            </p>

            <p className="break-all text-center text-xs text-gray-500">
              {profileUrl}
            </p>

          </div>

          <div className="grid grid-cols-3 gap-2">

            <Button variant="secondary" onClick={shareProfile}>
              <Share2 className="mr-1 h-4 w-4" />
              Share
            </Button>

            <Button variant="secondary" onClick={copyLink}>
              <Copy className="mr-1 h-4 w-4" />
              Copy
            </Button>

            <Button variant="secondary" onClick={downloadQr}>
              <Download className="mr-1 h-4 w-4" />
              QR
            </Button>

          </div>
        </DialogContent>
      </Dialog>

      {/* BANNERS DIALOG */}

      <Dialog open={bannerOpen} onOpenChange={setBannerOpen}>
        <DialogContent className="rounded-2xl">

          <DialogHeader>
            <DialogTitle>Add social banners</DialogTitle>
          </DialogHeader>

          <div className="flex flex-col gap-4">

            <div>
              <Label>Threads username</Label>
              <Input
                value={bannerDraft.threads}
                placeholder="@username"
                onChange={(e) =>
                  setBannerDraft({
                    ...bannerDraft,
                    threads: e.target.value,
                  })
                }
              />
            </div>

            <div>
              <Label>Music</Label>
              <MusicPicker
                value={bannerDraft.music}
                onSelect={(track) =>
                  setBannerDraft({
                    ...bannerDraft,
                    music: track,
                  })
                }
              />
            </div>

            <div>
              <Label>Facebook URL</Label>
              <Input
                value={bannerDraft.facebook}
                placeholder="https://facebook.com/..."
                onChange={(e) =>
                  setBannerDraft({
                    ...bannerDraft,
                    facebook: e.target.value,
                  })
                }
              />
            </div>

            <div>
              <Label>WhatsApp number</Label>
              <Input
                value={bannerDraft.whatsapp}
                placeholder="919876543210"
                onChange={(e) =>
                  setBannerDraft({
                    ...bannerDraft,
                    whatsapp: e.target.value,
                  })
                }
              />
            </div>

            <Button onClick={saveBanners}>
              Save banners
            </Button>

          </div>
        </DialogContent>
      </Dialog>

      {/* DASHBOARD DIALOG */}

      <Dialog open={dashOpen} onOpenChange={setDashOpen}>
        <DialogContent className="rounded-2xl">

          <DialogHeader>
            <DialogTitle>Your dashboard</DialogTitle>
          </DialogHeader>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">

            {[
              ["Posts", posts.length],
              ["Followers", followers.length],
              ["Following", following.length],
              ["Total likes", totalLikes],
              ["Comments", totalComments],
              ["Average likes", avgLikes],
            ].map(([label, value]) => (
              <div
                key={label}
                className="rounded-xl border bg-gray-50 p-4 text-center"
              >
                <p className="text-xl font-bold">{value}</p>
                <p className="text-xs text-gray-500">{label}</p>
              </div>
            ))}

          </div>

          {topPost && (
            <div className="flex items-center gap-3 rounded-xl border p-3">

              <img
                src={topPost.image}
                alt="Top post"
                className="h-16 w-16 rounded-lg object-cover"
              />

              <div>
                <p className="font-semibold">Top post</p>
                <p className="text-sm text-gray-500">
                  {topPost.likes?.length || 0} likes
                </p>
              </div>
            </div>
          )}

          <div>
            <Label>Category</Label>
            <Input
              value={dashDraft.category}
              placeholder="Photographer, Creator..."
              onChange={(e) =>
                setDashDraft({
                  ...dashDraft,
                  category: e.target.value,
                })
              }
            />
          </div>

          <div>
            <Label>Goal</Label>
            <Input
              value={dashDraft.goal}
              placeholder="1000 followers"
              onChange={(e) =>
                setDashDraft({
                  ...dashDraft,
                  goal: e.target.value,
                })
              }
            />
          </div>

          <Button onClick={saveDashboard}>
            Save dashboard
          </Button>

        </DialogContent>
      </Dialog>

      {/* CREATE HIGHLIGHT */}

      <Dialog open={hlOpen} onOpenChange={setHlOpen}>
        <DialogContent className="rounded-2xl">

          <DialogHeader>
            <DialogTitle>New highlight</DialogTitle>
          </DialogHeader>

          <Input
            placeholder="Highlight name"
            value={hlTitle}
            onChange={(e) => setHlTitle(e.target.value)}
          />

          <p className="text-sm text-gray-500">
            Select your posts
          </p>

          <div className="grid max-h-64 grid-cols-3 gap-2 overflow-y-auto">

            {posts.map((post) => (
              <button
                key={post._id}
                type="button"
                onClick={() => toggleHlPost(post._id)}
                className={`relative aspect-square overflow-hidden rounded-lg ${hlSelected.includes(post._id)
                    ? "ring-4 ring-blue-500"
                    : ""
                  }`}
              >
                <img
                  src={post.image}
                  alt="Post"
                  className="h-full w-full object-cover"
                />

                {hlSelected.includes(post._id) && (
                  <span className="absolute right-2 top-2 rounded-full bg-blue-600 px-2 py-1 text-xs text-white">
                    Selected
                  </span>
                )}
              </button>
            ))}

          </div>

          <Button
            disabled={!hlTitle.trim() || hlSelected.length === 0}
            onClick={createHighlight}
          >
            Create highlight
          </Button>

        </DialogContent>
      </Dialog>

      {/* VIEW HIGHLIGHT */}

      <Dialog
        open={!!hlView}
        onOpenChange={(open) => !open && setHlView(null)}
      >
        <DialogContent className="rounded-2xl">

          <DialogHeader>
            <DialogTitle>{hlView?.title}</DialogTitle>
          </DialogHeader>

          <div className="grid max-h-80 grid-cols-2 gap-2 overflow-y-auto">

            {hlView?.images?.map((src, index) => (
              <img
                key={index}
                src={src}
                alt="Highlight"
                className="aspect-square w-full rounded-lg object-cover"
              />
            ))}

          </div>

          {isOwn && (
            <Button
              variant="destructive"
              onClick={() => deleteHighlight(hlView.id)}
            >
              <Trash2 className="mr-2 h-4 w-4" />
              Delete highlight
            </Button>
          )}

        </DialogContent>
      </Dialog>

      {/* REPOST PICKER */}

      <Dialog open={repostOpen} onOpenChange={setRepostOpen}>
        <DialogContent className="rounded-2xl">

          <DialogHeader>
            <DialogTitle>Repost a post</DialogTitle>
          </DialogHeader>

          <div className="grid max-h-72 grid-cols-3 gap-2 overflow-y-auto">

            {feedPosts.map((post) => (
              <button
                key={post._id}
                type="button"
                disabled={reposts.some(
                  (r) => r._id === post._id
                )}
                onClick={() => addRepost(post)}
                className="relative aspect-square overflow-hidden rounded-lg disabled:cursor-not-allowed"
              >
                <img
                  src={post.image}
                  alt="Post"
                  className="h-full w-full object-cover"
                />

                {reposts.some(
                  (r) => r._id === post._id
                ) && (
                    <span className="absolute inset-0 flex items-center justify-center bg-black/60 text-xs font-semibold text-white">
                      Reposted
                    </span>
                  )}
              </button>
            ))}

          </div>

        </DialogContent>
      </Dialog>

    </main>
  );
};

export default Profile;
