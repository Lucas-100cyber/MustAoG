import RoleWorkspace from "../../components/RoleWorkspace.jsx";

export default function SuperadminHome() {
  return (
    <RoleWorkspace
      eyebrow="System overview"
      title="Platform administration"
      description="Oversee membership, services, announcements, and workspace notes across the entire platform."
      portalLabel="ADMINISTRATION"
      basePath="/superadmin"
      metricLabels={["Users", "Services", "Announcements"]}
      privateSection="profile"
      privateTabLabel="System notes"
      privateEmptyText="No system notes saved yet."
    />
  );
}
