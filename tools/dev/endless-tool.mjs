// node tools/dev/endless-tool.mjs <bot|record|pace|audit|...> <seed> [args]: runs a shared tool on one of the seven courses
if (process.env.SALT) globalThis.SALT = +process.env.SALT; const [, , tool, seed = '0', ...rest] = process.argv; const { LEVELS } = await import('../../js/world/levels.js'), { endless } = await import('../../js/world/levels/endless.js');
for (let i = 0; i < 7; i++) LEVELS.push({ id: 'endless' + i, name: 'Endless Roofs', load: async () => ({ default: endless(i) }) }); process.argv = [process.argv[0], tool, 'endless' + seed, ...rest]; await import(`./${tool}.mjs`);
