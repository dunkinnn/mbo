import 'react'

// Lets components pass CSS variables through the style prop.
declare module 'react' {
  interface CSSProperties {
    [name: `--${string}`]: string | number | undefined
  }
}
