// POST a JSON body to the local command launcher (server/commandRunner.js).
export const postJson = (url, body, keepalive = false) => fetch(url, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), keepalive,
});
