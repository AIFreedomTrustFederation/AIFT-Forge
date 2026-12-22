import { readFileSync } from "node:fs";

const idPattern = /^[a-z][a-z0-9-]*$/;
const shaPattern = /^[a-f0-9]{40}$/;
const repoPattern = /^[A-Za-z0-9_.-]+$/;
const policy = {
  localFirst: true, paidServicesRequired: false, automaticInstall: false,
  automaticExecution: false, productionAuthorized: false, authorityTransferred: false
};
const fail = (message) => { throw new Error(message); };
function object(value, label) {
  if (!value || typeof value !== "object" || Array.isArray(value)) fail(label + " must be an object");
}
function exactKeys(value, keys, label) {
  object(value, label);
  if (Object.keys(value).sort().join(",") !== [...keys].sort().join(",")) fail(label + " fields mismatch");
}
function text(value, label) {
  if (typeof value !== "string" || !value.trim()) fail(label + " is required");
}
function uniqueIDs(values, label) {
  if (!Array.isArray(values) || !values.every(v => typeof v === "string" && idPattern.test(v)) ||
      new Set(values).size !== values.length) fail(label + " must contain unique valid IDs");
}
function safePath(value) {
  return typeof value === "string" && /^[A-Za-z0-9_./-]+$/.test(value) &&
    value.split("/").every(part => part && part !== "." && part !== "..");
}
function repo(value) { return typeof value === "string" && repoPattern.test(value) && ![".", ".."].includes(value); }
function githubURL(value) {
  return typeof value === "string" && /^https:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(value);
}
function topological(map, withOptional = false) {
  const visiting = new Set(), done = new Set(), ordered = [];
  function visit(id) {
    if (visiting.has(id)) fail("dependency cycle: " + id);
    if (done.has(id)) return;
    const node = map.get(id);
    if (!node) fail("unknown dependency: " + id);
    visiting.add(id);
    for (const d of [...node.requires, ...(withOptional ? node.optional : [])]) visit(d);
    visiting.delete(id);
    done.add(id);
    ordered.push(id);
  }
  for (const id of map.keys()) visit(id);
  return ordered;
}
export function validateInventory(inventory) {
  exactKeys(inventory, ["schema","status","owner","ledger","governance","verificationLedger","policy","nodes","dependents"], "inventory");
  if (inventory.schema !== "aift.uxi.design-inventory.v1" || inventory.status !== "foundation-candidate" ||
      inventory.owner !== "AIFT-Forge") fail("unsupported inventory identity/status");
  for (const k of ["ledger", "governance", "verificationLedger"])
    if (!/^https:\/\/github\.com\/AIFreedomTrustFederation\/www\.aifreedomtrust\.com\/issues\/[1-9][0-9]*$/.test(inventory[k])) fail("invalid " + k);
  exactKeys(inventory.policy, Object.keys(policy), "policy");
  for (const [k, v] of Object.entries(policy)) if (inventory.policy[k] !== v) fail("unsafe policy: " + k);
  if (!Array.isArray(inventory.nodes) || !inventory.nodes.length || !Array.isArray(inventory.dependents) || !inventory.dependents.length) fail("nodes and dependents required");
  const map = new Map();
  for (const n of inventory.nodes) {
    object(n,"node");
    if (!idPattern.test(n.id || "") || typeof n.id !== "string" || map.has(n.id)) fail("invalid or duplicate node ID");
    uniqueIDs(n.requires, n.id + ".requires"); uniqueIDs(n.optional, n.id + ".optional");
    if (n.requires.some(id => n.optional.includes(id))) fail("duplicate required/optional dependency");
    text(n.purpose, n.id + ".purpose");
    const common = ["id","kind","revision","status","requires","optional","purpose"];
    if (n.kind === "federation") {
      exactKeys(n, [...common,"repository","paths"], n.id);
      if (!repo(n.repository) || typeof n.revision !== "string" || !shaPattern.test(n.revision) ||
          n.status !== "observed-source" || !Array.isArray(n.paths) || !n.paths.length ||
          !n.paths.every(safePath) || new Set(n.paths).size !== n.paths.length) fail("invalid Federation observation: " + n.id);
    } else if (n.kind === "upstream") {
      exactKeys(n, [...common,"url","licenseExpectation"], n.id);
      if (!githubURL(n.url) || n.status !== "candidate" || n.revision !== null || n.requires.length || n.optional.length) fail("upstream must remain uninstalled candidate: " + n.id);
      text(n.licenseExpectation, n.id + ".licenseExpectation");
    } else fail("unknown node kind");
    map.set(n.id,n);
  }
  for (const n of map.values()) {
    for (const id of n.requires) {
      if (!map.has(id)) fail("unknown dependency: " + id);
      if (map.get(id).kind === "upstream") fail("mandatory upstream not allowed: " + id);
    }
    for (const id of n.optional) if (!map.has(id)) fail("unknown optional dependency: " + id);
  }
  const order = topological(map, true);
  const owners = {forge:"AIFT-Forge","os-uxi":"AIFT-OS","genesis-contract":"AIFT-Genesis",
    "skills-registry":"AIFT-Skills",runtime:"AIFT-Runtime",spectrum:"www.aifreedomtrust.com",cortex:"c-848263"};
  for (const [id, repository] of Object.entries(owners)) {
    if (map.get(id)?.kind !== "federation" || map.get(id)?.repository !== repository) fail("missing or changed canonical owner: " + id);
  }
  const seen = new Set();
  for (const d of inventory.dependents) {
    exactKeys(d, ["id","repository","status","requires","acceptance"], "dependent");
    if (typeof d.id !== "string" || !idPattern.test(d.id) || seen.has(d.id) || map.has(d.id)) fail("invalid or duplicate dependent ID");
    seen.add(d.id); text(d.acceptance, d.id + ".acceptance"); uniqueIDs(d.requires, d.id + ".requires");
    if (!d.requires.length || d.requires.some(id => map.get(id)?.kind !== "federation")) fail("dependent requires known Federation sources");
    if (d.status === "planned" ? !repo(d.repository) : d.status !== "owner-reconciliation-required" || d.repository !== null) fail("dependent status/repository mismatch");
  }
  return {nodes: map.size, dependents: seen.size, dependencyOrder: order, authority: "none"};
}
export function planDependent(inventory, dependentID) {
  validateInventory(inventory);
  const dependent = inventory.dependents.find(d => d.id === dependentID);
  if (!dependent) fail("unknown dependent: " + dependentID);
  const all = new Map(inventory.nodes.map(n => [n.id,n]));
  const selected = new Map();
  function add(id) {
    if (selected.has(id)) return;
    const node = all.get(id);
    selected.set(id,node);
    for (const dep of node.requires) add(dep);
  }
  dependent.requires.forEach(add);
  return { dependent: dependent.id, repository: dependent.repository, status: dependent.status,
    order: topological(selected).map(id => ({id, status:selected.get(id).status, revision:selected.get(id).revision})),
    optionalCandidates: [...new Set([...selected.values()].flatMap(n => n.optional))].sort(),
    acceptance: dependent.acceptance, executionAuthorized: false };
}
export function loadInventory() {
  return JSON.parse(readFileSync(new URL("./inventory.json", import.meta.url), "utf8"));
}
