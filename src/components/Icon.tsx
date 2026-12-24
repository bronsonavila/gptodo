const PATHS = {
  camera: 'M4 8.5h3.2L8.8 6h6.4l1.6 2.5H20V19H4ZM12 16.5a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
  check: 'M5.5 12.8 10 17l8.5-10',
  close: 'M6.5 6.5l11 11M17.5 6.5l-11 11',
  pencil: 'M5 19l.9-3.8L15.6 5.5a1.6 1.6 0 0 1 2.3 0l.6.6a1.6 1.6 0 0 1 0 2.3L8.8 18.1Z',
  plus: 'M12 5.5v13M5.5 12h13'
}

interface IconProps {
  name: keyof typeof PATHS
  size?: number
}

export const Icon = ({ name, size = 22 }: IconProps) => (
  <svg aria-hidden="true" fill="none" height={size} viewBox="0 0 24 24" width={size}>
    <path d={PATHS[name]} stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75" />
  </svg>
)
