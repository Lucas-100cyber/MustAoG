import RoleWorkspace from "../../components/RoleWorkspace.jsx";

export default function ProgramCoordinatorHome() {
  return (
    <RoleWorkspace
      eyebrow="Project coordination"
      title="Program home"
      description="Plan programs, coordinate campus teams, and track delivery across services."
      portalLabel="PROJECT COORDINATOR"
      basePath="/program-coordinator"
      privateSection="profile"
      privateTabLabel="Program notes"
      privateEmptyText="No program notes saved yet."
    />
  );
}
