import { Navigate } from 'react-router';
import { LoginPage } from '../features/auth/LoginPage.jsx';

/** @type {Array<import('react-router').RouteObject>} */
export const routes = [
  { path: '/', element: <Navigate to="/login" replace /> },
  { path: '/login', element: <LoginPage /> },
  { path: '*', element: <Navigate to="/login" replace /> },
];
