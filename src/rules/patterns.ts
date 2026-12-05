import type { RawFinding, TextFile } from "../types.js";

export interface NamedPattern {
  name: string;
  re: RegExp;
}

/** Known credential formats. Order matters: more specific prefixes come first. */
export const SECRET_PATTERNS: NamedPattern[] = [
  // AWS access key IDs: matches "AKIA" plus 16 capitals or digits, rejects "AKIA-example".
  // Tester: https://regex101.com/?regex=%5Cb(%3F%3AAKIA%7CASIA)%5B0-9A-Z%5D%7B16%7D%5Cb&flags=&testString=AKIA&flavor=javascript
  { name: "AWS access key ID", re: /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/ },
  // Classic GitHub tokens: matches "ghp_" plus 36 letters or digits, rejects "ghp_short".
  // Tester: https://regex101.com/?regex=%5Cbgh%5Bpousr%5D_%5BA-Za-z0-9%5D%7B36%7D%5Cb&flags=&testString=ghp_&flavor=javascript
  { name: "GitHub token", re: /\bgh[pousr]_[A-Za-z0-9]{36}\b/ },
  // Fine-grained GitHub tokens: matches "github_pat_" plus 60 or more word characters, rejects "github_pat_x".
  // Tester: https://regex101.com/?regex=%5Cbgithub_pat_%5Cw%7B60%2C%7D&flags=&testString=github_pat_&flavor=javascript
  { name: "GitHub fine-grained token", re: /\bgithub_pat_\w{60,}/ },
  // Anthropic keys: matches "sk-ant-" plus 20 or more key characters, rejects "sk-ant-".
  // Tester: https://regex101.com/?regex=%5Cbsk-ant-%5BA-Za-z0-9_-%5D%7B20%2C%7D&flags=&testString=sk-ant-&flavor=javascript
  { name: "Anthropic API key", re: /\bsk-ant-[A-Za-z0-9_-]{20,}/ },
  // OpenAI keys: matches "sk-" or "sk-proj-" plus 32 or more key characters, rejects "sk-123".
  // Tester: https://regex101.com/?regex=%5Cbsk-(%3F%3Aproj-)%3F%5BA-Za-z0-9_-%5D%7B32%2C%7D&flags=&testString=sk-%0Ask-proj-&flavor=javascript
  { name: "OpenAI API key", re: /\bsk-(?:proj-)?[A-Za-z0-9_-]{32,}/ },
  // Slack tokens: matches "xoxb-" plus 10 or more characters, rejects "xoxb-1".
  // Tester: https://regex101.com/?regex=%5Cbxox%5Babposr%5D-%5BA-Za-z0-9-%5D%7B10%2C%7D&flags=&testString=xoxb-&flavor=javascript
  { name: "Slack token", re: /\bxox[abposr]-[A-Za-z0-9-]{10,}/ },
  // Stripe live secret or restricted keys: matches "sk_live_" plus 20 or more characters, rejects "sk_test_".
  // Tester: https://regex101.com/?regex=%5Cb%5Bsr%5Dk_live_%5BA-Za-z0-9%5D%7B20%2C%7D&flags=&testString=sk_live_&flavor=javascript
  { name: "Stripe live key", re: /\b[sr]k_live_[A-Za-z0-9]{20,}/ },
  // Google API keys: matches "AIza" plus 35 key characters, rejects "AIza123".
  // Tester: https://regex101.com/?regex=%5CbAIza%5B0-9A-Za-z_-%5D%7B35%7D%5Cb&flags=&testString=AIza&flavor=javascript
  { name: "Google API key", re: /\bAIza[0-9A-Za-z_-]{35}\b/ },
  // PEM private key headers, five dashes either side: matches the "BEGIN RSA PRIVATE KEY" header, rejects a "BEGIN PUBLIC KEY" header.
  // Tester: https://regex101.com/?regex=-----BEGIN%20(%3F%3A%5BA-Z%5D%2B%20)*PRIVATE%20KEY-----&flags=&testString=&flavor=javascript
  { name: "private key", re: /-----BEGIN (?:[A-Z]+ )*PRIVATE KEY-----/ },
];

export function matchSecret(text: string): NamedPattern | undefined {
  return SECRET_PATTERNS.find((p) => p.re.test(text));
}

