import { MessagePage } from './MessagePage.jsx';
import { PAGES } from './pages.js';
import { RoleGate } from './RoleGate.jsx';
import { SignedIn } from './SignedIn.jsx';
import { SignInRoute } from './SignInRoute.jsx';

/** @type {Array<import('react-router').RouteObject>} */
export const routes = [
  { path: '/login', element: <SignInRoute /> },
  {
    element: <SignedIn />,
    children: [
      ...PAGES.map((page) => ({ path: page.path, element: <RoleGate key={page.path} page={page} /> })),
      { path: '*', element: <MessagePage title="Page not found">There is no page at this address.</MessagePage> },
    ],
  },
];
