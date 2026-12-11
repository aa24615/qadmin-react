export const ticketsPath = '/service/tickets';
export const boardPath = '/service/board';
export const requestPath = '/service/request';
export const importPath = '/service/import';
export const inboxPath = '/content/inbox';
export const ticketPath = (id: string) => `${ticketsPath}/${encodeURIComponent(id)}`;
