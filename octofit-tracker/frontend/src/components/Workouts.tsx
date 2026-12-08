import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

const loadWorkoutSuggestions = () => (
  getJson<Record<string, unknown[]>>(`/api/workouts/suggestions/${encodeURIComponent('mona@example.com')}`)
);

export default function Workouts() {
  return (
    <CapabilityCard
      title="Workout suggestions"
      description="Recommend workouts from activity patterns."
      load={loadWorkoutSuggestions}
      responseKey="suggestions"
      emptyText="No workout suggestions found."
      renderItem={(suggestion) => (
        <p>{String(suggestion.title)} - {String(suggestion.reason)}</p>
      )}
    />
  );
}
