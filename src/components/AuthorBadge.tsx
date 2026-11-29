import React from 'react';
import { User, CheckCircle } from 'lucide-react';

interface AuthorBadgeProps {
  name: string;
  avatar?: string;
  role?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showRole?: boolean;
  showAuthorLabel?: boolean;
  prefix?: string;
  className?: string;
}

export const AuthorBadge: React.FC<AuthorBadgeProps> = ({
  name = 'استاذ : سيد عوض',
  avatar,
  role,
  size = 'md',
  showRole = false,
  showAuthorLabel = false,
  prefix,
  className = '',
}) => {
  const safeName = typeof name === 'string' ? name : String(name ?? '');
  const safeRole = typeof role === 'string' ? role : role ? String(role) : undefined;

  // Sanitize name: completely strip any bot or auto-publish engine titles from reader-facing views
  const displayName = (!safeName || /محرك|نشر|بوت|bot|publisher|مصطفى|الحضرى/i.test(safeName))
    ? 'استاذ : سيد عوض'
    : safeName;

  const displayRole = (safeRole && /محرك|نشر|بوت|bot|publisher/i.test(safeRole))
    ? 'صاحب الموقع وخبير التشطيب الداخلي والدهانات'
    : safeRole;

  // Extract initials from name e.g. "استاذ : سيد عوض" -> "س ع"
  const getInitials = (n: string) => {
    if (!n || n.includes('سيد عوض')) return 'س ع';
    const parts = n.replace(/[:]/g, ' ').trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]} ${parts[1][0]}`;
    }
    return n.slice(0, 2);
  };

  const sizeClasses = {
    sm: {
      box: 'w-6 h-6 text-[10px]',
      text: 'text-xs',
      check: 'w-2.5 h-2.5',
    },
    md: {
      box: 'w-9 h-9 text-xs',
      text: 'text-xs',
      check: 'w-3 h-3',
    },
    lg: {
      box: 'w-14 h-14 text-sm',
      text: 'text-sm',
      check: 'w-4 h-4',
    },
    xl: {
      box: 'w-20 h-20 text-lg',
      text: 'text-base',
      check: 'w-5 h-5',
    },
  }[size];

  const hasPhoto = Boolean(avatar && avatar.trim().length > 0);

  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <div className="relative shrink-0">
        {hasPhoto ? (
          <img
            src={avatar}
            alt={displayName}
            className={`${sizeClasses.box} rounded-2xl object-cover ring-2 ring-zinc-700/30`}
          />
        ) : (
          /* Elegant Monogram Avatar without Photo */
          <div
            className={`${sizeClasses.box} rounded-2xl bg-gradient-to-tr from-black via-zinc-700 to-black text-white font-black flex items-center justify-center shadow-md ring-2 ring-zinc-700/30 tracking-wider select-none`}
            title={displayName}
          >
            <span>{getInitials(displayName)}</span>
          </div>
        )}

        <span
          className={`absolute -bottom-1 -end-1 rounded-full bg-emerald-500 text-white border-2 border-[#F8F2E9] dark:border-zinc-900 flex items-center justify-center`}
          title="صاحب الموقع المعتمد"
        >
          <CheckCircle className={sizeClasses.check} />
        </span>
      </div>

      {(displayName || displayRole) && (
        <div className="text-start leading-tight">
          {showAuthorLabel && (
            <span className="text-[10px] text-stone-700 dark:text-zinc-300 font-semibold block">
              {prefix || 'صاحب الموقع والكاتب:'}
            </span>
          )}
          <span className={`font-bold text-zinc-900 dark:text-white block ${sizeClasses.text}`}>
            {displayName}
          </span>
          {showRole && displayRole && (
            <span className="text-[11px] text-stone-600 dark:text-zinc-400 font-medium block">
              {displayRole}
            </span>
          )}
        </div>
      )}
    </div>
  );
};
