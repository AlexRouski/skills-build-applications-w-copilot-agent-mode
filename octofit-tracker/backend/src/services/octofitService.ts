import { Activity, Team, User, Workout } from '../models/index.js';

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(_input: unknown) {
  if (typeof _input !== 'object' || _input === null || Array.isArray(_input)) {
    throw Object.assign(new Error('Activity input must be an object'), { status: 400 });
  }

  const input = _input as Record<string, unknown>;
  const { userId, teamId, type, minutes } = input;
  const isObjectId = (value: unknown): value is string =>
    typeof value === 'string' && /^[a-f\d]{24}$/i.test(value);

  if (!isObjectId(userId) || !isObjectId(teamId)) {
    throw Object.assign(new Error('Valid userId and teamId are required'), { status: 400 });
  }
  if (typeof type !== 'string' || type.trim().length === 0) {
    throw Object.assign(new Error('Activity type is required'), { status: 400 });
  }
  if (typeof minutes !== 'number' || !Number.isFinite(minutes) || minutes <= 0) {
    throw Object.assign(new Error('Activity minutes must be a positive number'), { status: 400 });
  }

  const [user, team] = await Promise.all([
    User.findById(userId).select('_id'),
    Team.findById(teamId).select('_id'),
  ]);
  if (!user || !team) {
    throw Object.assign(new Error('Activity user or team was not found'), { status: 404 });
  }

  return Activity.create({
    user: user._id,
    team: team._id,
    type: type.trim(),
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  const teams = await Team.find().lean();
  const memberIds = teams.flatMap((team) => team.members);
  const users = memberIds.length > 0
    ? await User.find({ _id: { $in: memberIds } }).select('_id name').lean()
    : [];
  const usersById = new Map(users.map((user) => [user._id.toString(), user]));

  return teams.map((team) => ({
    ...team,
    memberDetails: team.members.flatMap((memberId) => {
      const user = usersById.get(memberId.toString());
      return user ? [{ id: user._id.toString(), name: user.name }] : [];
    }),
  }));
}

export async function createTeam(_input: unknown) {
  if (typeof _input !== 'object' || _input === null || Array.isArray(_input)) {
    throw Object.assign(new Error('Team input must be an object'), { status: 400 });
  }

  const input = _input as Record<string, unknown>;
  const { name, mascot, members = [] } = input;
  const isObjectId = (value: unknown): value is string =>
    typeof value === 'string' && /^[a-f\d]{24}$/i.test(value);

  if (typeof name !== 'string' || name.trim().length === 0) {
    throw Object.assign(new Error('Team name is required'), { status: 400 });
  }
  if (typeof mascot !== 'string' || mascot.trim().length === 0) {
    throw Object.assign(new Error('Team mascot is required'), { status: 400 });
  }
  if (!Array.isArray(members) || !members.every(isObjectId)) {
    throw Object.assign(new Error('Team members must be valid user IDs'), { status: 400 });
  }

  const memberIds = [...new Set(members)];
  if (memberIds.length > 0) {
    const existingMembers = await User.find({ _id: { $in: memberIds } }).select('_id');
    if (existingMembers.length !== memberIds.length) {
      throw Object.assign(new Error('One or more team members were not found'), { status: 404 });
    }
  }

  return Team.create({
    name: name.trim(),
    mascot: mascot.trim(),
    members: memberIds,
  });
}

export async function getLeaderboard() {
  const teams = await Activity.aggregate([
    { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
    {
      $lookup: {
        from: Team.collection.name,
        localField: '_id',
        foreignField: '_id',
        as: 'team',
      },
    },
    { $unwind: '$team' },
    { $sort: { totalPoints: -1, 'team.name': 1 } },
    { $project: { _id: 0, teamName: '$team.name', totalPoints: 1 } },
  ]);

  return teams.map((team, index) => ({ ...team, rank: index + 1 }));
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail }).select('_id fitnessGoal');
  if (!user) {
    throw Object.assign(new Error('User was not found'), { status: 404 });
  }

  const [recentActivity, workouts] = await Promise.all([
    Activity.findOne({ user: user._id }).sort({ occurredAt: -1 }).select('type'),
    Workout.find().lean(),
  ]);
  const goalFocus = user.fitnessGoal.trim().toLowerCase();
  const matchingGoalWorkouts = workouts.filter((workout) => workout.focus.toLowerCase() === goalFocus);

  if (matchingGoalWorkouts.length > 0) {
    const reason = recentActivity
      ? `Recommended for your ${goalFocus} goal and recent ${recentActivity.type} activity.`
      : `Recommended to support your ${goalFocus} goal.`;
    return matchingGoalWorkouts.map((workout) => ({ ...workout, reason }));
  }

  if (recentActivity) {
    const activityType = recentActivity.type.trim().toLowerCase();
    const activityFocus = ['run', 'cycle', 'walk'].includes(activityType) ? 'endurance' : activityType;
    const matchingActivityWorkouts = workouts.filter(
      (workout) => workout.focus.toLowerCase() === activityFocus,
    );
    return matchingActivityWorkouts.map((workout) => ({
      ...workout,
      reason: `Recommended based on your recent ${recentActivity.type} activity.`,
    }));
  }

  return [];
}

export { User };
