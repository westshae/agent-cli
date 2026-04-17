# agent-cli

Run predefined `.cli.ts` TypeScript scripts from the command line — designed for use by AI agents.

## Install

```sh
npm install -g agent-cli
# or
yarn global add agent-cli
```

## Usage

```sh
agent-cli <script> [args...]
```

Scripts are resolved by name from the current directory. You can pass a direct path or just the script name — agent-cli will search recursively.

```sh
agent-cli hello World           # runs hello.cli.ts, passes "World"
agent-cli scripts/deploy --env  # runs scripts/deploy.cli.ts
```

## Built-in flags

| Flag | Description |
|------|-------------|
| `--help`, `-h` | Show usage |
| `--version`, `-v` | Print version |
| `--list`, `-l` | List all `.cli.ts` scripts found from the current directory |

## Writing a script

Create any file ending in `.cli.ts` and export a default async function:

```ts
// greet.cli.ts
export default async function (args: string[]) {
  const name = args[0] ?? "World";
  console.log(`Hello, ${name}!`);
}
```

Then run it:

```sh
agent-cli greet Alice
# Hello, Alice!
```

## Script discovery

agent-cli searches the current directory recursively for `.cli.ts` files, skipping `node_modules` and hidden directories. If a direct path exists it is used; otherwise the first matching filename is used.

## Development

```sh
yarn typecheck   # type-check without emitting
yarn test        # run tests
```
