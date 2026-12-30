import RoleWorkspace from "../../components/RoleWorkspace.jsx";

export default function DepartmentDirectorHome() {
  return (
    <RoleWorkspace
      eyebrow="Department leadership"
      title="Department home"
      description="Lead teams, review approved projects, and coordinate department operations."
      portalLabel="PROJECT & DEPARTMENT DIRECTOR"
      basePath="/department-director"
      privateSection="profile"
      privateTabLabel="Team notes"
      privateEmptyText="No department notes saved yet."
    />
  );
}
