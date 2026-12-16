import { viewAsUser } from "@/app/actions";

// Opens the app exactly as this user sees it. The orange bar at the top leads back here.
export default function ViewAsButton({ id, name, label = "Log in as" }: { id: number; name: string; label?: string }) {
  return (
    <form action={viewAsUser}>
      <input type="hidden" name="id" value={id} />
      <button className="btn-quiet whitespace-nowrap text-xs" title={`Open the app as ${name}`}>{label}</button>
    </form>
  );
}
