import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

const loadTeams = () => getJson<Record<string, unknown[]>>('/api/teams');

export default function Teams() {
  return (
    <CapabilityCard
      title="Teams"
      description="Manage teams and members."
      load={loadTeams}
      responseKey="teams"
      emptyText="No teams found."
      renderItem={(team) => (
        <p>{String(team.name)} - {Array.isArray(team.members) ? team.members.join(', ') : ''}</p>
      )}
    />
  );
}
