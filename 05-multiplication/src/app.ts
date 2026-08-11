import { yarg } from "./config/plugins/yargs.plugin.ts";
import { ServerApp } from "./presentation/server-app.ts";

// console.log(process.argv);
// console.log(yarg);

// función anónima autoinvocada
(async () => {
	await main();
})();

async function main() {
	const {
		b: baseTable,
		l: limitTable,
		s: showTable = false,
		d: descriptionTable,
		c: encoding,
		n: name,
		o: outputDir,
		/*
		necesito el "= false" para que no haya un error de tipos y sea undefined. por defecto le
		doy false y si el usuario le pasa el -s o --show, se muestra y cambia ese false a true
		*/
	} = yarg; // no uso await pq lo estoy usando en yargs.plugin.ts

	ServerApp.run({
		baseTable,
		limitTable,
		showTable,
		descriptionTable,
		encoding,
		name,
		outputDir,
	});
}
