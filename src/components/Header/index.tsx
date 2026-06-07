import { DotName } from 'components'
import Link from 'next/link'

import type { AppData } from 'types'

import styles from './Header.module.css'

interface HeaderProps {
  description: AppData['description']
  homeHref?: string
  name: AppData['name']
}

export const Header = ({ description, homeHref, name }: HeaderProps) => (
  <header className={styles.header}>
    <h1 className={styles.headerTitle}>
      {homeHref ? (
        <Link href={homeHref}>
          <DotName text={name} variant='block' />
        </Link>
      ) : (
        <DotName text={name} variant='block' />
      )}
    </h1>
    <p className={styles.headerText}>
      <DotName text={description} />
    </p>
  </header>
)
