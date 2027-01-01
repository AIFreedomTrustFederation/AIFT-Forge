import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync, createReadStream, existsSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { afterAll, describe, expect, it } from "vitest";

const repoRoot = path.resolve(fileURLToPath(new URL("..", import.meta.url)));

// AIFT-SECURITY: every tar 7.x release is covered by open tar advisories and
// the fix exists only in tar 8. The pnpm workspace forces tar 8 for the
// electron-builder (app-builder-lib) and node-gyp paths, which still declare
// tar ^7 upstream.
describe("tar 8 floor", () => {
  it("forces tar 8 and locks no tar 7", () => {
    const workspace = readFileSync(path.join(repoRoot, "pnpm-workspace.yaml"), "utf8");
    const lockfile = readFileSync(path.join(repoRoot, "pnpm-lock.yaml"), "utf8");

    expect(workspace).toContain("'tar@<8.2.2': ^8.2.2");
    expect(lockfile).not.toMatch(/^ {2}tar@[0-7]\./m);
    expect(lockfile).not.toMatch(/\btar: [0-7]\./);
    expect(lockfile).toMatch(/^ {2}tar@8\./m);
    // Every locked tar 8 is at or above the floor (8.2.2 fixes the Windows
    // drive-root and symlink extraction advisories).
    for (const [, minor, patch] of lockfile.matchAll(/^ {2}tar@8\.(\d+)\.(\d+):/gm)) {
      expect(Number(minor) > 2 || (Number(minor) === 2 && Number(patch) >= 2)).toBe(true);
    }
  });
});

// Resolve tar exactly as its consumers do. The npm-based CI install does not
// include the desktop app's electron-builder tree, so these checks run only
// where the pnpm workspace is installed.
function resolveFrom(chain) {
  try {
    let req = createRequire(path.join(repoRoot, chain[0], "package.json"));
    for (const pkg of chain.slice(1)) {
      // Some packages do not export ./package.json; resolve their entry point.
      let entry;
      try {
        entry = req.resolve(`${pkg}/package.json`);
      } catch {
        entry = req.resolve(pkg);
      }
      req = createRequire(entry);
    }
    return req;
  } catch {
    return null;
  }
}

const consumers = {
  "app-builder-lib": resolveFrom(["apps/desktop", "electron-builder", "app-builder-lib"]),
  "node-gyp": resolveFrom(["apps/desktop", "electron-builder", "app-builder-lib", "@electron/rebuild", "node-gyp"]),
};

// In the dedicated pnpm job, missing consumer resolution must fail rather
// than silently skip the compatibility tests. The npm-only job may lack
// these desktop dependencies by design.
describe("installed pnpm consumers", () => {
  it.skipIf(process.env.AIFT_REQUIRE_PNPM_CONSUMERS !== "1")(
    "resolves both required desktop dependency consumers",
    () => {
      expect(consumers["app-builder-lib"]).not.toBeNull();
      expect(consumers["node-gyp"]).not.toBeNull();
    }
  );
});

const scratch = mkdtempSync(path.join(tmpdir(), "forge-tar8-"));
afterAll(() => rmSync(scratch, { recursive: true, force: true }));

function fixture(dir) {
  mkdirSync(path.join(dir, "sub"), { recursive: true });
  writeFileSync(path.join(dir, "a.txt"), "alpha\n");
  writeFileSync(path.join(dir, "sub", "b.txt"), "beta\n");
}

