export default async function (args: string[]): Promise<void> {
  const name = args[0] ?? "World";
  console.log(`Hello, ${name}!`);
}
