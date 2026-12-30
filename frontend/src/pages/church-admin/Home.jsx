import RoleWorkspace from "../../components/RoleWorkspace.jsx";

export default function ChurchAdminHome() {
  return (
    <RoleWorkspace
      eyebrow="Church operations"
      title="Church home"
      description="Monitor membership, coordinate services, and review announcements across the fellowship."
      portalLabel="CHURCH ADMINISTRATOR"
      basePath="/church-admin"
      privateSection="profile"
      privateTabLabel="Admin notes"
      privateEmptyText="No administrative notes saved yet."
      leadershipPath="/church-admin/leadership"
    />
  );
}
