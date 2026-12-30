import RoleWorkspace from "../../components/RoleWorkspace.jsx";

export default function CellAdminHome() {
  return (
    <RoleWorkspace
      eyebrow="Cell leadership workspace"
      title="Cell administrator home"
      description="Support cell leaders, review community activity, and coordinate church gatherings."
      portalLabel="CELL ADMINISTRATOR"
      basePath="/cell-admin"
      privateSection="profile"
      privateTabLabel="Admin notes"
      privateEmptyText="No cell administration notes saved yet."
    />
  );
}
