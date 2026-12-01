import { ApiError } from './client';
import * as httpAuth from './http/auth';
import * as httpBudgets from './http/budgets';
import * as httpCategories from './http/categories';
import * as httpDashboard from './http/dashboard';
import * as httpStats from './http/stats';
import * as httpTransactions from './http/transactions';
import * as mockAuth from './mock/auth';
import * as mockBudgets from './mock/budgets';
import * as mockCategories from './mock/categories';
import * as mockDashboard from './mock/dashboard';
import * as mockStats from './mock/stats';
import * as mockTransactions from './mock/transactions';

const useMock = import.meta.env.VITE_USE_MOCK === 'true';

export const auth = useMock ? mockAuth : httpAuth;
export const categories = useMock ? mockCategories : httpCategories;
export const transactions = useMock ? mockTransactions : httpTransactions;
export const budgets = useMock ? mockBudgets : httpBudgets;
export const dashboard = useMock ? mockDashboard : httpDashboard;
export const stats = useMock ? mockStats : httpStats;
export { ApiError };
