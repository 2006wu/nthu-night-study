import assert from 'node:assert/strict';
import test from 'node:test';
import { requestLibrary } from '../src/library-client.mjs';

test('encodes query parameters and preserves the official response shape', async () => {
  const expected = [{rescode: 1, resdata: [{zone: 'A'}]}];
  const remote = {
    async request(address) {
      const url = new URL(address);
      assert.equal(url.pathname, '/RWDAPI_New/Example.aspx');
      assert.equal(url.searchParams.get('zone'), 'A 區');
      assert.equal(url.searchParams.get('restype'), 'json');
      assert.equal(url.searchParams.has('optional'), false);
      return {text: async () => JSON.stringify(expected)};
    },
  };
  assert.deepEqual(await requestLibrary(remote, 'Example.aspx', {zone: 'A 區', optional: null}), expected);
});

test('separates expired sessions, official rejection and malformed data', async () => {
  const respond = (response) => ({request: async () => ({text: async () => response})});
  for (const code of [3, 4]) {
    await assert.rejects(requestLibrary(respond(JSON.stringify([{rescode: code}])), 'Example.aspx'),
      {officialRejected: true, sessionExpired: true});
  }
  await assert.rejects(requestLibrary(respond('{"rescode":2,"resmsg":"暫停服務"}'), 'Example.aspx'),
    {message: '暫停服務', officialRejected: true});
  await assert.rejects(requestLibrary(respond('<html>'), 'Example.aspx'), /非預期資料/);
});
