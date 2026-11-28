#!/usr/bin/env node
// OpenSphere 레포 스토어 독립 판독기(참조 구현). OpenSphere 코드를 쓰지 않고 공개 규칙만으로 store/ 트리를 검증한다.
// 규칙: docs/specs/STORE-REPO-READING-RULES-v0.1.md
// 사용: node read-store.mjs <store/ 폴더> <신뢰할 root 지문 sha256:…> [평가 시각 ISO, 기본 지금]
// 의존 패키지 없음(Node 20+).
import { createHash, createPublicKey, verify as ecVerify } from 'node:crypto';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const [dir, pinnedRoot, at] = process.argv.slice(2);
if (!dir || !/^sha256:[0-9a-f]{64}$/.test(pinnedRoot ?? '')) {
  console.error('사용: node read-store.mjs <store/ 폴더> <root 지문 sha256:…> [평가 시각]'); process.exit(64);
}
const now = at ? Date.parse(at) : Date.now();
const DAY = 86_400_000;
const LIMITS = { catalogDays: 7, registryDays: 30, rootDays: 365, catalogBytes: 1 << 20, registryBytes: 1 << 20 };

class Refusal extends Error {}
const need = (ok, code) => { if (!ok) throw new Refusal(code); };

// RFC 8785(JCS), 정수만.
function jcs(v) {
  if (v === null) return 'null';
  if (typeof v === 'boolean') return String(v);
  if (typeof v === 'number') { need(Number.isSafeInteger(v), 'NonIntegerNumber'); return String(v === 0 ? 0 : v); }
  if (typeof v === 'string') return JSON.stringify(v);
  if (Array.isArray(v)) return '[' + v.map(jcs).join(',') + ']';
  return '{' + Object.keys(v).sort().map((k) => JSON.stringify(k) + ':' + jcs(v[k])).join(',') + '}';
}
const sha = (bytes) => 'sha256:' + createHash('sha256').update(bytes).digest('hex');
const fileName = (d) => 'sha256-' + d.slice(7);
const read = (rel) => { const p = join(dir, rel); need(existsSync(p), 'Missing:' + rel); return readFileSync(p); };
const time = (s) => { need(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(s), 'BadTime'); return Date.parse(s); };
const window = (doc, days) => {
  const [a, b] = [time(doc.issuedAt), time(doc.expiresAt)];
  return a <= now && now < b && b - a <= days * DAY;
};

// 서명 문서: 파일 바이트가 곧 JCS 정규 바이트여야 한다(공백 · 줄바꿈 · 키 순서가 다르면 거절).
function signedDoc(rel, limit) {
  const raw = read(rel);
  need(raw.length <= limit, 'TooLarge:' + rel);
  const text = raw.toString('utf8');
  const doc = JSON.parse(text);
  need(jcs(doc) === text, 'NotCanonical:' + rel);
  need(doc.payload && doc.signature && doc.signature.alg === 'ES256-P1363', 'NotEnvelope:' + rel);
  return { raw, doc };
}
function keyOk(k) {
  if (k.fingerprint !== sha(Buffer.from(jcs(k.publicKeyJwk)))) return false;
  try { return createPublicKey({ key: k.publicKeyJwk, format: 'jwk' }).asymmetricKeyDetails.namedCurve === 'prime256v1'; }
  catch { return false; }
}
function sigOk(env, key) {
  if (!key || env.signature.keyId !== key.keyId) return false;
  const sig = Buffer.from(env.signature.value, 'base64url');
  if (sig.length !== 64 || sig.toString('base64url') !== env.signature.value) return false;
  return ecVerify('sha256', Buffer.from(jcs(env.payload)), { key: createPublicKey({ key: key.publicKeyJwk, format: 'jwk' }), dsaEncoding: 'ieee-p1363' }, sig);
}

