// A port nobody is using right now, so test hubs never collide with each other, with the real hub (4545) or with
// another test run happening at the same time (several sessions publish on this Mac).
// The hub also opens PORT + 1 (the door for phones over the internet). So: a random EVEN port (the doors are odd and
// never land on another test's hub), between 20000 and 44000 (below the ports macOS hands out for outgoing
// connections), checked free on every address and on 127.0.0.1, together with the one after it.
import net from 'node:net';
const free = (port, host) => new Promise(ok => {
  const s = net.createServer(); s.unref(); s.once('error', () => ok(false));
  s.listen({ port, host, exclusive: true }, () => s.close(() => ok(true)));
});
const both = async p => await free(p, '0.0.0.0') && await free(p, '127.0.0.1');
export async function freePort() {
  for (let k = 0; k < 200; k++) {
    const p = 20000 + 2 * Math.floor(Math.random() * 12000);
    if (await both(p) && await both(p + 1)) return p;
  }
  throw new Error('niciun port liber');
}
