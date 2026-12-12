import classes from './Facts.module.css';

/** Short facts side by side, each under its name. @param {{ children: import('react').ReactNode }} props `Fact`s */
export const Facts = ({ children }) => <dl className={classes.facts}>{children}</dl>;

/** @param {{ label: string, second?: string, children: import('react').ReactNode }} props `second` is a quiet line under it */
export const Fact = ({ label, second, children }) => (
  <div>
    <dt>{label}</dt>
    <dd>
      {children}
      {second && <span className={classes.second}>{second}</span>}
    </dd>
  </div>
);
