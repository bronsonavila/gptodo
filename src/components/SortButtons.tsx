import type { Sort } from '../types'
import styles from './SortButtons.module.css'

const LABELS: Record<Sort, string> = { alphabet: 'A–Z', group: 'Grouped', written: 'As written' }

interface SortButtonsProps {
  onSort: (sort: Sort) => void
  sort: Sort
  sorts: Sort[]
}

export const SortButtons = ({ onSort, sort, sorts }: SortButtonsProps) => (
  <div aria-label="Order" className={styles.sorts} data-appear role="group">
    {sorts.map(option => (
      <button aria-pressed={option === sort} key={option} onClick={() => onSort(option)} type="button">
        {LABELS[option]}
      </button>
    ))}
  </div>
)
