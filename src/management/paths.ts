export const managementPaths = {
  hub: '/management',
  requests: '/workflow/requests',
  review: '/workflow/review',
  organization: '/system/organization',
  positions: '/system/positions',
  menu: '/system/menu-settings',
  announcements: '/system/announcements',
  notices: '/content/announcements',
  sessions: '/system/sessions',
  logins: '/system/login-logs',
  health: '/operations/health',
  jobs: '/operations/jobs',
  profile: '/profile',
} as const;

export function approvalPath(id: string, review = false) {
  return `${review ? managementPaths.review : managementPaths.requests}/${encodeURIComponent(id)}`;
}
