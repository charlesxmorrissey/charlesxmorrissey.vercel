import { DotName } from 'components'
import Link from 'next/link'

import type { AppData } from 'types'

import styles from './Header.module.css'

interface HeaderProps {
  description: AppData['description']
  name: AppData['name']
}

export const Header = ({ description, name }: HeaderProps) => (
  <header className={styles.header}>
    <h1 className={styles.headerTitle}>
      <Link href='/'>
        <DotName text={name} variant='block' />
      </Link>
    </h1>
    <p className={styles.headerText}>
      <DotName text={description} />
    </p>
  </header>
)
