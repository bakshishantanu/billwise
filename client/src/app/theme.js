import { ActionIcon, Alert, Button, Checkbox, Combobox, createTheme, Input, Modal, Paper, Popover, Select, Skeleton, Table } from '@mantine/core';
import controlClasses from './controls.module.css';
import skeletonClasses from './skeleton.module.css';
import tableClasses from './table.module.css';

/**
 * The look of Billwise: cheque ink on white, a quiet green-grey ground, hairline
 * rules. DESIGN.md explains it. Colours that carry a meaning are CSS variables
 * (`--bw-…`, below); everything else comes from Mantine's own scales.
 */

/** @type {import('@mantine/core').MantineColorsTuple} */
const ink = ['#eff5f4', '#dfeae7', '#c1d5d1', '#9dbab7', '#75999a', '#527a7e', '#365f65', '#22494f', '#10363d', '#0a282e'];

/** @type {import('@mantine/core').MantineColorsTuple} greys with the ground's green in them */
const gray = ['#f5f8f7', '#eaf0ee', '#e1eae7', '#d5e1dd', '#c3d2cd', '#8ba09c', '#567069', '#45605f', '#2c4a4d', '#10292e'];

/** @type {import('@mantine/core').MantineColorsTuple} something went wrong */
const red = ['#fef7f7', '#fdeeee', '#f2b8b9', '#e88f92', '#dc666b', '#cc444b', '#b62f38', '#9c242d', '#7f1c25', '#62141c'];

/** @type {import('@mantine/core').MantineColorsTuple} something to know; holds nothing back */
const gold = ['#fdf9ee', '#faf2dc', '#f2e3b4', '#e9d7a3', '#d9b957', '#c9a032', '#b98a14', '#8f6b0c', '#6e5108', '#4f3a05'];

/** Starts fast and settles: what appears, leaves or gives way. */
const EASE_OUT = 'cubic-bezier(0.23, 1, 0.32, 1)';

/** Starts at once and takes its time to settle: what is large or opens room for itself. */
const EASE_SETTLE = 'cubic-bezier(0.32, 0.72, 0, 1)';

/** Windows rise into place as they open, and leave faster than they came. */
const WINDOW_MOTION = {
  transition: {
    in: { opacity: 1, transform: 'none' },
    out: { opacity: 0, transform: 'translateY(2rem) scale(0.96)' },
    transitionProperty: 'opacity, transform',
  },
  duration: 400,
  exitDuration: 200,
  timingFunction: EASE_SETTLE,
};

/** Lists and panels unroll from the field or button they belong to, solid from the start: what is below never shines through. The wide edges leave room for their shadow. */
const LIST_MOTION = {
  transition: {
    in: { clipPath: 'inset(-1rem -2rem -3rem)', transform: 'none' },
    out: { clipPath: 'inset(-1rem -2rem 100%)', transform: 'translateY(-0.5rem)' },
    transitionProperty: 'clip-path, transform',
  },
  duration: 280,
  exitDuration: 220,
  timingFunction: EASE_SETTLE,
};

export const theme = createTheme({
  fontFamily: "'Figtree Variable', 'Figtree Stand-in', system-ui, sans-serif",
  colors: { ink, gray, red, gold },
  primaryColor: 'ink',
  primaryShade: 8,
  black: gray[9],
  defaultRadius: 'md',
  cursorType: 'pointer',
  respectReducedMotion: true,
  fontSizes: { xs: '0.8125rem', sm: '0.875rem', md: '0.9375rem', lg: '1.0625rem', xl: '1.25rem' },
  lineHeights: { xs: '1.4', sm: '1.45', md: '1.5', lg: '1.45', xl: '1.3' },
  spacing: { xl: '1.5rem' },
  headings: {
    fontWeight: '650',
    textWrap: 'balance',
    sizes: {
      h1: { fontSize: '1.625rem', lineHeight: '1.25' },
      h2: { fontSize: '1.125rem', lineHeight: '1.35' },
      h3: { fontSize: '0.9375rem', lineHeight: '1.4' },
    },
  },
  components: {
    ActionIcon: ActionIcon.extend({ defaultProps: { variant: 'subtle', size: 'input-sm' }, classNames: { root: controlClasses.button } }),
    Alert: Alert.extend({ defaultProps: { variant: 'light' } }),
    Button: Button.extend({ defaultProps: { size: 'sm' }, classNames: { root: controlClasses.button } }),
    Checkbox: Checkbox.extend({ classNames: { input: controlClasses.checkbox } }),
    Combobox: Combobox.extend({ defaultProps: { transitionProps: LIST_MOTION } }),
    Input: Input.extend({ classNames: { wrapper: controlClasses.field, input: controlClasses.input } }),
    Modal: Modal.extend({
      defaultProps: {
        overlayProps: { backgroundOpacity: 0.35 },
        transitionProps: WINDOW_MOTION,
      },
      styles: { title: { fontSize: '1.125rem', fontWeight: 650 } },
    }),
    Paper: Paper.extend({ defaultProps: { withBorder: true } }),
    Popover: Popover.extend({ defaultProps: { transitionProps: LIST_MOTION } }),
    // The tick has its place before something is chosen: the words never make room for it.
    Select: Select.extend({
      defaultProps: {
        checkIconPosition: 'right',
        withAlignedLabels: true,
        // Its lists draw a scrollbar of their own. They fade where they go on instead.
        scrollAreaProps: { type: 'never', offsetScrollbars: false, scrollFade: 'y' },
      },
    }),
    Skeleton: Skeleton.extend({ defaultProps: { radius: 'sm', classNames: skeletonClasses } }),
    Table: Table.extend({ defaultProps: { classNames: tableClasses } }),
  },
});

/** @type {import('@mantine/core').CSSVariablesResolver} colours named for what they mean, and the few speeds and curves things move with */
export const cssVariablesResolver = () => ({
  variables: {
    '--bw-control': '#7c918c',
    '--bw-ready': '#1f8a63',
    '--bw-ready-text': '#146548',
    '--bw-ready-soft': '#e3f3ec',
    '--bw-hold': '#c4552d',
    '--bw-hold-text': '#8f3a1b',
    '--bw-hold-soft': '#fbebe6',
    '--bw-warning': '#b98a14',
    '--bw-warning-text': '#6e5108',
    '--bw-warning-soft': '#faf2dc',
    '--bw-moving': '#3a6ea5',
    '--bw-quiet': '#6b827e',
    '--bw-tint-rose': '#f0c4bc',
    '--bw-tint-gold': '#e9d7a3',
    '--bw-tint-mint': '#a9d6c6',
    '--bw-ease-out': EASE_OUT,
    '--bw-ease-in-out': 'cubic-bezier(0.77, 0, 0.175, 1)',
    '--bw-ease-settle': EASE_SETTLE,
    '--bw-press': '60ms',
    '--bw-release': '300ms',
    '--bw-open': '400ms',
    '--bw-appear': '400ms',
    '--bw-fade': '320ms',
    '--bw-leave': '120ms',
    '--bw-draw': '800ms',
    '--bw-print': '1400ms',
  },
  light: {
    '--mantine-color-dimmed': gray[6],
    '--mantine-color-placeholder': '#5f7772',
    '--mantine-color-default-border': gray[4],
  },
  dark: {},
});
