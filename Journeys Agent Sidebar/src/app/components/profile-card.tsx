import { User, Mail, Calendar, MapPin } from 'lucide-react';

interface ProfileCardProps {
  firstName: string;
  lastName: string;
  email?: string;
  avatar?: string;
  role?: string;
  department?: string;
  location?: string;
  joinedDate?: string;
}

export function ProfileCard({
  firstName,
  lastName,
  email,
  avatar,
  role,
  department,
  location,
  joinedDate,
}: ProfileCardProps) {
  return (
    <div className="relative ml-8">
      {/* Blueprint Label */}
      <div className="absolute right-full top-8 mr-2 flex items-center gap-2">
        <span className="text-xs text-gray-600 font-mono whitespace-nowrap">Component - Profile</span>
        <div className="w-2 h-px bg-gray-300"></div>
      </div>

      <div className="bg-white border border-gray-200 rounded-lg shadow-sm">
        {/* Header with Avatar */}
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center gap-4">
            {/* Avatar */}
            <div className="w-20 h-20 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
              {avatar ? (
                <img
                  src={avatar}
                  alt={`${firstName} ${lastName}`}
                  className="w-20 h-20 rounded-full object-cover"
                />
              ) : (
                <User className="w-10 h-10 text-blue-600" />
              )}
            </div>

            {/* Name and Role */}
            <div className="flex-1">
              <h3 className="text-2xl font-semibold text-gray-900">
                {firstName} {lastName}
              </h3>
              {role && <p className="text-sm text-gray-600 mt-1">{role}</p>}
            </div>
          </div>
        </div>

        {/* Profile Details */}
        <div className="p-6 space-y-3">
          {email && (
            <div className="flex items-center gap-3 text-sm">
              <Mail className="w-5 h-5 text-gray-400 flex-shrink-0" />
              <span className="text-gray-700">{email}</span>
            </div>
          )}

          {department && (
            <div className="flex items-center gap-3 text-sm">
              <User className="w-5 h-5 text-gray-400 flex-shrink-0" />
              <span className="text-gray-700">{department}</span>
            </div>
          )}

          {location && (
            <div className="flex items-center gap-3 text-sm">
              <MapPin className="w-5 h-5 text-gray-400 flex-shrink-0" />
              <span className="text-gray-700">{location}</span>
            </div>
          )}

          {joinedDate && (
            <div className="flex items-center gap-3 text-sm">
              <Calendar className="w-5 h-5 text-gray-400 flex-shrink-0" />
              <span className="text-gray-700">Joined {joinedDate}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
