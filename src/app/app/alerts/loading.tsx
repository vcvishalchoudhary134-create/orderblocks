import { MenuPlaceholder } from "@/components/AppLoading";
import { AlertsLoading } from "@/components/AlertList";

export default function Loading() {
  return (
    <>
    <MenuPlaceholder />
    <div aria-busy="true" className="flex flex-col pb-20 md:pb-0 md:pl-[64px] lg:h-dvh lg:min-h-[600px]">
      <header className="flex min-h-12 shrink-0 items-center border-b border-white/10 px-4"><h1 className="font-display text-lg font-bold">Alerts</h1></header>
      <AlertsLoading />
    </div>
    </>
  );
}
