import RoleWorkspace from "../../components/RoleWorkspace.jsx";

export default function SecretaryHome() {
  return (
    <RoleWorkspace
      eyebrow="Secretary office workspace"
      title="Secretary home"
      description="Publish community updates, coordinate services, and keep official records up to date."
      portalLabel="SECRETARY OFFICE"
      basePath="/secretary"
      privateSection="profile"
      privateTabLabel="Secretary notes"
      privateEmptyText="No secretary notes saved yet."
    />
  );
}
