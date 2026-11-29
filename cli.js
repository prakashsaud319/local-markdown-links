import { checkDirectory } from './checker.js';

const args = process.argv.slice(2);
if (args.includes('--help')) {
  console.log('Usage: node cli.js [directory] [--json]\nChecks local inline links and images in Markdown files.');
} else {
  const unknown = args.find(arg => arg.startsWith('--') && arg !== '--json');
  const directories = args.filter(arg => !arg.startsWith('--'));
  try {
    if (unknown || directories.length > 1) throw new Error('Usage: node cli.js [directory] [--json]');
    const result = await checkDirectory(directories[0] ?? '.');
    if (args.includes('--json')) console.log(JSON.stringify(result, null, 2));
    else {
      for (const problem of result.problems) {
        console.log(`${problem.file}:${problem.line}: ${problem.reason}: ${problem.href}`);
      }
      console.log(`${result.files} Markdown files, ${result.checked} local links, ${result.problems.length} problems`);
    }
    process.exitCode = result.problems.length ? 1 : 0;
  } catch (error) {
    console.error(error.message);
    process.exitCode = 2;
  }
}
