import { createDemoApi } from './demo';
import { createHttpApi } from './http';

const baseUrl = import.meta.env.VITE_API_BASE_URL?.trim();
export const isDemo = !baseUrl;
export const api = baseUrl ? createHttpApi(baseUrl) : createDemoApi();
