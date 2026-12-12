import { Link } from 'react-router';

/** A link to another page of Billwise: this page fades into that one. @param {import('react-router').LinkProps} props */
export const PageLink = (props) => <Link viewTransition {...props} />;