try {
  const layout = JSON.parse(read('store.json'));
  need(layout.schema === 'store.repository-layout/v1' && Array.isArray(layout.channels) && layout.channels.length >= 1 && layout.channels.length <= 8, 'LayoutInvalid');

  // 신뢰: 대역 밖에서 받은 root 지문으로 고정한다. 레포가 내놓은 trust.json은 그 지문과 맞을 때만 쓴다.
  const trust = JSON.parse(read('trust.json'));
  need(trust.rootKey.fingerprint === pinnedRoot && keyOk(trust.rootKey), 'RootNotPinned');
  need(trust.storeIdentity === sha(Buffer.from(`${trust.registry}\n${trust.store}\n${trust.initialRootFingerprint}`)), 'StoreIdentityMismatch');
  need(trust.rootVersion !== 1 || trust.initialRootFingerprint === trust.rootKey.fingerprint, 'RootVersionMismatch');
  need(window(trust, LIMITS.rootDays), 'TrustWindow');
  need(trust.catalogKeys.every(keyOk), 'CatalogKeyInvalid');
  if (existsSync(join(dir, 'trust.sig.json'))) {
    const s = signedDoc('trust.sig.json', 256 * 1024).doc;
    need(sigOk(s, trust.rootKey) && s.payload.store === trust.store, 'TrustSignatureInvalid');
  }
  const same = (d) => d.store === trust.store && d.storeIdentity === trust.storeIdentity && d.rootVersion === trust.rootVersion;

  const out = { store: trust.store, storeIdentity: trust.storeIdentity, channels: [] };
  for (const channel of layout.channels) {
    need(/^[a-z][a-z0-9-]{0,31}$/.test(channel), 'ChannelName');
    const cat = signedDoc(`channels/${channel}/catalog.json`, LIMITS.catalogBytes).doc;
    const c = cat.payload;
    const key = trust.catalogKeys.find((k) => k.keyId === cat.signature.keyId && k.channels.includes(channel));
    need(sigOk(cat, key), 'CatalogSignature');
    need(same(c) && c.channel === channel, 'CatalogStoreMismatch');
    need(window(c, trust.catalogDays ?? LIMITS.catalogDays), 'CatalogWindow');
    // 등록부는 파일 이름 = 원래 바이트의 sha256, 목록이 digest · 크기 · 순번으로 묶는다.
    const regRel = `publishers/${fileName(c.publishers.digest)}.json`;
    const reg = signedDoc(regRel, LIMITS.registryBytes);
    need(sha(reg.raw) === c.publishers.digest && reg.raw.length === c.publishers.size && reg.doc.payload.sequence === c.publishers.sequence, 'RegistryBinding');
    need(sigOk(reg.doc, trust.rootKey) && same(reg.doc.payload), 'RegistrySignature');
    need(window(reg.doc.payload, LIMITS.registryDays), 'RegistryWindow');
    const approved = new Map(trust.publisherApprovals.map((p) => [p.publisher, p.fingerprints]));
    const listed = new Map(reg.doc.payload.publishers.map((p) => [p.publisher, p]));
    const packages = c.entries.map((e) => {
      const pub = listed.get(e.package.split('/')[0]);
      const ok = pub && pub.keys.every((k) => keyOk(k) && approved.get(pub.publisher)?.includes(k.fingerprint))
        && e.targets.every((t) => pub.products.some((g) => g.product === t.product));
      const base = `bundles/${e.repository}/${fileName(e.bundleDigest)}`;
      return { package: e.package, version: e.version, bundle: base, publisherAccepted: !!ok, bundlePresent: existsSync(join(dir, base, 'manifest.json')) };
    });
    out.channels.push({ channel, sequence: c.sequence, catalogDigest: sha(Buffer.from(jcs(c))), expiresAt: c.expiresAt, registrySequence: c.publishers.sequence, packages });
  }
  console.log(JSON.stringify({ result: 'pass', ...out }, null, 1));
} catch (e) {
  if (!(e instanceof Refusal) && !(e instanceof SyntaxError)) throw e;
  console.log(JSON.stringify({ result: 'reject', code: e instanceof SyntaxError ? 'JsonInvalid' : e.message }));
  process.exit(1);
}
