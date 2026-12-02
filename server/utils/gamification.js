export function updateStudyStreakAndHeatmap(user, studyMinutesAdded = 5) {
  const today = new Date().toISOString().slice(0, 10);
  const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  if (user.lastActiveDate !== today) {
    if (user.lastActiveDate === yesterday) {
      user.streakDays = (user.streakDays || 0) + 1;
    } else {
      user.streakDays = 1;
    }
    user.longestStreak = Math.max(user.longestStreak || 0, user.streakDays);
    user.todayMinutes = studyMinutesAdded;
    user.lastActiveDate = today;
  } else {
    user.todayMinutes = (user.todayMinutes || 0) + studyMinutesAdded;
  }

  const idx = user.activityHeatmap.findIndex((d) => d.date === today);
  if (idx >= 0) {
    user.activityHeatmap[idx].minutes += studyMinutesAdded;
    user.activityHeatmap[idx].lessonsCompleted += 1;
  } else {
    user.activityHeatmap.push({ date: today, minutes: studyMinutesAdded, lessonsCompleted: 1 });
    if (user.activityHeatmap.length > 90) {
      user.activityHeatmap = user.activityHeatmap.slice(-90);
    }
  }
}

export function awardBadgeIfMissing(user, badge) {
  const exists = user.badges.some((b) => b.id === badge.id);
  if (!exists) {
    user.badges.push({ ...badge, earnedAt: new Date() });
    return true;
  }
  return false;
}
