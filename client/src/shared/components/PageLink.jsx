import { Link, useLocation } from 'react-router';

/** A link to another page of Billwise: this page fades into that one. @param {import('react-router').LinkProps} props */
export const PageLink = (props) => <Link viewTransition {...props} />;

/** A link inside a page: the page it opens leads back to this one, as it is now. @param {import('react-router').LinkProps} props */
export const OnwardLink = (props) => <PageLink state={{ from: useLocation() }} {...props} />;
