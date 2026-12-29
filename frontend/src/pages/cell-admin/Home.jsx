import RoleWorkspace from "../../components/RoleWorkspace.jsx";

export default function CellAdminHome() {
  return (
    <RoleWorkspace
      eyebrow="Cell overview"
      title="Cell management"
      description="Coordinate your cell members, schedule gatherings, and track follow-ups from one clear workspace."
      portalLabel="CELL ADMINISTRATOR"
      basePath="/cell-admin"
      metricLabels={["Members", "Gatherings", "Notices"]}
      privateSection="cell"
      privateTabLabel="Cell updates"
      privateEmptyText="No cell updates saved yet. Add attendance notes or follow-ups on the left."
    />
  );
}
