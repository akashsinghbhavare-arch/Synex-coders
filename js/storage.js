/* ============================================================
   storage.js — Data Repository (Firebase Firestore Version)
   ============================================================
   Provides a high-level API for the application to interact
   with data. All methods are asynchronous.
   ============================================================ */

var Repository = (function () {

    const fdb = window.FirestoreDB;
    if (!fdb) {
        console.error('Repository: FirestoreDB is not loaded! Check db/database.js for syntax errors.');
    }
    /* ---------- Issues Repository ---------- */

    async function getIssues() {
        return await fdb.getIssues();
    }

    async function getIssueById(id) {
        return await fdb.getIssueById(id);
    }

    async function addIssue(issue) {
        return await fdb.addIssue(issue);
    }

    async function updateIssue(id, updates) {
        // Simple update logic for demo
        if (updates.status) {
            return await fdb.updateIssueStatus(id, updates.status);
        }
        return false;
    }

    async function deleteIssue(id) {
        console.warn('Delete not implemented in Firestore service layer yet.');
        return false;
    }

    /**
     * Normalize any status string from Admin/Govt panels into user-facing bucket.
     * Maps: pending | in-progress | resolved | rejected
     */
    function _normalizeStatus(status) {
        if (!status) return 'pending';
        const s = status.toLowerCase().trim();

        // Pending
        if (s === 'pending') return 'pending';

        // In Progress — includes all active/forwarded statuses
        if (s === 'in-progress' || s === 'in progress'
            || s === 'approved' || s === 'forwarded to government'
            || s === 'approved by government'
            || s === 'started' || s === 'not started') return 'in-progress';

        // Resolved
        if (s === 'resolved' || s === 'completed') return 'resolved';

        // Rejected
        if (s === 'rejected' || s === 'rejected by government') return 'rejected';

        console.warn('⚠️ Unknown status value encountered:', status);
        return 'pending';
    }

    async function getIssueStats() {
        const issues = await getIssues();
        const stats = {
            total: issues.length,
            byStatus: { pending: 0, 'in-progress': 0, resolved: 0, rejected: 0 },
            byCategory: { pothole: 0, garbage: 0, water: 0, electricity: 0, other: 0 }
        };

        console.log('📊 [getIssueStats] Computing stats for', issues.length, 'issues');

        issues.forEach(i => {
            // Normalize status from any module (Admin/Govt/User)
            const normalized = _normalizeStatus(i.status);
            if (stats.byStatus[normalized] !== undefined) {
                stats.byStatus[normalized]++;
            }
            // Also check workStatus — if work is completed, count as resolved
            if (i.workStatus === 'Completed' && normalized !== 'resolved') {
                stats.byStatus['resolved']++;
                stats.byStatus[normalized]--; // Remove from previous bucket
            }

            if (stats.byCategory[i.category] !== undefined) {
                stats.byCategory[i.category]++;
            }

            console.log(`  📋 Issue "${i.title}" — status: "${i.status}" → normalized: "${normalized}", workStatus: "${i.workStatus || 'N/A'}"`);
        });

        console.log('📊 [getIssueStats] Final counts:', JSON.stringify(stats.byStatus));
        return stats;
    }

    /* ---------- Issue Comments ---------- */

    async function getIssueComments(issueId) {
        return await fdb.getIssueComments(issueId);
    }

    async function addIssueComment(issueId, commentData) {
        return await fdb.addIssueComment(issueId, commentData);
    }

    /* ---------- User Repository ---------- */

    async function addUser(user) {
        return await fdb.addUser(user);
    }

    async function getUser(id) {
        return await fdb.getUserById(id);
    }

    async function getIssuesByUser(userId) {
        const all = await getIssues();
        return all.filter(i => i.userId === userId || i.reportedBy === userId);
    }

    async function updateUserProfile(userId, data) {
        return await fdb.updateUser(userId, data);
    }

    /* ---------- Discussions & Comments ---------- */

    async function getDiscussions() {
        return await fdb.getDiscussions();
    }

    async function getDiscussionById(id) {
        return await fdb.getDiscussionById(id);
    }

    async function addDiscussion(data) {
        return await fdb.addDiscussion(data);
    }

    async function getCommentsByDiscussionId(id) {
        return await fdb.getComments(id);
    }

    async function addComment(discussionId, commentData) {
        // Fix: ensure commentData is always an object, not a raw string
        if (typeof commentData === 'string') {
            var user = (typeof Auth !== 'undefined' && Auth.getCurrentUser) ? Auth.getCurrentUser() : null;
            commentData = {
                content: commentData,
                userId: user ? user.id : 'anonymous',
                userName: user ? user.name : 'Anonymous'
            };
        }
        return await fdb.addComment(discussionId, commentData);
    }

    /* ---------- Voting ---------- */

    async function castVote(targetId, targetType, userId, value) {
        return await fdb.submitVote(targetId, targetType, userId, value);
    }

    async function getUserVote(targetId, userId) {
        return await fdb.getUserVote(targetId, userId);
    }

    /* ---------- Notifications ---------- */

    async function getNotifications(userId) {
        var notifications = await fdb.getNotifications(userId);
        if (notifications.length === 0) {
            // Default welcome notification when none exist yet
            return [
                { id: 'welcome', message: 'Welcome to CivicAssembly!', isRead: false, createdAt: Date.now() }
            ];
        }
        return notifications;
    }

    /* ---------- Real-time Subscriptions ---------- */

    function subscribeIssues(callback) {
        return fdb.onIssuesSnapshot(callback);
    }

    function subscribeDiscussions(callback) {
        return fdb.onDiscussionsSnapshot(callback);
    }

    /* ---------- Password Change ---------- */

    async function changePassword(userId, oldPasswordHash, newPasswordHash) {
        var user = await fdb.getUserById(userId);
        if (!user) throw new Error('User not found');
        if (user.password !== oldPasswordHash) throw new Error('Current password is incorrect');
        await fdb.updateUser(userId, { password: newPasswordHash });
        return true;
    }

    /* ---------- Points & Rewards System ---------- */

    async function awardPoints(userId, amount, reason) {
        if (!userId || amount <= 0) return false;
        try {
            await fdb.incrementUserPoints(userId, Math.max(0, amount));
            console.log(`🏆 +${amount} points to ${userId} — ${reason}`);
            // Update in-memory Auth cache if it's the current user
            if (typeof Auth !== 'undefined' && Auth.getCurrentUser) {
                var cur = Auth.getCurrentUser();
                if (cur && cur.id === userId) {
                    cur.points = (cur.points || 0) + amount;
                }
            }
            return true;
        } catch (e) {
            console.warn('Points award failed:', e.message);
            return false;
        }
    }

    async function deductPoints(userId, amount) {
        if (!userId || amount <= 0) return false;
        try {
            await fdb.incrementUserPoints(userId, -amount);
            // Update in-memory Auth cache
            if (typeof Auth !== 'undefined' && Auth.getCurrentUser) {
                var cur = Auth.getCurrentUser();
                if (cur && cur.id === userId) {
                    cur.points = Math.max(0, (cur.points || 0) - amount);
                }
            }
            return true;
        } catch (e) {
            console.warn('Points deduct failed:', e.message);
            return false;
        }
    }

    async function getLeaderboard() {
        try {
            var users = await fdb.getAllUsers();
            // Filter out admin/service accounts, sort by points desc
            return users
                .filter(u => u.email && u.name)
                .sort((a, b) => (b.points || 0) - (a.points || 0));
        } catch (e) {
            console.warn('Leaderboard fetch failed:', e.message);
            return [];
        }
    }

    async function getRewards() {
        return await fdb.getRewards();
    }

    async function redeemReward(userId, reward) {
        if (!userId || !reward) throw new Error('Invalid redemption request');

        // Get fresh user points
        var user = await fdb.getUserById(userId);
        if (!user) throw new Error('User not found');

        var currentPoints = user.points || 0;
        if (currentPoints < reward.requiredPoints) {
            throw new Error('Insufficient points. You need ' + reward.requiredPoints + ' but have ' + currentPoints);
        }

        // Deduct points
        await fdb.incrementUserPoints(userId, -reward.requiredPoints);

        // Record redemption
        await fdb.addRedemption({
            userId: userId,
            rewardId: reward.id,
            rewardName: reward.name,
            pointsSpent: reward.requiredPoints,
            status: 'pending'
        });

        // Update in-memory Auth cache
        if (typeof Auth !== 'undefined' && Auth.getCurrentUser) {
            var cur = Auth.getCurrentUser();
            if (cur && cur.id === userId) {
                cur.points = Math.max(0, currentPoints - reward.requiredPoints);
            }
        }

        console.log(`🎁 User ${userId} redeemed "${reward.name}" for ${reward.requiredPoints} pts`);
        return true;
    }

    async function getUserRedemptions(userId) {
        return await fdb.getRedemptionsByUser(userId);
    }

    async function seedRewards() {
        await fdb.seedDefaultRewards();
    }

    /* ---------- Support / Repost ---------- */

    async function supportIssue(issueId, userId) {
        return await fdb.supportIssue(issueId, userId);
    }

    async function hasUserSupported(issueId, userId) {
        return await fdb.hasUserSupported(issueId, userId);
    }

    /* ---------- Admin Notifications ---------- */

    async function getAdminNotifications(limit) {
        return await fdb.getAdminNotifications(limit);
    }

    async function markAdminNotificationRead(notifId) {
        return await fdb.markAdminNotificationRead(notifId);
    }

    /* ---------- Reward Claims ---------- */

    async function claimIssueReward(issueId, userId, points) {
        return await fdb.claimIssueReward(issueId, userId, points);
    }

    /* ---------- Reward CRUD ---------- */

    async function addReward(data) {
        return await fdb.addReward(data);
    }

    async function updateReward(id, updates) {
        return await fdb.updateReward(id, updates);
    }

    async function deleteReward(id) {
        return await fdb.deleteReward(id);
    }

    async function toggleRewardActive(id, isActive) {
        return await fdb.toggleRewardActive(id, isActive);
    }

    /* ---------- Funding & Reward Analytics ---------- */

    async function getFundingAnalytics() {
        return await fdb.getFundingAnalytics();
    }

    async function getRewardAnalytics() {
        return await fdb.getRewardAnalytics();
    }

    /* ---------- Demo Data Seeding ---------- */

    async function seedDemoData() {
        const existing = await getIssues();
        if (existing.length > 0) return;

        console.log('Seeding initial demo data to Firestore...');
        const demoIssues = [
            { title: 'Pothole on Main St', category: 'pothole', location: '123 Main St', description: 'Large pothole near the intersection causing traffic hazards.', status: 'pending' },
            { title: 'Broken Street Light', category: 'electricity', location: 'Park Avenue', description: 'Light is flickering constantly and dims at night.', status: 'in-progress' },
            { title: 'Overflowing Garbage Bin', category: 'garbage', location: 'Market Square', description: 'The bin near the market has been overflowing for days.', status: 'pending' },
            { title: 'Water Leak on 5th Ave', category: 'water', location: '5th Avenue', description: 'Water pipe burst near the sidewalk creating puddles.', status: 'resolved' }
        ];

        for (const i of demoIssues) {
            await addIssue(i);
        }
    }

    return {
        getIssues,
        getIssueById,
        addIssue,
        updateIssue,
        deleteIssue,
        getIssueStats,
        getIssueComments,
        addIssueComment,
        addUser,
        getUser,
        getIssuesByUser,
        updateUserProfile,
        getDiscussions,
        getDiscussionById,
        addDiscussion,
        getCommentsByDiscussionId,
        addComment,
        castVote,
        getUserVote,
        getNotifications,
        subscribeIssues,
        subscribeDiscussions,
        changePassword,
        seedDemoData,
        awardPoints,
        deductPoints,
        getLeaderboard,
        getRewards,
        redeemReward,
        getUserRedemptions,
        seedRewards,
        supportIssue,
        hasUserSupported,
        getAdminNotifications,
        markAdminNotificationRead,
        claimIssueReward,
        addReward,
        updateReward,
        deleteReward,
        toggleRewardActive,
        getFundingAnalytics,
        getRewardAnalytics
    };

})();

// Legacy Alias for compatibility
var IssueStorage = Repository;
