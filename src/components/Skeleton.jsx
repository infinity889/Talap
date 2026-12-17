export default function Skeleton({ rows = 5 }) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8 bg-[#FFFFFF] border border-[#D9DDE3] rounded-[2px] p-5 space-y-4">
          <div className="h-5 w-64 bg-[#E4E7EC] rounded-[2px] animate-pulse" />
          <div className="h-3 w-96 max-w-full bg-[#EDF0F4] rounded-[2px] animate-pulse" />
          <div className="h-2 w-full bg-[#EDF0F4] rounded-[2px] animate-pulse" />
          <div className="pt-2 space-y-3">
            {Array.from({ length: rows }).map((_, index) => (
              <div
                key={index}
                className="flex items-center justify-between gap-4 py-2.5 border-t border-[#E6E9EE]"
              >
                <div className="h-4 w-16 bg-[#E4E7EC] rounded-[2px] animate-pulse" />
                <div className="h-4 flex-1 bg-[#EDF0F4] rounded-[2px] animate-pulse" />
                <div className="h-5 w-28 bg-[#E4E7EC] rounded-[2px] animate-pulse" />
              </div>
            ))}
          </div>
        </div>
        <div className="lg:col-span-4 bg-[#FFFFFF] border border-[#D9DDE3] rounded-[2px] p-5 space-y-4">
          <div className="h-5 w-40 bg-[#E4E7EC] rounded-[2px] animate-pulse" />
          <div className="space-y-3 pt-1">
            <div className="h-12 w-full bg-[#EDF0F4] rounded-[2px] animate-pulse" />
            <div className="h-12 w-full bg-[#EDF0F4] rounded-[2px] animate-pulse" />
            <div className="h-12 w-full bg-[#EDF0F4] rounded-[2px] animate-pulse" />
          </div>
        </div>
      </div>
    </div>
  );
}
