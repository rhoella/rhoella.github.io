/*
 * The getting-started data: one resource and one format story per
 * runtime. The resource string is embedded verbatim in each runtime's
 * snippet so the page and the snippets can never drift; the expected
 * outputs are computed by the engine at build time (start.astro).
 */

export const QUICKSTART_RESOURCE = `hello = Hello, { $name }!
welcome = Welcome to { -brand }.
-brand = Rhoella
  .tagline = the flow engine`

export const QUICKSTART_VARS = { name: 'Ada' }

export interface RuntimeQuickstart {
  id: 'ruby' | 'typescript' | 'python' | 'rust'
  label: string
  install: string
  cldrInstall: string
  code: string
  note: string
}

export const RUNTIMES: RuntimeQuickstart[] = [
  {
    id: 'ruby',
    label: 'Ruby',
    install: 'gem install rhoella',
    cldrInstall: 'gem install rhoella-cldr',
    note: 'The reference implementation and the arbiter that generates the conformance vectors. Precompiled platform gems carry the native extension for Ruby 3.2–4.1 (the 4.1 binary is the 4.1.0-preview1 ABI; it loads on 4.1.0-preview1 and falls back to the reference engine on other 4.1 prereleases); the reference engine is always the fallback.',
    code: `require "rhoella"

bundle = Rhoella::Bundle.new
bundle.add_resource(<<~FTL)
  hello = Hello, { $name }!
  welcome = Welcome to { -brand }.
  -brand = Rhoella
    .tagline = the flow engine
FTL

bundle.format("hello", { "name" => "Ada" })
# => "Hello, Ada!"
bundle.format("welcome")
# => "Welcome to Rhoella."`,
  },
  {
    id: 'typescript',
    label: 'TypeScript',
    install: 'npm install rhoella',
    cldrInstall: 'npm install rhoella-cldr',
    note: 'In the browser import Bundle from "rhoella/browser" — the same API; rhoella/wasm is the Rust core in WebAssembly, shipped in the same package.',
    code: `import { Bundle } from "rhoella";

const bundle = new Bundle();
bundle.addResource(\`hello = Hello, { $name }!
welcome = Welcome to { -brand }.
-brand = Rhoella
  .tagline = the flow engine\`);

bundle.format("hello", { name: "Ada" });
// => "Hello, Ada!"
bundle.format("welcome");
// => "Welcome to Rhoella."`,
  },
  {
    id: 'python',
    label: 'Python',
    install: 'pip install rhoella',
    cldrInstall: 'pip install rhoella-cldr',
    note: 'The pure-Python engine plus the PyO3 mirror of the native core; RHOELLA_ENGINE=ruby forces the pure path.',
    code: `from rhoella import Bundle

bundle = Bundle()
bundle.add_resource("""hello = Hello, { $name }!
welcome = Welcome to { -brand }.
-brand = Rhoella
  .tagline = the flow engine""")

bundle.format("hello", {"name": "Ada"})
# => 'Hello, Ada!'
bundle.format("welcome")
# => 'Welcome to Rhoella.'`,
  },
  {
    id: 'rust',
    label: 'Rust',
    install: 'cargo add rhoella',
    cldrInstall: 'cargo add rhoella-cldr',
    note: 'The core crate every runtime binds; hosts without a filesystem can supply the sealed CLDR package from strings.',
    code: `use std::collections::HashMap;
use rhoella::Bundle;

fn main() {
    let mut bundle = Bundle::new();
    bundle
        .add_resource(
            "hello = Hello, { $name }!\\n\\
             welcome = Welcome to { -brand }.\\n\\
             -brand = Rhoella\\n  .tagline = the flow engine",
        )
        .unwrap();

    let mut vars = HashMap::new();
    vars.insert("name".to_string(), "Ada".to_string());
    let hello = bundle.format("hello", &vars, None).unwrap().unwrap();
    println!("{hello}"); // Hello, Ada!
    let welcome = bundle.format("welcome", &HashMap::new(), None).unwrap().unwrap();
    println!("{welcome}"); // Welcome to Rhoella.
}`,
  },
]
