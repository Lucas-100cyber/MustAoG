import RoleWorkspace from "../../components/RoleWorkspace.jsx";

export default function DepartmentDirectorHome() {
  return (
    <RoleWorkspace
      eyebrow="Director overview"
      title="Department leadership"
      description="Lead teams, review approved projects, and coordinate department operations."
      portalLabel="PROJECT & DEPARTMENT DIRECTOR"
      basePath="/department-director"
      metricLabels={["Team members", "Active services", "Announcements"]}
      privateSection="profile"
      privateTabLabel="Team notes"
      privateEmptyText="No department notes saved yet."
    />
  );
}
