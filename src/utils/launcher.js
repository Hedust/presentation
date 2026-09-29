// POST a JSON body to the local command launcher (server/commandRunner.js).
export const postJson = (url, body, keepalive = false) => fetch(url, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), keepalive,
});

// Tooltip for Run buttons: an imported deck can carry any command, so let the
// presenter see exactly what will run before clicking.
export const describeCommand = (slide) => (slide.command?.trim()
    ? `Runs on this machine: ${slide.command}${slide.cwd ? ` (in ${slide.cwd})` : ''}`
    : undefined);
