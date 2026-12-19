import Image from "next/image";

// The Rides "R" from the mobile app.
export function BrandMark({ size = 40 }: { size?: number }) {
  return (
    <Image
      src="/brand/rides-logo.png"
      alt="Rides"
      width={size}
      height={size}
      unoptimized
      priority
    />
  );
}

// The logo with the name beside it, as on the mobile app's welcome screen.
export function Brand() {
  return (
    <div className="flex items-center gap-2.5">
      <BrandMark size={40} />
      <div>
        <p className="text-[23px] leading-none font-medium tracking-[-0.7px]">
          Rides
        </p>
        <p className="mt-1 text-[10px] tracking-[1.6px] text-muted-foreground">
          ADMIN
        </p>
      </div>
    </div>
  );
}
