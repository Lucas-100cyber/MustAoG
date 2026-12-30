import RoleWorkspace from "../../components/RoleWorkspace.jsx";

export default function SuperadminHome() {
  return (
    <RoleWorkspace
      eyebrow="Platform administration"
      title="Administration home"
      description="Oversee membership, services, announcements, and workspace notes across the entire platform."
      portalLabel="ADMINISTRATION"
      basePath="/superadmin"
      privateSection="profile"
      privateTabLabel="System notes"
      privateEmptyText="No system notes saved yet."
    />
  );
}
