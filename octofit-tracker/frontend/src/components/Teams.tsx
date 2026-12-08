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
      renderItem={(team) => {
        const members = Array.isArray(team.members) ? team.members : [];
        const memberNames = Array.isArray(team.memberDetails)
          ? team.memberDetails.flatMap((member) => {
              if (typeof member !== 'object' || member === null || !('name' in member)) return [];
              return [String(member.name)];
            })
          : [];
        const memberSummary = memberNames.length > 0
          ? `Members: ${memberNames.join(', ')}`
          : members.length > 0 ? 'Member names unavailable' : 'No members';

        return <p>{String(team.name)} - {memberSummary}</p>;
      }}
    />
  );
}
