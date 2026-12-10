import { Suspense } from "react";
import { FurnitureStudio } from "@/components/FurnitureStudio";

function StudioLoadingFallback() {
  return (
    <div className="flex h-dvh w-screen items-center justify-center bg-[#D8D2C8] text-stone-700">
      <div className="flex flex-col items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-stone-900 text-xs font-semibold tracking-wider text-[#FAF8F4]">
          AF
        </div>
        <p className="font-serif text-lg font-medium tracking-wide text-stone-800">
          Loading 3D Furniture Studio…
        </p>
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<StudioLoadingFallback />}>
      <FurnitureStudio />
    </Suspense>
  );
}
