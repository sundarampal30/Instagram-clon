// Har item: id, label, desc, aur optional: toggles, selects, list, action, special, info
export const SETTINGS = [
    {
        title: "How you use Instagram",
        items: [
            { id: "saved", label: "Saved", desc: "Jo posts aapne save kiye hain wo profile ke SAVED tab mein hain.", action: "saved", actionLabel: "Open saved posts" },
            { id: "archive", label: "Archive", desc: "Archive ki hui stories aur posts sirf aapko dikhte hain.", toggles: [{ key: "auto_archive", label: "Stories ko archive mein save karo", def: true }] },
            { id: "activity", label: "Your activity", desc: "Apne likes, comments aur time spent ka record.", toggles: [{ key: "activity_log", label: "Activity history rakho", def: true }] },
            {
                id: "notifications", label: "Notifications", desc: "Kis cheez ka notification chahiye, wo chuno.",
                toggles: [
                    { key: "notificationsEnabled", label: "Like notifications", backend: true, def: true },
                    { key: "n_comments", label: "Comments", def: true },
                    { key: "n_followers", label: "New followers", def: true },
                    { key: "n_messages", label: "Messages", def: true },
                ],
            },
            { id: "time", label: "Time management", desc: "Screen time par control.", toggles: [{ key: "daily_reminder", label: "Daily time reminder" }, { key: "quiet_mode", label: "Quiet mode" }] },
            { id: "tablets", label: "Instagram from tablets", desc: "Tablet par app ka layout.", toggles: [{ key: "tablet_layout", label: "Tablet layout use karo" }] },
            { id: "tv", label: "Instagram TV", desc: "Lambi videos ka section.", toggles: [{ key: "tv_autoplay", label: "Autoplay videos", def: true }] },
        ],
    },
    {
        title: "Who can see your content",
        items: [
            { id: "privacy", label: "Profile privacy", desc: "Private account mein sirf aapke followers aapke posts dekh sakte hain.", toggles: [{ key: "isPrivate", label: "Private account", backend: true }] },
            { id: "close_friends", label: "Close friends", desc: "Un logon ki list jinke saath stories share hongi.", list: { key: "close_friends", placeholder: "Username daalo" } },
            { id: "crossposting", label: "Crossposting", desc: "Doosre apps par automatically share karo.", toggles: [{ key: "cross_facebook", label: "Facebook par share karo" }, { key: "cross_threads", label: "Threads par share karo" }] },
            { id: "blocked", label: "Block", desc: "Blocked log aapki profile nahi dekh sakte. Kisi ko block karne ke liye uski profile par Block dabao.", special: "blocked" },
            { id: "story", label: "Story", desc: "Story kaun dekh sakta hai.", selects: [{ key: "story_audience", label: "Audience", options: ["Everyone", "Followers", "Close friends"] }], toggles: [{ key: "story_resharing", label: "Story resharing allow karo", def: true }] },
            { id: "live", label: "Live", desc: "Live video settings.", selects: [{ key: "live_audience", label: "Live kaun dekh sakta hai", options: ["Everyone", "Followers", "Close friends"] }] },
            { id: "location", label: "Location", desc: "Posts mein location dikhani hai ya nahi.", toggles: [{ key: "show_location", label: "Posts par location dikhao" }] },
            { id: "friends_feed", label: "Activity in friends feed", desc: "Aapki likes aur comments dusron ke feed mein dikhein ya nahi.", toggles: [{ key: "friends_feed", label: "Activity dikhao", def: true }] },
        ],
    },
    {
        title: "How others can interact with you",
        items: [
            { id: "messages", label: "Messages and story replies", desc: "Aapko kaun message bhej sakta hai.", selects: [{ key: "msg_from", label: "Messages allow", options: ["Everyone", "Followers", "No one"] }, { key: "reply_from", label: "Story replies allow", options: ["Everyone", "Followers", "No one"] }] },
            { id: "tags", label: "Tags and mentions", desc: "Aapko tag ya mention kaun kar sakta hai.", selects: [{ key: "tags_from", label: "Tags allow", options: ["Everyone", "Followers", "No one"] }, { key: "mentions_from", label: "Mentions allow", options: ["Everyone", "Followers", "No one"] }] },
            { id: "comments", label: "Comments", desc: "Aapke posts par kaun comment kar sakta hai.", selects: [{ key: "comments_from", label: "Comments allow", options: ["Everyone", "Followers", "No one"] }], toggles: [{ key: "filter_offensive", label: "Offensive comments chhupao", def: true }] },
            { id: "sharing", label: "Sharing and reuse", desc: "Aapke content ko share ya remix karna.", toggles: [{ key: "allow_story_share", label: "Story share allow karo", def: true }, { key: "allow_remix", label: "Remix allow karo", def: true }] },
            { id: "avatar", label: "Avatar interactions", desc: "Avatar stickers aur reactions.", toggles: [{ key: "avatar_interactions", label: "Avatar interactions allow karo", def: true }] },
            { id: "restricted", label: "Restricted", desc: "Restricted account ke comments sirf unko dikhte hain.", list: { key: "restricted", placeholder: "Restrict karne ke liye username" } },
            { id: "limit", label: "Limit interactions", desc: "Kuch time ke liye comments aur messages kam karo.", toggles: [{ key: "limit_interactions", label: "Interactions limit karo" }] },
            {
                id: "hidden_words", label: "Hidden words", desc: "In shabdon wale comments aur messages chhup jayenge.",
                toggles: [{ key: "hide_offensive_words", label: "Offensive words chhupao", def: true }],
                list: { key: "hidden_words", placeholder: "Shabd ya phrase daalo" },
            },
            { id: "invite", label: "Follow and invite friends", desc: "Doston ko Instagram par bulao.", action: "invite", actionLabel: "Invite link copy karo" },
        ],
    },
    {
        title: "What you see",
        items: [
            { id: "favorites", label: "Favorites", desc: "Favorites ke posts feed mein pehle dikhte hain.", list: { key: "favorites", placeholder: "Username daalo" } },
            { id: "muted", label: "Muted", desc: "Muted accounts ke posts aur stories nahi dikhte.", list: { key: "muted", placeholder: "Mute karne ke liye username" } },
            { id: "content_prefs", label: "Content preferences", desc: "Kaisa content kam ya zyada dikhana hai.", toggles: [{ key: "sensitive_content", label: "Sensitive content kam karo", def: true }, { key: "suggested_posts", label: "Suggested posts dikhao", def: true }] },
            { id: "like_counts", label: "Like and share counts", desc: "Posts par like count dikhana ya chhupana.", toggles: [{ key: "hide_like_counts", label: "Like counts chhupao" }] },
        ],
    },
    {
        title: "Your app and media",
        items: [
            { id: "device_permissions", label: "Device permissions", desc: "Camera, microphone aur photos ki permission browser ki settings se badalti hai.", info: true },
            { id: "archiving", label: "Archiving and downloading", desc: "Photos aur videos save karne ki settings.", toggles: [{ key: "save_original", label: "Original photos save karo", def: true }, { key: "allow_downloads", label: "Downloads allow karo" }] },
            { id: "accessibility", label: "Accessibility", desc: "Dikhne ka tareeka.", toggles: [{ key: "darkMode", label: "Dark mode", special: "dark" }, { key: "reduce_motion", label: "Animations kam karo" }] },
            { id: "language", label: "Language and translations", desc: "App ki language (abhi sirf preference save hoti hai).", selects: [{ key: "language", label: "Language", options: ["English", "Hindi", "Hinglish"] }] },
            { id: "data_usage", label: "Data usage and media quality", desc: "Internet bachane ke liye quality kam karo.", selects: [{ key: "media_quality", label: "Upload quality", options: ["Standard", "High"] }], toggles: [{ key: "data_saver", label: "Data saver" }] },
            { id: "website_permissions", label: "App website permissions", desc: "Kaun si websites aapka Instagram data dekh sakti hain.", info: true },
        ],
    },
    {
        title: "Family Centre",
        items: [
            { id: "supervision", label: "Supervision for teen accounts", desc: "Parents apne teen ke account ko dekh sakte hain aur time limit laga sakte hain.", toggles: [{ key: "supervision", label: "Supervision on karo" }] },
        ],
    },
    {
        title: "Your insights and tools",
        items: [
            { id: "dashboard", label: "Your dashboard", desc: "Reach, followers aur engagement ki insights.", info: true },
            { id: "profile_type", label: "Profile type and tools", desc: "Professional account mein insights aur tools milte hain.", toggles: [{ key: "professional", label: "Professional account" }] },
        ],
    },
    {
        title: "Subscriptions",
        items: [
            { id: "verified", label: "Meta Verified", desc: "Verified badge ke liye subscription.", info: true },
        ],
    },
    {
        title: "Your orders and fundraisers",
        items: [
            { id: "orders", label: "Orders and fundraisers", desc: "Aapke orders aur fundraisers yahan dikhenge.", info: true },
            { id: "payments", label: "Orders and payment", desc: "Payment methods aur order history.", info: true },
        ],
    },
    {
        title: "More info and support",
        items: [
            { id: "help", label: "Help", desc: "Koi dikkat ho to support se baat karo.", info: true },
            { id: "privacy_centre", label: "Privacy Centre", desc: "Aapka data kaise use hota hai, wo yahan padho.", info: true },
            { id: "profile_status", label: "Profile status", desc: "Aapke account ki health: koi restriction nahi hai.", info: true },
            { id: "about", label: "About", desc: "MERN stack Instagram clone, version 1.0.", info: true },
        ],
    },
    {
        title: "Also from Meta",
        items: [
            { id: "meta_ai", label: "Meta AI", desc: "AI assistant (abhi available nahi).", info: true },
            { id: "threads", label: "Threads", desc: "Text-based conversations ke liye app.", info: true },
            { id: "edits", label: "Edits", desc: "Video editing app.", info: true },
            { id: "more_meta", label: "More from Meta", desc: "Meta ke baaki apps.", info: true },
        ],
    },
    {
        title: "Login",
        items: [
            { id: "password", label: "Change password", desc: "Apna password badlo.", special: "password" },
            { id: "add_profile", label: "Add profile", desc: "Dusra account banao ya usme login karo.", action: "add_profile", actionLabel: "Naya account banao" },
            { id: "logout", label: "Log out", desc: "Is device se logout karo.", action: "logout", actionLabel: "Log out" },
            { id: "delete", label: "Delete account", desc: "Account hamesha ke liye hat jayega.", special: "delete" },
        ],
    },
];