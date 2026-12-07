import { CapabilityCard } from './CapabilityCard.js';
export default function Leaderboard() {
  return (
    <CapabilityCard
      title="Leaderboard"
      description="Compare team point totals."
      endpoint="/api/leaderboard"
      responseKey="leaderboard"
      emptyText="No leaderboard scores yet."
      renderItem={(entry) => (
        <p>{String(entry.rank)}. {String(entry.teamName)} - {String(entry.totalPoints)} points</p>
      )}
    />
  );
}
