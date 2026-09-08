const assert = require("assert");
const applyConfigDefaults = require("../config-defaults");

const defaults = applyConfigDefaults({});
assert.strictEqual(defaults.poll_interval, 500);
assert.strictEqual(defaults.rf_increment, 1.5);
assert.strictEqual(defaults.model, "M-5000");
assert.doesNotThrow(() => defaults.rf_increment.toString());

const configured = applyConfigDefaults({
  poll_interval: 1250,
  rf_increment: 2.5,
  model: "M-480",
});
assert.strictEqual(configured.poll_interval, 1250);
assert.strictEqual(configured.rf_increment, 2.5);
assert.strictEqual(configured.model, "M-480");

const migrated = applyConfigDefaults({ polling_interval: 750 });
assert.strictEqual(migrated.poll_interval, 750);

console.log("config defaults tests passed");
