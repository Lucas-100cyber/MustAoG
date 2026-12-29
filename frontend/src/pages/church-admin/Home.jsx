import RoleWorkspace from "../../components/RoleWorkspace.jsx";

export default function ChurchAdminHome() {
  return (
    <RoleWorkspace
      eyebrow="Church operations"
      title="Church overview"
      description="Monitor membership, coordinate services, and review announcements across the fellowship."
      portalLabel="CHURCH ADMINISTRATOR"
      basePath="/church-admin"
      metricLabels={["Members", "Services", "Announcements"]}
      privateSection="profile"
      privateTabLabel="Admin notes"
      privateEmptyText="No administrative notes saved yet."
    />
  );
}
