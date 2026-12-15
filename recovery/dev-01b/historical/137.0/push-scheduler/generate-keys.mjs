import {generateKeyPairSync, randomBytes} from 'node:crypto';
import {writeFileSync} from 'node:fs';

const {privateKey} = generateKeyPairSync('ec', {namedCurve: 'prime256v1'});
const jwk = privateKey.export({format: 'jwk'});
const publicKey = Buffer.concat([Buffer.of(4), Buffer.from(jwk.x, 'base64url'), Buffer.from(jwk.y, 'base64url')]);
writeFileSync('vapid.private.json', JSON.stringify(jwk), {flag: 'wx', mode: 0o600});
writeFileSync('enrollment.private.txt', randomBytes(24).toString('base64url'), {flag: 'wx', mode: 0o600});
console.log(publicKey.toString('base64url'));
