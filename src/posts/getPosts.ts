import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import matter from 'gray-matter'
import { load } from 'js-yaml'

import type { Post } from 'types'

const POSTS_DIR = join(process.cwd(), 'content', 'posts')

// gray-matter 4 calls yaml.safeLoad, which js-yaml 4 removed. The resolutions
// block pins js-yaml to 4, so give gray-matter the js-yaml 4 parser.
const MATTER_OPTIONS = {
  engines: { yaml: (source: string) => load(source) as object },
}

const formatDate = (date: string): string =>
  new Date(date).toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
    year: 'numeric',
  })

export const getPosts = async (dir: string = POSTS_DIR): Promise<Post[]> => {
  if (!existsSync(dir)) {
    return []
  }

  const posts = readdirSync(dir)
    .filter((file) => file.endsWith('.mdx'))
    .map((file) => {
      const raw = readFileSync(join(dir, file), 'utf8')
      const { content, data } = matter(raw, MATTER_OPTIONS)

      if (!data.date || !data.title) {
        throw new Error(
          `Post "${file}" is missing required frontmatter (date, title)`,
        )
      }

      const date = new Date(data.date).toISOString().slice(0, 10)

      return {
        body: content,
        date,
        excerpt: typeof data.excerpt === 'string' ? data.excerpt : undefined,
        formattedDate: formatDate(date),
        slug: file.replace(/\.mdx$/, ''),
        title: data.title as string,
      }
    })

  return posts.sort((a, b) => b.date.localeCompare(a.date))
}
