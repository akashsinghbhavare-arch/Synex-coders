/* ============================================================
   database.js — Firestore Service Layer
   ============================================================
   Contains all Firestore Read/Write operations.
   Wraps logic in Promises for clean async/await consumption.
   ============================================================ */

const FirestoreDB = (function () {

    const db = window.firebaseDB;

    /**
     * Users Collection Operations
     */
    async function addUser(userData) {
        try {
            const docRef = db.collection('users').doc(userData.id);
            await docRef.set({
                ...userData,
                createdAt: firebase.firestore.FieldValue.serverTimestamp()
            });
            return true;
        } catch (error) {
            console.error('Error adding user:', error);
            throw error;
        }
    }

    async function getUserById(userId) {
        try {
            const doc = await db.collection('users').doc(userId).get();
            return doc.exists ? { id: doc.id, ...doc.data() } : null;
        } catch (error) {
            console.error('Error getting user:', error);
            throw error;
        }
    }

    async function getUserByEmail(email) {
        try {
            const snapshot = await db.collection('users').where('email', '==', email).get();
            if (snapshot.empty) return null;
            return { id: snapshot.docs[0].id, ...snapshot.docs[0].data() };
        } catch (error) {
            console.error('Error getting user by email:', error);
            throw error;
        }
    }

    async function updateUser(userId, updates) {
        try {
            await db.collection('users').doc(userId).update(updates);
            return true;
        } catch (error) {
            console.error('Error updating user:', error);
            throw error;
        }
    }

    /**
     * Issues Collection Operations
     */
    async function addIssue(issueData) {
        try {
            const docRef = await db.collection('issues').add({
                ...issueData,
                createdAt: firebase.firestore.FieldValue.serverTimestamp(),
                status: issueData.status || 'pending',
                votes: 0,
                commentCount: 0
            });
            return docRef.id;
        } catch (error) {
            console.error('Error adding issue:', error);
            throw error;
        }
    }

    async function getIssues() {
        try {
            const snapshot = await db.collection('issues').orderBy('createdAt', 'desc').get();
            return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        } catch (error) {
            console.error('Error getting issues:', error);
            throw error;
        }
    }

    async function getIssueById(issueId) {
        try {
            const doc = await db.collection('issues').doc(issueId).get();
            return doc.exists ? { id: doc.id, ...doc.data() } : null;
        } catch (error) {
            console.error('Error getting issue by ID:', error);
            throw error;
        }
    }

    async function updateIssueStatus(issueId, status) {
        try {
            await db.collection('issues').doc(issueId).update({ status });
            return true;
        } catch (error) {
            console.error('Error updating issue status:', error);
            throw error;
        }
    }

    /**
     * Issue Comments (Sub-collection under issues)
     */
    async function addIssueComment(issueId, commentData) {
        try {
            const docRef = await db.collection('issues').doc(issueId)
                .collection('comments').add({
                    ...commentData,
                    createdAt: firebase.firestore.FieldValue.serverTimestamp()
                });
            // Increment comment count on the issue document
            await db.collection('issues').doc(issueId).update({
                commentCount: firebase.firestore.FieldValue.increment(1)
            });
            return docRef.id;
        } catch (error) {
            console.error('Error adding issue comment:', error);
            throw error;
        }
    }

    async function getIssueComments(issueId) {
        try {
            const snapshot = await db.collection('issues').doc(issueId)
                .collection('comments').orderBy('createdAt', 'asc').get();
            return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        } catch (error) {
            console.error('Error getting issue comments:', error);
            throw error;
        }
    }

    /**
     * Discussions Collection Operations
     */
    async function addDiscussion(discussionData) {
        try {
            const docRef = await db.collection('discussions').add({
                ...discussionData,
                createdAt: firebase.firestore.FieldValue.serverTimestamp(),
                votes: 0,
                commentCount: 0
            });
            return docRef.id;
        } catch (error) {
            console.error('Error adding discussion:', error);
            throw error;
        }
    }

    async function getDiscussions() {
        try {
            const snapshot = await db.collection('discussions').orderBy('createdAt', 'desc').get();
            return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        } catch (error) {
            console.error('Error getting discussions:', error);
            throw error;
        }
    }

    async function getDiscussionById(discId) {
        try {
            const doc = await db.collection('discussions').doc(discId).get();
            return doc.exists ? { id: doc.id, ...doc.data() } : null;
        } catch (error) {
            console.error('Error getting discussion by ID:', error);
            throw error;
        }
    }

    /**
     * Discussion Comments (Sub-collection under discussions)
     */
    async function addComment(discussionId, commentData) {
        try {
            const docRef = await db.collection('discussions').doc(discussionId)
                .collection('comments').add({
                    ...commentData,
                    createdAt: firebase.firestore.FieldValue.serverTimestamp()
                });
            // Increment comment count on the discussion document
            await db.collection('discussions').doc(discussionId).update({
                commentCount: firebase.firestore.FieldValue.increment(1)
            });
            return docRef.id;
        } catch (error) {
            console.error('Error adding comment:', error);
            throw error;
        }
    }

    async function getComments(discussionId) {
        try {
            const snapshot = await db.collection('discussions').doc(discussionId)
                .collection('comments').orderBy('createdAt', 'asc').get();
            return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        } catch (error) {
            console.error('Error getting comments:', error);
            throw error;
        }
    }

    /**
     * Global Voting Logic (with toggle support)
     * Clicking the same vote direction again removes the vote.
     * Returns { newVotes, userVote } for immediate UI update.
     */
    async function submitVote(targetId, targetType, userId, value) {
        try {
            const voteId = `${userId}_${targetId}`;
            const voteRef = db.collection('votes').doc(voteId);
            const collectionName = targetType === 'issue' ? 'issues' : 'discussions';
            const targetRef = db.collection(collectionName).doc(targetId);

            const result = await db.runTransaction(async (transaction) => {
                const voteDoc = await transaction.get(voteRef);
                const targetDoc = await transaction.get(targetRef);

                if (!targetDoc.exists) throw new Error('Target does not exist!');

                let voteChange = 0;
                let newUserVote = value;

                if (voteDoc.exists) {
                    const prevValue = voteDoc.data().value;
                    if (prevValue === value) {
                        // Toggle off — clicking same direction removes the vote
                        voteChange = -prevValue;
                        newUserVote = 0;
                        transaction.delete(voteRef);
                    } else {
                        // Switch direction (e.g., up to down or down to up)
                        voteChange = value - prevValue;
                        transaction.set(voteRef, {
                            targetId, targetType, userId, value,
                            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
                        });
                    }
                } else {
                    // Brand new vote
                    voteChange = value;
                    transaction.set(voteRef, {
                        targetId, targetType, userId, value,
                        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
                    });
                }

                const currentVotes = targetDoc.data().votes || 0;
                const newVotes = Math.max(0, currentVotes + voteChange);
                transaction.update(targetRef, { votes: newVotes });
                return { newVotes: newVotes, userVote: newUserVote };
            });
            return result;
        } catch (error) {
            console.error('Error submitting vote:', error);
            throw error;
        }
    }

    /**
     * Get user's current vote on a specific target
     * Returns: 1 (upvoted), -1 (downvoted), or 0 (not voted)
     */
    async function getUserVote(targetId, userId) {
        try {
            const voteId = `${userId}_${targetId}`;
            const doc = await db.collection('votes').doc(voteId).get();
            return doc.exists ? doc.data().value : 0;
        } catch (error) {
            console.error('Error getting user vote:', error);
            return 0;
        }
    }

    /**
     * Real-time Listeners using onSnapshot()
     * Returns unsubscribe function.
     */
    function onIssuesSnapshot(callback) {
        return db.collection('issues').orderBy('createdAt', 'desc')
            .onSnapshot(function (snapshot) {
                var issues = snapshot.docs.map(function (doc) {
                    return Object.assign({ id: doc.id }, doc.data());
                });
                callback(issues);
            }, function (error) {
                console.error('Issues snapshot error:', error);
            });
    }

    function onDiscussionsSnapshot(callback) {
        return db.collection('discussions').orderBy('createdAt', 'desc')
            .onSnapshot(function (snapshot) {
                var discussions = snapshot.docs.map(function (doc) {
                    return Object.assign({ id: doc.id }, doc.data());
                });
                callback(discussions);
            }, function (error) {
                console.error('Discussions snapshot error:', error);
            });
    }

    /**
     * Notifications (collection may not exist yet — graceful fallback)
     */
    async function getNotifications(userId) {
        try {
            let userNotifs = [];
            // User-specific notifications
            if (userId) {
                try {
                    const snapshot = await db.collection('notifications')
                        .where('userId', '==', userId)
                        .orderBy('createdAt', 'desc')
                        .limit(20)
                        .get();
                    userNotifs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                } catch (e) {
                    console.warn('User notifications fetch skipped:', e.message);
                }
            }

            // Admin broadcast alerts (visible to ALL users)
            let adminAlerts = [];
            try {
                const alertSnap = await db.collection('user_alerts')
                    .orderBy('createdAt', 'desc')
                    .limit(10)
                    .get();
                adminAlerts = alertSnap.docs.map(doc => ({
                    id: doc.id,
                    ...doc.data(),
                    message: '📢 Admin Alert: ' + (doc.data().message || ''),
                    isAlert: true
                }));
            } catch (e) {
                console.warn('Admin alerts fetch skipped:', e.message);
            }

            // Merge and sort by createdAt descending
            const all = [...userNotifs, ...adminAlerts];
            all.sort((a, b) => {
                const ta = a.createdAt ? (a.createdAt.seconds || 0) : 0;
                const tb = b.createdAt ? (b.createdAt.seconds || 0) : 0;
                return tb - ta;
            });
            return all.slice(0, 20);
        } catch (error) {
            console.warn('Notifications fetch skipped:', error.message);
            return [];
        }
    }

    /**
     * Points System — Atomic increment/decrement
     */
    async function incrementUserPoints(userId, amount) {
        try {
            await db.collection('users').doc(userId).update({
                points: firebase.firestore.FieldValue.increment(amount)
            });
            // Read back to ensure floor at 0
            const doc = await db.collection('users').doc(userId).get();
            if (doc.exists && (doc.data().points || 0) < 0) {
                await db.collection('users').doc(userId).update({ points: 0 });
            }
            return true;
        } catch (error) {
            console.error('Error incrementing user points:', error);
            throw error;
        }
    }

    /**
     * Get all users (for leaderboard & admin)
     */
    async function getAllUsers() {
        try {
            const snapshot = await db.collection('users').get();
            return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        } catch (error) {
            console.error('Error getting all users:', error);
            throw error;
        }
    }

    /**
     * Rewards Collection
     */
    async function getRewards() {
        try {
            const snapshot = await db.collection('rewards').orderBy('requiredPoints', 'asc').get();
            return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        } catch (error) {
            console.warn('Error getting rewards:', error.message);
            return [];
        }
    }

    async function addRedemption(data) {
        try {
            const docRef = await db.collection('redemptions').add({
                ...data,
                redeemedAt: firebase.firestore.FieldValue.serverTimestamp()
            });
            return docRef.id;
        } catch (error) {
            console.error('Error adding redemption:', error);
            throw error;
        }
    }

    async function getRedemptionsByUser(userId) {
        try {
            const snapshot = await db.collection('redemptions')
                .where('userId', '==', userId)
                .orderBy('redeemedAt', 'desc')
                .get();
            return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        } catch (error) {
            console.warn('Error getting redemptions:', error.message);
            return [];
        }
    }

    /**
     * Seed default rewards (one-time)
     */
    async function seedDefaultRewards() {
        try {
            const snapshot = await db.collection('rewards').limit(1).get();
            if (!snapshot.empty) return;

            const defaultRewards = [
                { name: '🌱 Free Plant Sapling', requiredPoints: 50, description: 'Receive a free plant sapling for your garden or balcony.', icon: 'park', category: 'eco' },
                { name: '☕ Community Coffee Voucher', requiredPoints: 75, description: 'Free coffee at a local partner café. Support local business!', icon: 'coffee', category: 'voucher' },
                { name: '🛍️ Eco-Friendly Tote Bag', requiredPoints: 100, description: 'Reusable canvas tote bag with CivicAssembly branding.', icon: 'shopping_bag', category: 'eco' },
                { name: '📋 Priority Issue Badge', requiredPoints: 150, description: 'Your next reported issue gets priority review by admins.', icon: 'priority_high', category: 'benefit' },
                { name: '🎫 Event VIP Pass', requiredPoints: 200, description: 'VIP access to the next civic community event.', icon: 'confirmation_number', category: 'event' },
                { name: '♻️ Recycling Kit', requiredPoints: 250, description: 'Complete home recycling starter kit delivered to your door.', icon: 'recycling', category: 'eco' }
            ];

            for (const reward of defaultRewards) {
                await db.collection('rewards').add({
                    ...reward,
                    active: true,
                    createdAt: firebase.firestore.FieldValue.serverTimestamp()
                });
            }
            console.log('🎁 Default rewards seeded successfully');
        } catch (error) {
            console.warn('Rewards seeding skipped:', error.message);
        }
    }

    /**
     * Reward CRUD Operations
     */
    async function addReward(rewardData) {
        try {
            const docRef = await db.collection('rewards').add({
                ...rewardData,
                active: rewardData.active !== undefined ? rewardData.active : true,
                createdAt: firebase.firestore.FieldValue.serverTimestamp()
            });
            console.log('✅ Reward created:', docRef.id);
            return docRef.id;
        } catch (error) {
            console.error('Error adding reward:', error);
            throw error;
        }
    }

    async function updateReward(rewardId, updates) {
        try {
            await db.collection('rewards').doc(rewardId).update({
                ...updates,
                updatedAt: firebase.firestore.FieldValue.serverTimestamp()
            });
            console.log('✅ Reward updated:', rewardId);
            return true;
        } catch (error) {
            console.error('Error updating reward:', error);
            throw error;
        }
    }

    async function deleteReward(rewardId) {
        try {
            await db.collection('rewards').doc(rewardId).delete();
            console.log('✅ Reward deleted:', rewardId);
            return true;
        } catch (error) {
            console.error('Error deleting reward:', error);
            throw error;
        }
    }

    async function toggleRewardActive(rewardId, isActive) {
        try {
            await db.collection('rewards').doc(rewardId).update({
                active: isActive,
                updatedAt: firebase.firestore.FieldValue.serverTimestamp()
            });
            return true;
        } catch (error) {
            console.error('Error toggling reward:', error);
            throw error;
        }
    }

    /**
     * Funding Analytics — compute weekly/monthly/yearly totals from real DB data
     */
    async function getFundingAnalytics() {
        try {
            const now = new Date();
            const weekStart = new Date(now); weekStart.setDate(now.getDate() - 7); weekStart.setHours(0,0,0,0);
            const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
            const yearStart = new Date(now.getFullYear(), 0, 1);

            function tsDate(ts) {
                if (!ts) return null;
                if (ts.toDate) return ts.toDate();
                if (ts.seconds) return new Date(ts.seconds * 1000);
                if (typeof ts === 'number') return new Date(ts);
                return null;
            }

            let weekly = 0, monthly = 0, yearly = 0, total = 0;

            // Sanctions from issues
            const issuesSnap = await db.collection('issues').get();
            issuesSnap.docs.forEach(doc => {
                const data = doc.data();
                const amt = Number(data.sanctionAmount || 0);
                if (amt <= 0) return;
                total += amt;
                const d = tsDate(data.govtApprovedAt);
                if (!d) return;
                if (d >= yearStart) yearly += amt;
                if (d >= monthStart) monthly += amt;
                if (d >= weekStart) weekly += amt;
            });

            // Approved fund requests
            try {
                const fundSnap = await db.collection('fund_requests').where('status', '==', 'approved').get();
                fundSnap.docs.forEach(doc => {
                    const data = doc.data();
                    const amt = Number(data.amount || 0);
                    if (amt <= 0) return;
                    total += amt;
                    const d = tsDate(data.approvedAt || data.createdAt);
                    if (!d) return;
                    if (d >= yearStart) yearly += amt;
                    if (d >= monthStart) monthly += amt;
                    if (d >= weekStart) weekly += amt;
                });
            } catch(e) { /* fund_requests may not exist yet */ }

            return { weekly, monthly, yearly, total };
        } catch (error) {
            console.error('Error computing funding analytics:', error);
            return { weekly: 0, monthly: 0, yearly: 0, total: 0 };
        }
    }

    /**
     * Reward Analytics — count redemptions by time period
     */
    async function getRewardAnalytics() {
        try {
            const now = new Date();
            const weekStart = new Date(now); weekStart.setDate(now.getDate() - 7); weekStart.setHours(0,0,0,0);
            const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
            const yearStart = new Date(now.getFullYear(), 0, 1);

            function tsDate(ts) {
                if (!ts) return null;
                if (ts.toDate) return ts.toDate();
                if (ts.seconds) return new Date(ts.seconds * 1000);
                return null;
            }

            // Build 6-month rolling labels for chart
            const monthBuckets = {};
            const monthLabels = [];
            for (let i = 5; i >= 0; i--) {
                const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
                const key = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
                monthLabels.push(d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' }));
                monthBuckets[key] = 0;
            }

            let weekly = 0, monthly = 0, yearly = 0, total = 0;
            const snapshot = await db.collection('redemptions').get();
            snapshot.docs.forEach(doc => {
                total++;
                const d = tsDate(doc.data().redeemedAt);
                if (!d) return;
                if (d >= yearStart) yearly++;
                if (d >= monthStart) monthly++;
                if (d >= weekStart) weekly++;
                // Chart bucket
                const key = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
                if (monthBuckets.hasOwnProperty(key)) monthBuckets[key]++;
            });
            return {
                weekly, monthly, yearly, total,
                monthlyBreakdown: { labels: monthLabels, data: Object.values(monthBuckets) }
            };
        } catch (error) {
            console.error('Error computing reward analytics:', error);
            return { weekly: 0, monthly: 0, yearly: 0, total: 0, monthlyBreakdown: { labels: [], data: [] } };
        }
    }

    /**
     * Support/Repost — Increment support count (prevent duplicate per user)
     */
    async function supportIssue(issueId, userId) {
        try {
            const issueRef = db.collection('issues').doc(issueId);
            await issueRef.update({
                repostCount: firebase.firestore.FieldValue.increment(1),
                supporters: firebase.firestore.FieldValue.arrayUnion(userId)
            });
            console.log('👍 Issue supported:', issueId, 'by user:', userId);
            return true;
        } catch (error) {
            console.error('Error supporting issue:', error);
            throw error;
        }
    }

    async function hasUserSupported(issueId, userId) {
        try {
            const doc = await db.collection('issues').doc(issueId).get();
            if (!doc.exists) return false;
            const supporters = doc.data().supporters || [];
            return supporters.includes(userId);
        } catch (error) {
            console.error('Error checking support status:', error);
            return false;
        }
    }

    /**
     * Admin Notifications
     */
    async function addAdminNotification(notification) {
        try {
            await db.collection('admin_notifications').add({
                ...notification,
                read: false,
                createdAt: firebase.firestore.FieldValue.serverTimestamp()
            });
            console.log('🔔 Admin notification created:', notification.message);
            return true;
        } catch (error) {
            console.error('Error adding admin notification:', error);
            return false;
        }
    }

    async function getAdminNotifications(limit = 20) {
        try {
            const snapshot = await db.collection('admin_notifications')
                .orderBy('createdAt', 'desc')
                .limit(limit)
                .get();
            return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        } catch (error) {
            console.error('Error fetching admin notifications:', error);
            return [];
        }
    }

    async function markAdminNotificationRead(notifId) {
        try {
            await db.collection('admin_notifications').doc(notifId).update({ read: true });
            return true;
        } catch (error) {
            console.error('Error marking notification read:', error);
            return false;
        }
    }

    /**
     * Claim Reward for Resolved Issue
     */
    async function claimIssueReward(issueId, userId, pointsToAward) {
        try {
            // Mark issue reward as claimed
            await db.collection('issues').doc(issueId).update({
                rewardStatus: 'Claimed',
                rewardClaimedBy: userId,
                rewardClaimedAt: firebase.firestore.FieldValue.serverTimestamp()
            });
            // Award points to user
            await incrementUserPoints(userId, pointsToAward || 10);
            console.log('🏆 Reward claimed for issue:', issueId, 'by user:', userId, '+' + (pointsToAward || 10) + ' pts');

            // Fire admin notification
            await addAdminNotification({
                message: `User claimed reward for resolved issue (${issueId})`,
                type: 'reward_claimed',
                issueId: issueId,
                userId: userId
            });

            return true;
        } catch (error) {
            console.error('Error claiming reward:', error);
            throw error;
        }
    }

    return {
        addUser,
        getUserById,
        getUserByEmail,
        updateUser,
        addIssue,
        getIssues,
        getIssueById,
        updateIssueStatus,
        addIssueComment,
        getIssueComments,
        addDiscussion,
        getDiscussions,
        getDiscussionById,
        addComment,
        getComments,
        submitVote,
        getUserVote,
        onIssuesSnapshot,
        onDiscussionsSnapshot,
        getNotifications,
        incrementUserPoints,
        getAllUsers,
        getRewards,
        addRedemption,
        getRedemptionsByUser,
        seedDefaultRewards,
        supportIssue,
        hasUserSupported,
        addAdminNotification,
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

// Export as global for easy transition
window.FirestoreDB = FirestoreDB;
