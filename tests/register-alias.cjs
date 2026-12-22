const Module = require('node:module');
const path = require('node:path');

const originalResolve = Module._resolveFilename;
const distSrcRoot = path.resolve(process.cwd(), '.test-dist', 'src');

Module._resolveFilename = function resolveAlias(request, parent, isMain, options) {
  if (request.startsWith('@/')) {
    const mapped = path.join(distSrcRoot, request.slice(2));
    return originalResolve.call(this, mapped, parent, isMain, options);
  }
  return originalResolve.call(this, request, parent, isMain, options);
};
