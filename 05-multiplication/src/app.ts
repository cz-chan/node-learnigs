import { yarg } from "./config/plugins/yargs.plugin.ts";

// console.log(process.argv);
// console.log(yarg);

// función anónima autoinvocada
(async () => {
	await main();
})();

async function main() {
	console.log(await yarg);
}
