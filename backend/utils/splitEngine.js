const { execFile } = require('child_process');

const runSplitwiseEngine = (members, totalCents) =>
  new Promise((resolve) => {
    const enginePath = process.env.SPLITWISE_ENGINE_PATH;
    if (!enginePath) return resolve(null);

    execFile(enginePath, [String(totalCents), members.join(',')], { timeout: 2000 }, (error, stdout) => {
      if (error) return resolve(null);

      const shares = stdout
        .trim()
        .split('\n')
        .map((line) => {
          const [userId, shareCents] = line.split(':');
          return { userId, shareCents: Number(shareCents) };
        })
        .filter((share) => share.userId && Number.isInteger(share.shareCents) && share.shareCents > 0);

      resolve(shares.length === members.length ? shares : null);
    });
  });

const splitEvenly = async (members, totalCents) => {
  const cppShares = await runSplitwiseEngine(members, totalCents);
  if (cppShares) return cppShares;

  const base = Math.floor(totalCents / members.length);
  let remainder = totalCents % members.length;

  return members.map((userId) => {
    const extra = remainder > 0 ? 1 : 0;
    remainder -= extra;
    return { userId, shareCents: base + extra };
  });
};

module.exports = {
  runSplitwiseEngine,
  splitEvenly,
};

