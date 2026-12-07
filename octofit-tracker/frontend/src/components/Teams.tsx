import { CapabilityCard } from './CapabilityCard.js';
export default function Teams() {
  return (
    <CapabilityCard
      title="Teams"
      description="Manage teams and members."
      endpoint="/api/teams"
      responseKey="teams"
      emptyText="No teams found."
      renderItem={(team) => (
        <p>{String(team.name)} - {Array.isArray(team.members) ? team.members.join(', ') : ''}</p>
      )}
    />
  );
}
