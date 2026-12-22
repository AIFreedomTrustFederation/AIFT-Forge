import { loadInventory, validateInventory, planDependent } from "./registry.mjs";

try {
  const [command, id, ...extra] = process.argv.slice(2);
  const inventory = loadInventory();
  if (command === "verify" && id === undefined) {
    console.log(JSON.stringify(validateInventory(inventory), null, 2));
  } else if (command === "plan" && id && !extra.length) {
    console.log(JSON.stringify(planDependent(inventory, id), null, 2));
  } else {
    throw new Error("usage: node packages/uxi-integration/cli.mjs verify | plan <dependent-id>");
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