for (const [name, req] of Object.entries(consumers)) {
  describe.skipIf(req === null)(`tar as resolved by ${name}`, () => {
    it("is tar 8 and keeps the root create/extract API", () => {
      const pkg = req("tar/package.json");
      expect(Number(pkg.version.split(".")[0])).toBeGreaterThanOrEqual(8);
      const tar = req("tar");
      expect(typeof tar.create).toBe("function");
      expect(typeof tar.extract).toBe("function");
    });

    it("round-trips an archive the way electron-builder builds and unpacks one", async () => {
      const tar = req("tar");
      const src = path.join(scratch, `${name}-src`);
      const out = path.join(scratch, `${name}-out`);
      mkdirSync(out, { recursive: true });
      fixture(src);
      const file = path.join(scratch, `${name}.tar`);
      // app-builder-lib targets/archive.js: create({ file, portable, cwd, prefix }, ["."])
      await tar.create({ file, portable: true, cwd: src, prefix: "app-1.0.0" }, ["."]);
      // app-builder-lib util/electronGet.js: extract({ file, cwd, strip: 1 })
      await tar.extract({ file, cwd: out, strip: 1 });
      expect(readFileSync(path.join(out, "a.txt"), "utf8")).toBe("alpha\n");
      expect(readFileSync(path.join(out, "sub", "b.txt"), "utf8")).toBe("beta\n");
    });

    it("extracts a gzip stream passed as input, with a filter", async () => {
      const tar = req("tar");
      const src = path.join(scratch, `${name}-gsrc`);
      const out = path.join(scratch, `${name}-gout`);
      mkdirSync(out, { recursive: true });
      fixture(src);
      const file = path.join(scratch, `${name}.tgz`);
      await tar.create({ file, gzip: true, portable: true, cwd: src, prefix: "node-v0" }, ["."]);
      const warnings = [];
      // tar 8 takes a stream as `input`; extract() with neither input nor
      // file rejects, which is why node-gyp must be 13 or later.
      await tar.extract({
        input: createReadStream(file),
        strip: 1,
        cwd: out,
        filter: (p) => !p.endsWith("b.txt"),
        onwarn: (...args) => warnings.push(args),
      });
      expect(readFileSync(path.join(out, "a.txt"), "utf8")).toBe("alpha\n");
      expect(existsSync(path.join(out, "sub", "b.txt"))).toBe(false);
      expect(warnings).toEqual([]);
      await expect(tar.extract({ cwd: out })).rejects.toThrow();
    });
  });
}

// node-gyp downloads Node headers as a stream and extracts them with tar.
// Under tar 8 that needs node-gyp 13; node-gyp 12 called extract() with no
// input and failed. This drives node-gyp the way @electron/rebuild's worker
// does (parseArgv, then each queued command) against a local mirror.
const nodeGypReq = consumers["node-gyp"];
describe.skipIf(nodeGypReq === null)("node-gyp header install on tar 8", () => {
  it("downloads, checksums and stream-extracts headers from a local mirror", async () => {
    const { createServer } = await import("node:http");
    const { createHash } = await import("node:crypto");
    const tar = nodeGypReq("tar");
    const version = "99.0.0";
    const src = path.join(scratch, "headers-src");
    mkdirSync(path.join(src, "include", "node"), { recursive: true });
    writeFileSync(path.join(src, "include", "node", "node.h"), "/* test header */\n");
    writeFileSync(path.join(src, "include", "node", "common.gypi"), "{}\n");
    writeFileSync(path.join(src, "README.md"), "ignored by node-gyp's filter\n");
    const tgz = path.join(scratch, `node-v${version}-headers.tar.gz`);
    await tar.create({ file: tgz, gzip: true, portable: true, cwd: src, prefix: `node-v${version}` }, ["."]);
    const body = readFileSync(tgz);
    const sum = createHash("sha256").update(body).digest("hex");
    const shasums = `${sum}  node-v${version}-headers.tar.gz\n`;

    const server = createServer((req, res) => {
      if (req.url === `/v${version}/node-v${version}-headers.tar.gz`) {
        res.writeHead(200, { "content-type": "application/gzip" }).end(body);
      } else if (req.url === `/v${version}/SHASUMS256.txt`) {
        res.writeHead(200).end(shasums);
      } else {
        res.writeHead(404).end();
      }
    });
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const { port } = server.address();
    const savedNoProxy = process.env.NO_PROXY;
    process.env.NO_PROXY = [savedNoProxy, "127.0.0.1", "localhost"].filter(Boolean).join(",");
    const devDir = path.join(scratch, "node-gyp-devdir");
    try {
      const NodeGyp = nodeGypReq("node-gyp");
      const gyp = NodeGyp();
      gyp.parseArgv(["node", "node-gyp", "install", `--target=${version}`, `--dist-url=http://127.0.0.1:${port}`, `--devdir=${devDir}`]);
      gyp.devDir = devDir;
      let command = gyp.todo.shift();
      while (command) {
        await gyp.commands[command.name](command.args);
        command = gyp.todo.shift();
      }
    } finally {
      process.env.NO_PROXY = savedNoProxy;
      if (savedNoProxy === undefined) delete process.env.NO_PROXY;
      await new Promise((resolve) => server.close(resolve));
    }
    const installed = path.join(devDir, version);
    expect(readFileSync(path.join(installed, "include", "node", "node.h"), "utf8")).toBe("/* test header */\n");
    expect(existsSync(path.join(installed, "include", "node", "common.gypi"))).toBe(true);
    expect(existsSync(path.join(installed, "README.md"))).toBe(false);
    expect(readFileSync(path.join(installed, "installVersion"), "ascii").trim()).toMatch(/^\d+$/);
  }, 30000);
});
