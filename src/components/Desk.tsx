import Image from "next/image";
import LoopVideo from "./LoopVideo";

const FADE_BOTTOM = "linear-gradient(to bottom, black 75%, transparent)";

// A trader seen from behind, in front of three monitors that show the real product.
export default function Desk({ name }: { name: string }) {
  return (
    <div className="relative mx-auto max-w-[1100px] px-4 pt-10" aria-label={`A trader using ${name} on three monitors`}>
      {/* Light from the screens on the wall behind */}
      <div aria-hidden className="absolute inset-x-[8%] top-4 h-[55%] rounded-full bg-[#7fd6b0]/15 blur-3xl" />
      <div className="relative flex items-end justify-center gap-2 [perspective:1600px]">
        <Monitor className="hidden w-[25%] origin-right [transform:rotateY(22deg)] md:flex">
          <Image src="/shots/chart.png" alt="A chart with order-block zones" width={780} height={1640} sizes="(min-width: 1100px) 270px, 25vw" className="aspect-[4/5] w-full object-cover object-top" />
        </Monitor>
        <Monitor className="flex w-full md:w-[50%]">
          <LoopVideo src="/shots/dashboard.webm" poster="/shots/dashboard.png" start={5} label={`The ${name} dashboard in use`} />
        </Monitor>
        <Monitor className="hidden w-[25%] origin-left [transform:rotateY(-22deg)] md:flex">
          <Image src="/shots/board.png" alt="The strongest stocks with their charts" width={780} height={1640} sizes="(min-width: 1100px) 270px, 25vw" className="aspect-[4/5] w-full object-cover object-top" />
        </Monitor>
      </div>
      {/* Desk edge */}
      <div aria-hidden className="relative mx-auto -mt-px h-5 w-[104%] -translate-x-[2%] rounded-t-sm bg-linear-to-b from-[#3a332d] to-[#17130f] shadow-[0_30px_60px_-10px_black]" />
      <div aria-hidden className="mx-auto h-24 w-[104%] -translate-x-[2%] bg-linear-to-b from-[#0e0d0c] to-transparent" />
      <Image
        src="/shots/person.png"
        alt=""
        width={900}
        height={759}
        sizes="(min-width: 1100px) 440px, 52vw" loading="eager" fetchPriority="low"
        className="absolute bottom-0 left-1/2 w-[52%] max-w-[480px] -translate-x-1/2 md:w-[40%]"
        style={{ maskImage: FADE_BOTTOM, WebkitMaskImage: FADE_BOTTOM }}
      />
    </div>
  );
}

function Monitor({ className, children }: { className: string; children: React.ReactNode }) {
  return (
    <div className={`flex-col items-center ${className}`}>
      <div className="relative w-full overflow-hidden rounded-[5px] border-[5px] border-[#0b0d0e] bg-black shadow-[0_20px_50px_-10px_black,0_0_40px_-10px_rgba(127,214,176,0.35)] ring-1 ring-white/10">
        {children}
        <div aria-hidden className="absolute inset-0 bg-linear-to-br from-white/[0.07] via-transparent to-transparent" />
      </div>
      <div aria-hidden className="h-6 w-[7%] bg-linear-to-r from-[#141617] via-[#2a2e30] to-[#141617]" />
      <div aria-hidden className="h-2 w-[32%] rounded-[50%] bg-[#1b1e20]" />
    </div>
  );
}
