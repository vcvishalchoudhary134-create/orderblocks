import ViewingAs from "@/components/ViewingAs";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return <>{children}<ViewingAs /></>;
}
