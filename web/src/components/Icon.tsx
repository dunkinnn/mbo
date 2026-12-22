import { iconPaths, type IconName } from './icon-paths.ts'

type Props = { name: IconName; size?: number; strokeWidth?: number; className?: string }

function Icon({ name, size = 20, strokeWidth = 2, className }: Props) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={iconPaths[name]} />
    </svg>
  )
}

export default Icon
