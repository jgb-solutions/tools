/**
 * Create an admin or reset an admin's password from the command line (lock-out recovery).
 *   bun run admin:password <username> --remote     # the live database
 *   bun run admin:password <username>              # the local dev database
 * Reads ADMIN_PASSWORD_PEPPER from .env (it must match the Worker's secret); prompts for the
 * password without echo. Resetting a password signs that admin out everywhere.
 */
import { d1, literal, target } from './d1'
import { hashPassword, pepperConfigured, validateNewPassword } from '../src/server/admin/password'

function promptHidden(question: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const stdin = process.stdin
    if (!stdin.isTTY) return reject(new Error('Run this in an interactive terminal.'))
    process.stdout.write(question)
    stdin.setRawMode(true)
    stdin.resume()
    stdin.setEncoding('utf8')
    let value = ''
    const onData = (chunk: string) => {
      for (const ch of chunk) {
        if (ch === '\r' || ch === '\n') {
          stdin.setRawMode(false)
          stdin.pause()
          stdin.off('data', onData)
          process.stdout.write('\n')
          return resolve(value)
        }
        if (ch === '\u0003') process.exit(130) // Ctrl+C
        if (ch === '\u007f')
          value = value.slice(0, -1) // Backspace
        else value += ch
      }
    }
    stdin.on('data', onData)
  })
}

const username = process.argv
  .slice(2)
  .find((a) => !a.startsWith('--'))
  ?.trim()
if (!username) {
  console.error('Usage: bun run admin:password <username>')
  process.exit(1)
}
if (!pepperConfigured()) {
  console.error('ADMIN_PASSWORD_PEPPER is missing or shorter than 32 characters. Set it in .env first.')
  process.exit(1)
}

const password = await promptHidden(`New password for "${username}": `)
const problem = validateNewPassword(password, username)
if (problem) {
  console.error(problem)
  process.exit(1)
}
if ((await promptHidden('Repeat it: ')) !== password) {
  console.error("Passwords don't match.")
  process.exit(1)
}

const passwordHash = await hashPassword(password)
const now = Date.now()
const [row] = d1(`
  insert into admins (username, password_hash, created_at, password_changed_at)
  values (${literal(username)}, ${literal(passwordHash)}, ${now}, ${now})
  on conflict (username) do update set password_hash = excluded.password_hash, password_changed_at = excluded.password_changed_at
  returning id, created_at;
`)
d1(`delete from admin_sessions where admin_id = ${Number(row.id)}`)

const created = Number(row.created_at) === now
console.log(
  `${created ? `Created admin "${username}"` : `Password for "${username}" updated; all their sessions were signed out`} (${target.slice(2)} database).`,
)
