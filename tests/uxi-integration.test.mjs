import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { loadInventory, validateInventory, planDependent } from "../packages/uxi-integration/registry.mjs";

const fresh = () => structuredClone(loadInventory());
const byID = (inventory, id) => inventory.nodes.find(n => n.id === id);
describe("UXI integration source inventory", () => {
  it("validates the tracked inventory and all ten dependent plans", () => {
    const inventory = fresh();
    const summary = validateInventory(inventory);
    expect(summary.nodes).toBe(13);
    expect(summary.dependents).toBe(10);
    expect(summary.authority).toBe("none");
    for (const dependent of inventory.dependents) {
      const plan = planDependent(inventory, dependent.id);
      expect(plan.executionAuthorized).toBe(false);
      expect(plan.order.every(n => n.status === "observed-source")).toBe(true);
      const position = new Map(plan.order.map((n,i) => [n.id,i]));
      for (const n of plan.order)
        for (const d of byID(inventory,n.id).requires)
          expect(position.get(d)).toBeLessThan(position.get(n.id));
      expect(plan.status).toBe(dependent.status);
    }
  });
  it("declares exactly one detected, read-only JSON source using the existing v1 manifest", () => {
    const manifest = JSON.parse(readFileSync(new URL("../.aift/uxi.json", import.meta.url),"utf8"));
    expect(manifest).toEqual({schema:"aift.uxi.integration.v1", repository:"AIFT-Forge",role:"reusable-design-tooling",sources:[
      {id:"forge.uxi.design-inventory",kind:"json",path:"packages/uxi-integration/inventory.json",description:expect.any(String),status:"detected"}
    ]});
    const source = JSON.parse(readFileSync(new URL("../" + manifest.sources[0].path,import.meta.url),"utf8"));
    expect(validateInventory(source).authority).toBe("none");
  });
  it("does not place optional upstream tools in the required execution order", () => {
    const plan = planDependent(fresh(),"cortex-studio");
    expect(plan.optionalCandidates).toContain("penpot");
    expect(plan.order.map(n=>n.id)).not.toContain("penpot");
  });
  it("does not mistake an unresolved service owner for an integrated repository", () => {
    expect(planDependent(fresh(),"aetherpost")).toMatchObject({repository:null,status:"owner-reconciliation-required",executionAuthorized:false});
  });
  for (const [name, mutate, message] of [
    ["duplicate ID", x=>x.nodes.push({...x.nodes[0]}), /duplicate node ID/],
    ["unknown edge", x=>byID(x,"forge").requires.push("missing"), /unknown dependency/],
    ["unknown optional edge", x=>byID(x,"forge").optional.push("missing"), /unknown optional/],
    ["cycle", x=>byID(x,"genesis-contract").requires.push("forge"), /dependency cycle/],
    ["optional cycle", x=>byID(x,"genesis-contract").optional.push("forge"), /dependency cycle/],
    ["required optional upstream", x=>{const n=byID(x,"forge"); n.optional=n.optional.filter(v=>v!=="penpot"); n.requires.push("penpot");}, /mandatory upstream/],
    ["fake upstream install", x=>byID(x,"penpot").status="ready", /uninstalled candidate/],
    ["unreviewed upstream pin", x=>byID(x,"penpot").revision="a".repeat(40), /uninstalled candidate/],
    ["unsigned/mutable Federation revision", x=>byID(x,"forge").revision="main", /invalid Federation observation/],
    ["invalid source path", x=>byID(x,"forge").paths.push("../secret"), /invalid Federation observation/],
    ["wrong source owner", x=>byID(x,"spectrum").repository="AIFT-Forge", /canonical owner/],
    ["automatic execution", x=>x.policy.automaticExecution=true, /unsafe policy/],
    ["paid provider", x=>x.policy.paidServicesRequired=true, /unsafe policy/],
    ["unauthorized deployment", x=>x.policy.productionAuthorized=true, /unsafe policy/],
    ["unexpected policy field", x=>x.policy.token="secret", /fields mismatch/],
    ["unknown dependent edge", x=>x.dependents[0].requires.push("missing"), /dependent requires/],
    ["upstream dependency in dependent", x=>x.dependents[0].requires.push("penpot"), /dependent requires/],
    ["resolved owner implied", x=>x.dependents.find(d=>d.id==="aetherpost").status="planned", /status\/repository mismatch/]
  ]) it("rejects " + name, () => {const x=fresh(); mutate(x); expect(()=>validateInventory(x)).toThrow(message);});
  const cli = fileURLToPath(new URL("../packages/uxi-integration/cli.mjs",import.meta.url));
  it("CLI emits parseable, non-authoritative inventory validation", () => {
    const r=spawnSync(process.execPath,[cli,"verify"],{encoding:"utf8"});
    expect(r.status).toBe(0);
    expect(JSON.parse(r.stdout).authority).toBe("none");
  });
  it("CLI rejects unknown dependent and malformed arity", () => {
    for (const args of [["plan","unrecognized"],["verify","extra"],["install"]]) {
      const r=spawnSync(process.execPath,[cli,...args],{encoding:"utf8"});
      expect(r.status).toBe(1);
      expect(r.stdout).toBe("");
    }
  });
});