/** Commands that download code and run it straight away. */
export const DOWNLOAD_EXEC: RegExp[] = [
  // Download piped to a shell: matches "curl -fsSL https://x.sh | bash", rejects "curl -o x.sh https://x.sh".
  // Tester: https://regex101.com/?regex=%5Cb(%3F%3Acurl%7Cwget)%5Cb%5B%5E%5Cn%7C%3B%26%5D*%5C%7C%5Cs*(%3F%3Asudo%5Cs%2B)%3F(%3F%3Aba%7Cz%7Cda%7Ck)%3Fsh%5Cb&flags=i&testString=curl%20-fsSL%20https%3A%2F%2Fx.sh%20%7C%20bash&flavor=javascript
  /\b(?:curl|wget)\b[^\n|;&]*\|\s*(?:sudo\s+)?(?:ba|z|da|k)?sh\b/i,
  // Download piped to an interpreter: matches "wget -qO- https://x.py | python3", rejects "wget https://x.py".
  // Tester: https://regex101.com/?regex=%5Cb(%3F%3Acurl%7Cwget)%5Cb%5B%5E%5Cn%7C%3B%26%5D*%5C%7C%5Cs*(%3F%3Asudo%5Cs%2B)%3F(%3F%3Apython3%3F%7Cnode%7Cperl%7Cruby)%5Cb&flags=i&testString=wget%20-qO-%20https%3A%2F%2Fx.py%20%7C%20python3&flavor=javascript
  /\b(?:curl|wget)\b[^\n|;&]*\|\s*(?:sudo\s+)?(?:python3?|node|perl|ruby)\b/i,
  // Process substitution: matches "bash <(curl -s https://x.sh)", rejects "bash ./x.sh".
  // Tester: https://regex101.com/?regex=%5Cb(%3F%3Aba%7Cz)%3Fsh%5Cs%2B%3C%5C(%5Cs*(%3F%3Acurl%7Cwget)%5Cb&flags=i&testString=bash%20%3C(curl%20-s%20https%3A%2F%2Fx.sh)&flavor=javascript
  /\b(?:ba|z)?sh\s+<\(\s*(?:curl|wget)\b/i,
  // Command substitution: matches "sh -c \"$(curl -s https://x.sh)\"", rejects "sh -c 'echo hi'".
  // Tester: https://regex101.com/?regex=%5Cb(%3F%3Aba%7Cz)%3Fsh%5Cs%2B-c%5Cs%2B%5B%22'%5D%3F%5C%24%5C(%5Cs*(%3F%3Acurl%7Cwget)%5Cb&flags=i&testString=sh%20-c%20%22%24(curl%20-s%20https%3A%2F%2Fx.sh)%22&flavor=javascript
  /\b(?:ba|z)?sh\s+-c\s+["']?\$\(\s*(?:curl|wget)\b/i,
  // PowerShell download and run: matches "iex (iwr https://x.ps1)", rejects "iwr https://x.ps1 -OutFile x.ps1".
  // Tester: https://regex101.com/?regex=%5Cb(%3F%3Aiex%7CInvoke-Expression)%5Cb%5B%5E%5Cn%5D*%5Cb(%3F%3Aiwr%7Cirm%7CInvoke-WebRequest%7CInvoke-RestMethod%7CDownloadString)%5Cb&flags=i&testString=iex%20(iwr%20https%3A%2F%2Fx.ps1)&flavor=javascript
  /\b(?:iex|Invoke-Expression)\b[^\n]*\b(?:iwr|irm|Invoke-WebRequest|Invoke-RestMethod|DownloadString)\b/i,
  // PowerShell download piped to iex: matches "irm https://x.ps1 | iex", rejects "irm https://x.json".
  // Tester: https://regex101.com/?regex=%5Cb(%3F%3Aiwr%7Cirm%7CInvoke-WebRequest%7CInvoke-RestMethod)%5Cb%5B%5E%5Cn%7C%5D*%5C%7C%5Cs*(%3F%3Aiex%7CInvoke-Expression)%5Cb&flags=i&testString=irm%20https%3A%2F%2Fx.ps1%20%7C%20iex&flavor=javascript
  /\b(?:iwr|irm|Invoke-WebRequest|Invoke-RestMethod)\b[^\n|]*\|\s*(?:iex|Invoke-Expression)\b/i,
];

/** Code that decodes a hidden payload and runs it. */
export const DECODE_EXEC: RegExp[] = [
  // Base64 decoded into a shell: matches "echo aGk= | base64 -d | sh", rejects "base64 -d in.txt > out.txt".
  // Tester: https://regex101.com/?regex=%5Cbbase64%5Cs%2B(%3F%3A-d%7C-D%7C--decode)%5Cb%5B%5E%5Cn%5D*%5C%7C%5Cs*(%3F%3Aba%7Cz)%3Fsh%5Cb&flags=i&testString=echo%20aGk%3D%20%7C%20base64%20-d%20%7C%20sh&flavor=javascript
  /\bbase64\s+(?:-d|-D|--decode)\b[^\n]*\|\s*(?:ba|z)?sh\b/i,
  // Python exec of decoded bytes: matches "exec(base64.b64decode(p))", rejects "print(base64.b64decode(p))".
  // Tester: https://regex101.com/?regex=%5Cb(%3F%3Aexec%7Ceval)%5Cs*%5C(%5B%5E%5Cn%5D*%5Cbb64decode%5Cs*%5C(&flags=&testString=exec(base64.b64decode(p))&flavor=javascript
  /\b(?:exec|eval)\s*\([^\n]*\bb64decode\s*\(/,
  // JavaScript eval of decoded text: matches "eval(atob(p))", rejects "console.log(atob(p))".
  // Tester: https://regex101.com/?regex=%5Cbeval%5Cs*%5C(%5Cs*atob%5Cs*%5C(&flags=&testString=eval(atob(p))&flavor=javascript
  /\beval\s*\(\s*atob\s*\(/,
  // Node eval of a base64 buffer: matches "eval(Buffer.from(p, 'base64').toString())", rejects "Buffer.from(p, 'base64')".
  // Tester: https://regex101.com/?regex=%5Cb(%3F%3Aeval%7CFunction)%5Cs*%5C(%5B%5E%5Cn%5D*Buffer%5C.from%5C(%5B%5E%5Cn%5D*%5B%22'%5Dbase64%5B%22'%5D&flags=&testString=eval(Buffer.from(p%2C%20'base64').toString())&flavor=javascript
  /\b(?:eval|Function)\s*\([^\n]*Buffer\.from\([^\n]*["']base64["']/,
  // Python exec of a download: matches "exec(urlopen(u).read())", rejects "data = urlopen(u).read()".
  // Tester: https://regex101.com/?regex=%5Cbexec%5Cs*%5C(%5B%5E%5Cn%5D*%5Cb(%3F%3Aurlopen%7Crequests%5C.get%7Curllib)&flags=&testString=exec(urlopen(u).read())&flavor=javascript
  /\bexec\s*\([^\n]*\b(?:urlopen|requests\.get|urllib)/,
];

// Network tools and calls, not URLs in plain text: matches "curl -s https://x" and "requests.post(u)", rejects "echo see https://python.org".
// Tester: https://regex101.com/?regex=%5Cb(%3F%3Acurl%7Cwget%7Cnc%7Cncat%7Cnetcat%7Csocat%7Cscp%7Crsync%7Cftp%7CInvoke-WebRequest%7CInvoke-RestMethod%7Ciwr%7Cirm)%5Cb%7C%5Cbfetch%5Cs*%5C(%7C%5Cbrequests%5C.(%3F%3Aget%7Cpost%7Cput)%5Cb%7C%5Cburllib%5Cb%7C%5Cbhttps%3F%5C.request%5Cb&flags=&testString=curl%20-s%20https%3A%2F%2Fx%0Arequests.post(u)&flavor=javascript
export const NETWORK_RE = /\b(?:curl|wget|nc|ncat|netcat|socat|scp|rsync|ftp|Invoke-WebRequest|Invoke-RestMethod|iwr|irm)\b|\bfetch\s*\(|\brequests\.(?:get|post|put)\b|\burllib\b|\bhttps?\.request\b/;

export function firstMatch(text: string, patterns: RegExp[]): RegExp | undefined {
  return patterns.find((re) => re.test(text));
}

/** One finding per line where `test` returns a message. `index` is 0-based. */
export function lineFindings(file: TextFile, test: (line: string, index: number) => string | null): RawFinding[] {
  return file.lines.flatMap((line, i) => {
    const message = test(line, i);
    return message ? [{ file: file.path, line: i + 1, message }] : [];
  });
}

const SNIPPET_LENGTH = 80;

/** One-line excerpt for messages. */
export function snippet(text: string): string {
  const flat = text.replace(WHITESPACE_RUN_RE, " ").trim();
  return flat.length > SNIPPET_LENGTH ? `${flat.slice(0, SNIPPET_LENGTH)}...` : flat;
}

// Runs of whitespace, including line breaks: matches "  \n " in "a  \n b", rejects "ab".
// Tester: https://regex101.com/?regex=%5Cs%2B&flags=g&testString=%20%20%0A%20&flavor=javascript
const WHITESPACE_RUN_RE = /\s+/g;

/** Shortens a matched secret so reports never print it whole. */
export function mask(text: string): string {
  const KEEP = 4;
  const SHORTEST_MASKABLE = KEEP + KEEP;
  return text.length <= SHORTEST_MASKABLE ? "****" : `${text.slice(0, KEEP)}...${text.slice(-KEEP)}`;
}
