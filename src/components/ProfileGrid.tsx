import type { ProfileCardData } from "@/lib/profiles";
import ProfileCard from "./ProfileCard";

export default function ProfileGrid({ profiles, empty }: { profiles: ProfileCardData[]; empty?: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(250px,1fr))] gap-4 pb-12">
      {profiles.length ? (
        profiles.map((p) => <ProfileCard key={p.id} p={p} />)
      ) : (
        <div className="col-span-full rounded-card bg-white p-10 text-center text-muted shadow-card">
          {empty ?? "No encontramos profesionales con esos filtros."}
        </div>
      )}
    </div>
  );
}
