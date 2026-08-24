const assert=require('assert');
const persistence=require('../js/persistence.js');

assert.deepStrictEqual(
  persistence.fingerprintFile({size:123,lastModified:456}),
  {size:123,lastModified:456}
);
assert.strictEqual(persistence.sameFingerprint({size:10,lastModified:20},{size:10,lastModified:20}),true);
assert.strictEqual(persistence.sameFingerprint({size:10,lastModified:20},{size:11,lastModified:20}),false);
assert.strictEqual(persistence.isAppendCandidate({size:10,lastModified:20},{size:11,lastModified:21},true,true),true);
assert.strictEqual(persistence.isAppendCandidate({size:10,lastModified:20},{size:11,lastModified:21},true,false),false);
assert.strictEqual(persistence.isAppendCandidate({size:10,lastModified:20},{size:11,lastModified:21},false),false);
assert.strictEqual(persistence.isAppendCandidate({size:10,lastModified:20},{size:9,lastModified:21},true),false);
console.log('persistence tests passed');

assert.strictEqual(persistence.signatureBytes(Uint8Array.from([1,2,3])), '56cf37ab');
assert.strictEqual(typeof persistence.saveScreenshotCache,'function');
assert.strictEqual(typeof persistence.getScreenshotCache,'function');
assert.strictEqual(typeof persistence.clearScreenshotCache,'function');
