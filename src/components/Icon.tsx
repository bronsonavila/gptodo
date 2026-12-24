const PATHS = {
  alert: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 7.5v5.5M12 16.4v.1',
  camera:
    'M9.6 4.5h4.8a2 2 0 0 1 1.7.95L17 7h2a2.5 2.5 0 0 1 2.5 2.5V17a2.5 2.5 0 0 1-2.5 2.5H5A2.5 2.5 0 0 1 2.5 17V9.5A2.5 2.5 0 0 1 5 7h2l.9-1.55a2 2 0 0 1 1.7-.95ZM12 16.6a3.6 3.6 0 1 0 0-7.2 3.6 3.6 0 0 0 0 7.2Z',
  check: 'M5.5 12.8 10 17l8.5-10',
  close: 'M6.5 6.5l11 11M17.5 6.5l-11 11',
  pencil: 'M5 19l.9-3.8L15.6 5.5a1.6 1.6 0 0 1 2.3 0l.6.6a1.6 1.6 0 0 1 0 2.3L8.8 18.1Z',
  plus: 'M12 5.5v13M5.5 12h13'
}

interface IconProps {
  name: keyof typeof PATHS
  size?: number
  weight?: number
}

export const Icon = ({ name, size = 22, weight = 1.75 }: IconProps) => (
  <svg aria-hidden="true" fill="none" height={size} viewBox="0 0 24 24" width={size}>
    <path d={PATHS[name]} stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth={weight} />
  </svg>
)
