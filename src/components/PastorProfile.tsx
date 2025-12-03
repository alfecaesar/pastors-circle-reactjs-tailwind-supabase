import { User, Church, MapPin, Briefcase, Award } from 'lucide-react';

interface PastorProfileProps {
  profile: {
    full_name: string;
    email?: string | null;
    church_name: string | null;
    denomination: string | null;
    years_in_ministry: number;
    location: string | null;
    bio: string | null;
    photo_url: string | null;
    specializations: string[];
  };
}

export default function PastorProfile({ profile }: PastorProfileProps) {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden hover:shadow-md transition">
      <div className="p-6">
        <div className="flex items-start gap-4">
          {profile.photo_url ? (
            <img
              src={profile.photo_url}
              alt={profile.full_name}
              className="w-16 h-16 rounded-full object-cover border-2 border-slate-200"
            />
          ) : (
            <div className="w-16 h-16 rounded-full bg-slate-200 flex items-center justify-center">
              <User className="w-8 h-8 text-slate-500" />
            </div>
          )}

          <div className="flex-1 min-w-0">
            <h3 className="text-xl font-semibold text-slate-900 mb-1">
              {profile.full_name}
            </h3>

            <div className="space-y-1 text-sm text-slate-600">
              {profile.email && (
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium uppercase tracking-wide text-slate-400">
                    Email
                  </span>
                  <span className="text-xs text-slate-600 truncate">
                    {profile.email}
                  </span>
                </div>
              )}

              {profile.church_name && (
                <div className="flex items-center gap-2">
                  <Church className="w-4 h-4" />
                  <span>{profile.church_name}</span>
                </div>
              )}

              {profile.location && (
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4" />
                  <span>{profile.location}</span>
                </div>
              )}

              <div className="flex items-center gap-2">
                <Briefcase className="w-4 h-4" />
                <span>
                  {profile.years_in_ministry} year
                  {profile.years_in_ministry !== 1 ? 's' : ''} in ministry
                </span>
              </div>

              {profile.denomination && (
                <div className="flex items-center gap-2">
                  <Award className="w-4 h-4" />
                  <span>{profile.denomination}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {profile.bio && (
          <p className="mt-4 text-slate-700 text-sm leading-relaxed">
            {profile.bio}
          </p>
        )}

        {profile.specializations.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {profile.specializations.map((spec) => (
              <span
                key={spec}
                className="px-3 py-1 bg-slate-100 text-slate-700 text-xs font-medium rounded-full"
              >
                {spec}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
