import { createDemoApi } from './demo';
import { createHttpApi } from './http';

const baseUrl = import.meta.env.VITE_API_BASE_URL?.trim();
export const isDemo = !baseUrl;
export const isManagementEnabled = isDemo || import.meta.env.VITE_API_MANAGEMENT === 'true';
export const api = baseUrl ? createHttpApi(baseUrl) : createDemoApi();
