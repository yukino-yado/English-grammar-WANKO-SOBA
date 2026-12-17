import { get, put } from '@vercel/blob';

const API_VERSION = 'v3.22';
const PATHNAME = 'wankosoba/teacher-package.json';
const WRITE_ACCESS = process.env.WANKO_BLOB_ACCESS === 'private' ? 'private' : 'public';

function emptyPackage() {
  return {
    version: 3,
    updatedAt: null,
    menuOverrides: {},
    questions: [],
    editedQuestions: []
  };
}

function normalizePackage(data) {
  const empty = emptyPackage();
  const next = { ...empty, ...(data && typeof data === 'object' ? data : {}) };
  next.menuOverrides = next.menuOverrides && typeof next.menuOverrides === 'object' ? next.menuOverrides : {};
  next.questions = Array.isArray(next.questions) ? next.questions : [];
  next.editedQuestions = Array.isArray(next.editedQuestions) ? next.editedQuestions : [];
  next.version = 3;
  return next;
}

function apiMeta() {
  return {
    ok: true,
    apiVersion: API_VERSION,
    blobPathname: PATHNAME,
    writeAccess: WRITE_ACCESS,
    readAccess: WRITE_ACCESS,
    version: 3
  };
}

function blobOptions(extra = {}) {
  const options = { ...extra };
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    options.token = process.env.BLOB_READ_WRITE_TOKEN;
  }
  return options;
}

function readBlobOptions(extra = {}) {
  // @vercel/blob の新しいSDKでは get() に access 指定が必要になることがある。
  // このBlob StoreはPublicなので、読み込み時も public を明示する。
  return blobOptions({ access: WRITE_ACCESS, ...extra });
}

async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') return JSON.parse(req.body || '{}');
  const chunks = [];
  for await (const chunk of req) chunks.push(Buffer.from(chunk));
  const text = Buffer.concat(chunks).toString('utf8');
  return text ? JSON.parse(text) : {};
}

async function readStoredPackage() {
  // データが存在しない時以外は空データと見なさない。
  const result=await get(PATHNAME,readBlobOptions({useCache:false}));
  if(!result)return {data:emptyPackage(),etag:null};
  if(!result.stream||!result.blob?.etag)throw Error("共有データの取得に失敗しました。");
  const data=normalizePackage(await new Response(result.stream).json());
  return {data,etag:result.blob.etag};
}

async function writeStoredPackage(data,etag) {
  const normalized = normalizePackage(data);
  normalized.updatedAt = new Date().toISOString();

  const options = blobOptions({
    access: WRITE_ACCESS,
    addRandomSuffix: false,
    allowOverwrite: Boolean(etag),
    ...(etag?{ifMatch:etag}:{}),
    contentType: 'application/json',
    cacheControlMaxAge: 60
  });

  await put(PATHNAME, JSON.stringify(normalized, null, 2), options);
  return normalized;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store, max-age=0, must-revalidate');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('X-Wanko-Shared-API-Version', API_VERSION);

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  if (req.method === 'GET') {
    try {
      if (req.query?.debug === '1') {
        res.status(200).json(apiMeta());
        return;
      }
      const {data} = await readStoredPackage();
      res.status(200).json({ ...data, _api: apiMeta() });
    } catch (error) {
      res.status(500).json({
        ok: false,
        code: 'BLOB_READ_FAILED',
        apiVersion: API_VERSION,
        message: '共有データの読み込みに失敗しました。',
        detail: "接続状態と保存先を確認してください。"
      });
    }
    return;
  }

  if (req.method === 'POST') {
    try {
      const body = await readBody(req);
      const incoming=body?.package;
      if(!incoming || !Array.isArray(incoming.questions)||!Array.isArray(incoming.editedQuestions)||!Object.hasOwn(body,"expectedUpdatedAt")){
        return res.status(400).json({ok:false,message:"ページを再読み込みしてください。"});
      }
      if(!incoming.editedQuestions.every(q=>typeof q?.key==="string"&&typeof q.jp==="string"&&typeof q.fullSentence==="string")){
        return res.status(400).json({ok:false,message:"問題データが不正です。"});
      }
      const current=await readStoredPackage();
      if((current.data.updatedAt||null)!==body.expectedUpdatedAt)
        return res.status(409).json({ok:false,message:"他の利用者の編集があります。"});
      const data = await writeStoredPackage(incoming,current.etag);
      res.status(200).json({ ok: true, apiVersion: API_VERSION, writeAccess: WRITE_ACCESS,
    readAccess: WRITE_ACCESS, package: data });
    } catch (error) {
      if(error?.name==="BlobPreconditionFailedError"||/precondition|already exists/i.test(error?.message||""))
        return res.status(409).json({ok:false,message:"保存内容が更新されました。"});
      const detail="接続状態と保存先を確認してください。";
      res.status(500).json({
        ok: false,
        code: 'BLOB_WRITE_FAILED',
        apiVersion: API_VERSION,
        writeAccess: WRITE_ACCESS,
    readAccess: WRITE_ACCESS,
        message: '共有データの保存に失敗しました。',
        detail
      });
    }
    return;
  }

  res.status(405).json({ ok: false, apiVersion: API_VERSION, message: 'Method Not Allowed' });
}
